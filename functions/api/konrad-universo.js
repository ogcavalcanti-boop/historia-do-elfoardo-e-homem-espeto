import { authenticateReader, getCreatorPartnerAccess, json } from "./billing/_shared.js";
import { assinaturaDoLeitor } from "./assinante.js";

// Universo de Konrad Weiss para leitores: mesma regra do livro (assinantes de qualquer plano e criadores). Só leitura: enviar e apagar gravações continua no editor.
const AUDIO = "draft:konrad-weiss:universe-audio-";

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  const liberado = !!user && ((await assinaturaDoLeitor(request, env, user)).nivel >= 1 || !!(await getCreatorPartnerAccess(env, user, request)));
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
  universe.cameras = await env.COMICS_IMAGES.get("draft:konrad-weiss:cameras", "json").catch(() => null);
  return json({ universe, gravacoes: lista.keys.map(k => k.name.slice(AUDIO.length)) });
}
