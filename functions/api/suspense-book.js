import { authenticateReader, billingKeyPrefix, emailEntitlementKey, getCreatorPartnerAccess, json } from "./billing/_shared.js";

const CEO_EMAIL = "og.cavalcanti@gmail.com";
const FREE_PAGE_LIMIT = 10;

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);

  const raw = await env.COMICS_IMAGES.get("draft:suspense:project");
  if (!raw) return json({ error: "Manuscrito indisponível." }, 404);
  let project;
  try { project = JSON.parse(raw); } catch { return json({ error: "Manuscrito indisponível." }, 404); }
  const allPages = Array.isArray(project.pages) ? project.pages : [];
  if (!allPages.length) return json({ error: "O livro ainda não possui páginas." }, 404);

  const user = await authenticateReader(request).catch(() => null);
  const isCEO = String(user?.email || "").trim().toLowerCase() === CEO_EMAIL;
  let hasSubscription = false;
  if (user && !isCEO) {
    const prefix = billingKeyPrefix(env, request);
    let entitlement = await env.COMICS_IMAGES.get(prefix + "entitlement:" + user.id, "json").catch(() => null);
    if (!entitlement && user.email) {
      const key = await emailEntitlementKey(user.email, prefix);
      entitlement = await env.COMICS_IMAGES.get(key, "json").catch(() => null);
    }
    const expiry = Date.parse(entitlement?.activeUntil || "");
    hasSubscription = entitlement?.status === "active" && Number.isFinite(expiry) && expiry > Date.now();
  }

  const creatorAccess = user ? await getCreatorPartnerAccess(env, user, request) : null;
  const hasFullAccess = isCEO || hasSubscription || !!creatorAccess;
  const pages = hasFullAccess ? allPages : allPages.slice(0, FREE_PAGE_LIMIT);
  return json({
    title: project.title || "A Menina do Outro Lado",
    pages: pages.map((page, index) => ({
      number: index + 1,
      title: String(page?.title || "Página " + (index + 1)).slice(0, 100),
      text: String(page?.text || "").slice(0, 18000)
    })),
    totalPages: allPages.length,
    freePageLimit: FREE_PAGE_LIMIT,
    hasFullAccess,
    isAuthor: isCEO,
    isCreatorPartner: !!creatorAccess,
    locked: !hasFullAccess && allPages.length > FREE_PAGE_LIMIT
  });
}