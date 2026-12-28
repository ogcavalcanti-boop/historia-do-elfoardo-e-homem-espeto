import { authenticateReader, creatorKeyPrefix, json } from "../billing/_shared.js";

async function rateKey(ip) { const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip)); return Array.from(new Uint8Array(digest).slice(0, 16), byte => byte.toString(16).padStart(2, "0")).join(""); }
function normalizeCode(value) {
  return String(value || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
}
export async function onRequestPost({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta para ativar um código." }, 401);
  let body; try { body = await request.json(); } catch { return json({ error: "Informe um código válido." }, 400); }
  const code = normalizeCode(body.code);
  if (!code) return json({ error: "Digite o código recebido do criador." }, 400);
  const prefix = creatorKeyPrefix(env, request);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const attemptsKey = prefix + "attempts:" + await rateKey(ip);
  const attempts = Number(await env.COMICS_IMAGES.get(attemptsKey) || 0);
  if (attempts >= 10) return json({ error: "Muitas tentativas. Aguarde 15 minutos antes de tentar novamente." }, 429);
  const key = prefix + "code:" + code;
  const record = await env.COMICS_IMAGES.get(key, "json").catch(() => null);
  if (!record || record.status !== "active") { await env.COMICS_IMAGES.put(attemptsKey, String(attempts + 1), { expirationTtl: 900 }); return json({ error: "Código inválido ou indisponível." }, 404); }
  if (record.redeemedBy && record.redeemedBy !== user.id) return json({ error: "Este código já foi ativado em outra conta." }, 409);
  const existing = await env.COMICS_IMAGES.get(prefix + "access:" + user.id, "json").catch(() => null);
  if (existing?.code && existing.code !== code) return json({ error: "Sua conta já possui um código de parceria ativo." }, 409);
  const redeemedAt = record.redeemedAt || new Date().toISOString();
  record.redeemedBy = user.id;
  record.redeemedEmail = user.email || null;
  record.redeemedAt = redeemedAt;
  await env.COMICS_IMAGES.put(key, JSON.stringify(record));
  await env.COMICS_IMAGES.put(prefix + "access:" + user.id, JSON.stringify({ code, redeemedAt }));
  return json({ ok: true, creatorName: record.creatorName, code });
}
