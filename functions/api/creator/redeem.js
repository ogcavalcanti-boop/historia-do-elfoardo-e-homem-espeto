import { authenticateReader, creatorKeyPrefix, json } from "../billing/_shared.js";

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
  const key = prefix + "code:" + code;
  const record = await env.COMICS_IMAGES.get(key, "json").catch(() => null);
  if (!record || record.status !== "active") return json({ error: "Código inválido ou indisponível." }, 404);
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
