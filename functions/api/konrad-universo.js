import { authenticateReader, getCreatorPartnerAccess, json } from "./billing/_shared.js";
import { assinaturaDoLeitor, NIVEL_ANTECIPADO, RELEASE } from "./assinante.js";

// Universo de Konrad Weiss para leitores: mesma regra do livro (antes de 5/1, Plus, Premium e criadores;
// depois, qualquer assinante e criadores). Só leitura: enviar e apagar gravações continua no editor.
const AUDIO = "draft:konrad-weiss:universe-audio-";

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  // Universo fechado durante a reescrita do livro (só a autoria).
  if (String(user?.email || "").trim().toLowerCase() !== "og.cavalcanti@gmail.com") return json({ error: "O universo está sendo refeito e volta em breve." }, 403);
  const minimo = Date.now() < RELEASE ? NIVEL_ANTECIPADO : 1;
  const liberado = !!user && ((await assinaturaDoLeitor(request, env, user)).nivel >= minimo || !!(await getCreatorPartnerAccess(env, user, request)));
  if (!liberado) return json({ error: "Universo exclusivo para assinantes e criadores." }, 403);

  const fita = new URL(request.url).searchParams.get("fita");
  if (fita !== null) {
    const audio = /^[0-9]$/.test(fita) ? await env.COMICS_IMAGES.get(AUDIO + fita, "arrayBuffer") : null;
    if (!audio) return json({ error: "Sem gravação." }, 404);
    return new Response(audio, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
  }
  const universe = await env.COMICS_IMAGES.get("draft:konrad-weiss:universe", "json").catch(() => null);
  if (!universe) return json({ error: "O universo ainda não está disponível." }, 404);
  const lista = await env.COMICS_IMAGES.list({ prefix: AUDIO }).catch(() => ({ keys: [] }));
  return json({ universe, gravacoes: lista.keys.map(k => k.name.slice(AUDIO.length)) });
}
