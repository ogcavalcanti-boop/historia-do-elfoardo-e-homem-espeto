export async function onRequestGet({ env }) {
  const result = await env.COMICS_IMAGES.list({ prefix: "img:", limit: 1000 });
  const items = (result.keys || []).map(({ name, metadata = {} }) => ({
    id: name.slice(4), title: metadata.title || "", issue: metadata.issue || "", page: metadata.page || "",
    createdAt: metadata.createdAt || "", url: `/api/comic-image/${encodeURIComponent(name.slice(4))}`
  })).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return new Response(JSON.stringify({ items }), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=30" } });
}