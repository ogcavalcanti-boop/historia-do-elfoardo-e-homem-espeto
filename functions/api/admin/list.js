const EDITOR_PASSWORD = "taboas2026";
function authorized(request) {
  const supplied = request.headers.get("Authorization") || "";
  const actual = supplied.startsWith("Bearer ") ? supplied.slice(7) : "";
  return actual === EDITOR_PASSWORD;
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function onRequestGet({ request, env }) {
  if (!(await authorized(request))) return json({ error: "Senha incorreta." }, 401);
  const result = await env.COMICS_IMAGES.list({ prefix: "img:", limit: 1000 });
  const items = (result.keys || []).map(({ name, metadata = {} }) => ({
    id: name.slice(4), title: metadata.title || "", issue: metadata.issue || "", page: metadata.page || "",
    size: metadata.size || 0, contentType: metadata.contentType || "image/webp", createdAt: metadata.createdAt || "",
    url: `/api/comic-image/${encodeURIComponent(name.slice(4))}`
  })).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return json({ items });
}
