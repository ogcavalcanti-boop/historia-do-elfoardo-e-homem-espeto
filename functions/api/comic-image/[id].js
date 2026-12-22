export async function onRequestGet({ params, env }) {
  const id = String(params.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const stored = await env.COMICS_IMAGES.getWithMetadata(`img:${id}`, "arrayBuffer");
  if (!stored?.value) return new Response("Not found", { status: 404 });
  const contentType = stored.metadata?.contentType || "application/octet-stream";
  return new Response(stored.value, { headers: {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=3600, s-maxage=86400"
  } });
}