// Moderação das resenhas. O limite de tentativas vem do _middleware.js.
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const allowed = (request, env) => !!env.EDITOR_PASSWORD && request.headers.get("Authorization") === "Bearer " + env.EDITOR_PASSWORD;

export async function onRequestGet({ request, env }) {
  if (!allowed(request, env)) return json({ error: "Senha incorreta." }, 401);
  const items = [];
  let cursor;
  do {
    const page = await env.COMICS_IMAGES.list({ prefix: "reviews:item:", cursor });
    for (const { name } of page.keys) {
      const item = await env.COMICS_IMAGES.get(name, "json");
      if (item) items.push({ id: name, ...item });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor && items.length < 400);
  const published = await env.COMICS_IMAGES.get("reviews:public", "json") || [];
  return json({ items: items.sort((a, b) => b.date.localeCompare(a.date)), published });
}

export async function onRequestPost({ request, env }) {
  if (!allowed(request, env)) return json({ error: "Senha incorreta." }, 401);
  const body = await request.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id.startsWith("reviews:item:") || !["approve", "delete"].includes(body?.action)) return json({ error: "Pedido inválido." }, 400);
  const item = await env.COMICS_IMAGES.get(id, "json");
  let published = (await env.COMICS_IMAGES.get("reviews:public", "json") || []).filter(r => r.id !== id);
  if (body.action === "approve") {
    if (!item) return json({ error: "Resenha não encontrada." }, 404);
    // Só aprova a versão que o editor leu.
    if (item.date !== body.date) return json({ error: "Esta resenha foi alterada pelo leitor. Atualize a lista e leia de novo." }, 409);
    published.unshift({ id, alvo: item.alvo, name: item.name, stars: item.stars, text: item.text, date: item.date });
    await env.COMICS_IMAGES.put(id, JSON.stringify({ ...item, status: "approved" }));
  } else {
    await env.COMICS_IMAGES.delete(id);
  }
  await env.COMICS_IMAGES.put("reviews:public", JSON.stringify(published.slice(0, 300)));
  return json({ ok: true });
}
