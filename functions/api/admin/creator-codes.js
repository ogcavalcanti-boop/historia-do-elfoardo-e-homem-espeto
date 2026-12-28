function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
function authorized(request, env) {
  const value = request.headers.get("Authorization") || "";
  return !!env.EDITOR_PASSWORD && value === "Bearer " + env.EDITOR_PASSWORD;
}
function clean(value, max = 80) { return String(value ?? "").trim().replace(/[<>]/g, "").slice(0, max); }
function normalizeCode(value) {
  return clean(value, 48).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
}
function prefix(request, env) {
  const branch = String(env.CF_PAGES_BRANCH || "");
  const host = new URL(request.url).hostname;
  const preview = branch ? branch !== "main" : host !== "taboas-city-comics.pages.dev";
  return preview ? "sandbox:creator:" : "creator:";
}
export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return json({ error: "Acesso não autorizado." }, 401);
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const p = prefix(request, env);
  const ids = await env.COMICS_IMAGES.get(p + "codes:index", "json").catch(() => []);
  const codes = [];
  for (const code of Array.isArray(ids) ? ids : []) {
    const item = await env.COMICS_IMAGES.get(p + "code:" + code, "json").catch(() => null);
    if (item) codes.push(item);
  }
  codes.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return json({ codes });
}
export async function onRequestPost({ request, env }) {
  if (!authorized(request, env)) return json({ error: "Acesso não autorizado." }, 401);
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  let body; try { body = await request.json(); } catch { return json({ error: "Dados inválidos." }, 400); }
  const creatorName = clean(body.creatorName, 80);
  const baseCode = normalizeCode(body.code || creatorName);
  if (!creatorName || !baseCode || !/[A-Z0-9]/.test(baseCode)) return json({ error: "Informe o nome do criador e um código válido." }, 400);
  const random = new Uint8Array(3);
  crypto.getRandomValues(random);
  const suffix = Array.from(random, byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  const code = baseCode.slice(0, 25) + "-" + suffix;
  const p = prefix(request, env);
  const key = p + "code:" + code;
  if (await env.COMICS_IMAGES.get(key)) return json({ error: "Esse código já existe. Escolha outro nome ou acrescente um identificador." }, 409);
  const item = { code, creatorName, status: "active", createdAt: new Date().toISOString(), redeemedBy: null, redeemedEmail: null, redeemedAt: null };
  await env.COMICS_IMAGES.put(key, JSON.stringify(item));
  const ids = await env.COMICS_IMAGES.get(p + "codes:index", "json").catch(() => []);
  const next = Array.isArray(ids) ? ids : [];
  if (!next.includes(code)) next.push(code);
  await env.COMICS_IMAGES.put(p + "codes:index", JSON.stringify(next));
  return json({ ok: true, code: item });
}
export async function onRequestPatch({ request, env }) {
  if (!authorized(request, env)) return json({ error: "Acesso não autorizado." }, 401);
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  let body; try { body = await request.json(); } catch { return json({ error: "Dados inválidos." }, 400); }
  const code = normalizeCode(body.code);
  if (!code || !["active", "revoked"].includes(body.status)) return json({ error: "Código ou situação inválida." }, 400);
  const p = prefix(request, env), key = p + "code:" + code;
  const item = await env.COMICS_IMAGES.get(key, "json");
  if (!item) return json({ error: "Código não encontrado." }, 404);
  item.status = body.status;
  item.updatedAt = new Date().toISOString();
  await env.COMICS_IMAGES.put(key, JSON.stringify(item));
  return json({ ok: true, code: item });
}
