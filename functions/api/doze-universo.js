import { authenticateReader, getCreatorPartnerAccess, json } from "./billing/_shared.js";
import { assinaturaDoLeitor } from "./assinante.js";

// Universo completo de Doze Segundos (tem spoilers): só autoria, assinantes e criadores parceiros.
export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  const liberado = !!user && ((await assinaturaDoLeitor(request, env, user)).nivel >= 1 || !!(await getCreatorPartnerAccess(env, user, request)));
  if (!liberado) return json({ error: "Universo exclusivo para assinantes e criadores." }, 403);
  const u = await env.COMICS_IMAGES.get("draft:doze-segundos:universe", "json").catch(() => null);
  if (!u?.spots) return json({ error: "O universo ainda não está disponível." }, 404);
  // só o que a tela mostra; o restante do rascunho fica no editor
  return json({ universe: { title: u.title, tagline: u.tagline, synopsis: u.synopsis, spots: u.spots } });
}
