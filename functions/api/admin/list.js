function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
function authorized(request, env) {
  const expected = env.ADMIN_PASSWORD;
  const supplied = request.headers.get("Authorization") || "";
  if (!expected) return false;
  const actual = supplied.startsWith("Bearer ") ? supplied.slice(7) : "";
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_PASSWORD) return json({ error: "Área do editor ainda não configurada. Defina o secret ADMIN_PASSWORD no Cloudflare Pages." }, 503);
  if (!authorized(request, env)) return json({ error: "Acesso não autorizado." }, 401);
  const result = await env.COMICS_IMAGES.list({ prefix: "img:", limit: 1000 });
  const items = (result.keys || []).map(({ name, metadata = {} }) => ({
    id: name.slice(4), title: metadata.title || "", issue: metadata.issue || "", page: metadata.page || "",
    size: metadata.size || 0, contentType: metadata.contentType || "image/webp", createdAt: metadata.createdAt || "",
    url: `/api/comic-image/${encodeURIComponent(name.slice(4))}`
  })).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return json({ items });
}