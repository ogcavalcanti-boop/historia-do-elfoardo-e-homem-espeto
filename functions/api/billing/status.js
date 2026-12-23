import { authenticateReader, billingKeyPrefix, emailEntitlementKey, json } from "./_shared.js";

export async function onRequestGet({ request, env }) {
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta de leitor." }, 401);

  const prefix = billingKeyPrefix(env, request);
  let entitlement = await env.COMICS_IMAGES.get(prefix + "entitlement:" + user.id, "json").catch(() => null);
  if (!entitlement && user.email) {
    const key = await emailEntitlementKey(user.email, prefix);
    entitlement = await env.COMICS_IMAGES.get(key, "json").catch(() => null);
  }
  const active = entitlement?.status === "active" && Date.parse(entitlement.activeUntil || "") > Date.now();

  return json({
    active,
    plan: active ? entitlement.planName : null,
    activeUntil: active ? entitlement.activeUntil : null,
    paymentMethod: active ? entitlement.method : null
  });
}
