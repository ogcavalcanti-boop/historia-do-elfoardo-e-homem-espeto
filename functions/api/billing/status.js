import { authenticateReader, billingKeyPrefix, emailEntitlementKey, json } from "./_shared.js";

const CEO_EMAIL = "og.cavalcanti@gmail.com";
const CEO_USER_ID = "398b16e5-84a7-476f-bf1e-f1d077a93b36";

export async function onRequestGet({ request, env }) {
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta de leitor." }, 401);

  const isCEO = user.id === CEO_USER_ID && String(user.email || "").trim().toLowerCase() === CEO_EMAIL;
  if (isCEO) {
    return json({
      active: true,
      isCEO: true,
      plan: "CEO Premium",
      activeUntil: null,
      paymentMethod: null
    });
  }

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
    paymentMethod: active ? entitlement.method : null
  });
}
