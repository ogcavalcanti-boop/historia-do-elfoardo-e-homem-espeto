import { authenticateReader, json } from "./billing/_shared.js";

// Comentários do público: aparecem na hora, só para quem entrou na conta. O editor pode apagar.
const SUPABASE_URL = "https://ezehejcnkhrwaraknkpe.supabase.co";
const SUPABASE_KEY = "sb_publishable_NwLzgG1KJcAatmghPI25cA_PgsIVXX3";
const ALVOS = ["site", "elfoardo", "antes", "menina", "doze", "konrad"];
const PREFIX = "reviews:c:";
const clean = (v, max) => String(v || "").replace(/[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, max);
// A foto só pode vir do armazenamento de contas ou do Google.
const safePhoto = url => { try { const u = new URL(url); return u.protocol === "https:" && (u.hostname === new URL(SUPABASE_URL).hostname || u.hostname.endsWith(".googleusercontent.com")) ? u.href : ""; } catch { return ""; } };

export async function onRequestGet({ env }) {
  if (!env.COMICS_IMAGES) return json({ comments: [] });
  const page = await env.COMICS_IMAGES.list({ prefix: PREFIX, limit: 100 });
  const items = await Promise.all(page.keys.map(k => env.COMICS_IMAGES.get(k.name, "json").catch(() => null)));
  return json({ comments: items.filter(Boolean).map(({ alvo, name, photo, text, date }) => ({ alvo, name, photo, text, date })) });
}

export async function onRequestPost({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta para comentar." }, 401);
  const raw = await request.text();
  if (raw.length > 8000) return json({ error: "Texto longo demais." }, 413);
  let body; try { body = JSON.parse(raw); } catch { return json({ error: "Envio inválido." }, 400); }
  const alvo = ALVOS.includes(body?.alvo) ? body.alvo : "site";
  const text = clean(body?.text, 1000).replace(/\n{3,}/g, "\n\n");
  if (!text) return json({ error: "Escreva um comentário." }, 400);
  const wait = "reviews:wait:" + user.id;
  if (await env.COMICS_IMAGES.get(wait)) return json({ error: "Aguarde um minuto antes de comentar de novo." }, 429);
  await env.COMICS_IMAGES.put(wait, "1", { expirationTtl: 60 });
  // Nome e foto vêm do perfil da própria conta, nunca do que o navegador enviar.
  let profile = null;
  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/reader_profiles?select=display_name,avatar_url&id=eq." + encodeURIComponent(user.id), { headers: { apikey: SUPABASE_KEY, Authorization: request.headers.get("Authorization") } });
    if (r.ok) profile = (await r.json())[0] || null;
  } catch {}
  const name = clean(profile?.display_name || user.name, 40).replace(/\s+/g, " ") || "Leitor";
  const photo = safePhoto(profile?.avatar_url);
  const comment = { alvo, name, photo, text, date: new Date().toISOString() };
  // A chave começa pelo tempo invertido: a lista já sai do mais novo para o mais antigo.
  await env.COMICS_IMAGES.put(PREFIX + String(9999999999999 - Date.now()) + ":" + crypto.randomUUID(), JSON.stringify({ ...comment, userId: user.id }));
  return json({ ok: true, comment });
}
