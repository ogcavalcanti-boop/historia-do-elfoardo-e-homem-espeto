// Moderação dos comentários. O limite de tentativas vem do _middleware.js.
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const allowed = (request, env) => !!env.EDITOR_PASSWORD && request.headers.get("Authorization") === "Bearer " + env.EDITOR_PASSWORD;

export async function onRequestGet({ request, env }) {
  if (!allowed(request, env)) return json({ error: "Senha incorreta." }, 401);
  const page = await env.COMICS_IMAGES.list({ prefix: "reviews:c:", limit: 200 });
  const items = await Promise.all(page.keys.map(async ({ name }) => { const item = await env.COMICS_IMAGES.get(name, "json"); return item && { id: name, ...item }; }));
  return json({ items: items.filter(Boolean) });
}

export async function onRequestPost({ request, env }) {
  if (!allowed(request, env)) return json({ error: "Senha incorreta." }, 401);
  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id.startsWith("reviews:c:") || body?.action !== "delete") return json({ error: "Pedido inválido." }, 400);
  await env.COMICS_IMAGES.delete(id);
  return json({ ok: true });
}
