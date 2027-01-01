import { authenticateReader, json } from "./billing/_shared.js";

// Resenhas do público. Nada aparece sem aprovação do editor.
const ALVOS = ["site", "elfoardo", "antes", "menina"];
const clean = (v, max) => String(v || "").replace(/[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, max);

export async function onRequestGet({ env }) {
  if (!env.COMICS_IMAGES) return json({ reviews: [] });
  const reviews = await env.COMICS_IMAGES.get("reviews:public", "json").catch(() => null) || [];
  return json({ reviews: reviews.map(({ alvo, name, stars, text, date }) => ({ alvo, name, stars, text, date })) });
}

export async function onRequestPost({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta para enviar uma resenha." }, 401);
  const raw = await request.text();
  if (raw.length > 4000) return json({ error: "Texto longo demais." }, 413);
  let body; try { body = JSON.parse(raw); } catch { return json({ error: "Envio inválido." }, 400); }
  const alvo = ALVOS.includes(body?.alvo) ? body.alvo : null;
  const name = clean(body?.name, 40).replace(/\s+/g, " ");
  const text = clean(body?.text, 600).replace(/\n{3,}/g, "\n\n");
  const stars = Number(body?.stars);
  if (!alvo || name.length < 2 || text.length < 10 || !Number.isInteger(stars) || stars < 1 || stars > 5)
    return json({ error: "Preencha nome, nota e um comentário com pelo menos 10 letras." }, 400);
  const wait = "reviews:wait:" + user.id;
  if (await env.COMICS_IMAGES.get(wait)) return json({ error: "Aguarde um minuto antes de enviar outra resenha." }, 429);
  await env.COMICS_IMAGES.put(wait, "1", { expirationTtl: 60 });
  // Uma resenha por pessoa em cada assunto; reenviar substitui e volta para aprovação.
  await env.COMICS_IMAGES.put("reviews:item:" + alvo + ":" + user.id, JSON.stringify({ alvo, name, stars, text, date: new Date().toISOString(), status: "pending" }));
  return json({ ok: true });
}
