import { authenticateReader, billingKeyPrefix, emailEntitlementKey, getCreatorPartnerAccess, json } from "./billing/_shared.js";

const CEO_EMAIL = "og.cavalcanti@gmail.com";

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta para continuar." }, 401);

  const isCEO = String(user.email || "").trim().toLowerCase() === CEO_EMAIL;
  const creatorAccess = await getCreatorPartnerAccess(env, user, request);
  if (!isCEO && !creatorAccess) {
    const prefix = billingKeyPrefix(env, request);
    let entitlement = await env.COMICS_IMAGES.get(prefix + "entitlement:" + user.id, "json").catch(() => null);
    if (!entitlement && user.email) {
      const key = await emailEntitlementKey(user.email, prefix);
      entitlement = await env.COMICS_IMAGES.get(key, "json").catch(() => null);
    }
    const expiry = Date.parse(entitlement?.activeUntil || "");
    const active = entitlement?.status === "active" && Number.isFinite(expiry) && expiry > Date.now();
    if (!active) return json({ error: "Uma assinatura ativa é necessária para ler este livro." }, 403);
  }

  const raw = await env.COMICS_IMAGES.get("draft:romance:project");
  if (!raw) return json({ error: "Manuscrito indisponível." }, 404);
  let project;
  try { project = JSON.parse(raw); } catch { return json({ error: "Manuscrito indisponível." }, 404); }
  const pages = Array.isArray(project.pages) ? project.pages : [];
  if (!pages.length) return json({ error: "O livro ainda não possui páginas publicadas." }, 404);

  return json({
    title: project.title || "Antes Que Você Fosse Embora",
    pages: pages.map((page, index) => ({
      number: index + 1,
      title: String(page?.title || "Página " + (index + 1)).slice(0, 100),
      text: String(page?.text || "").slice(0, 18000)
    }))
  });
}
