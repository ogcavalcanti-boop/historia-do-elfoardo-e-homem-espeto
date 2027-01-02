import { authenticateReader, billingKeyPrefix, emailEntitlementKey, getCreatorPartnerAccess, json } from "./billing/_shared.js";

// Nível do leitor na área do assinante. Só lê o registro da assinatura; não altera cobrança.
const CEO_EMAIL = "og.cavalcanti@gmail.com";
export const RELEASE = Date.parse("2027-01-05T00:00:00-03:00");
const NIVEIS = { essencial: 1, plus: 2, premium: 3 };
export const NIVEL_ANTECIPADO = 2; // Plus (R$ 19,99) e Premium, que inclui tudo do Plus.

// 0 sem assinatura ativa, 1 Essencial, 2 Plus, 3 Premium.
export async function assinaturaDoLeitor(request, env, user) {
  if (!user) return { nivel: 0, plano: null };
  if (String(user.email || "").trim().toLowerCase() === CEO_EMAIL) return { nivel: 3, plano: "Autoria" };
  const prefix = billingKeyPrefix(env, request);
  let e = await env.COMICS_IMAGES.get(prefix + "entitlement:" + user.id, "json").catch(() => null);
  if (!e && user.email) e = await env.COMICS_IMAGES.get(await emailEntitlementKey(user.email, prefix), "json").catch(() => null);
  if (e?.status !== "active" || !(Date.parse(e.activeUntil || "") > Date.now())) return { nivel: 0, plano: null };
  return { nivel: Object.hasOwn(NIVEIS, e.planId) ? NIVEIS[e.planId] : 1, plano: String(e.planName || "Assinante") };
}

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  const a = await assinaturaDoLeitor(request, env, user);
  const criador = !!user && (a.plano === "Autoria" || !!(await getCreatorPartnerAccess(env, user, request)));
  return json({ criador, logado: !!user, nivel: a.nivel, plano: a.plano, aberto: Date.now() >= RELEASE, antecipado: a.nivel >= NIVEL_ANTECIPADO });
}
