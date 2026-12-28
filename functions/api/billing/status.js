import { authenticateReader, billingKeyPrefix, emailEntitlementKey, getCreatorPartnerAccess, json } from "./_shared.js";

const CEO_EMAIL = "og.cavalcanti@gmail.com";

export async function onRequestGet({ request, env }) {
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta de leitor." }, 401);

  const isCEO = String(user.email || "").trim().toLowerCase() === CEO_EMAIL;
  if (isCEO) {
    return json({
      active: true,
      isCEO: true,
      plan: "CEO Premium",
      activeUntil: null,
      paymentMethod: null
    });
  }

  const creatorAccess = await getCreatorPartnerAccess(env, user, request);
  const prefix = billingKeyPrefix(env, request);
  let entitlement = await env.COMICS_IMAGES.get(prefix + "entitlement:" + user.id, "json").catch(() => null);
  if (!entitlement && user.email) {
    const key = await emailEntitlementKey(user.email, prefix);
    entitlement = await env.COMICS_IMAGES.get(key, "json").catch(() => null);
  }
  const active = entitlement?.status === "active" && Date.parse(entitlement.activeUntil || "") > Date.now();

  return json({
    active,
    isCEO: false,
    plan: active ? entitlement.planName : null,
    activeUntil: active ? entitlement.activeUntil : null,
    paymentMethod: active ? entitlement.method : null,
    isCreatorPartner: !!creatorAccess,
    creatorName: creatorAccess?.creatorName || null,
    creatorCode: creatorAccess?.code || null
  });
}
