const BRAND_LOGO_KEY = "img:0a3065d3-7caa-42c5-b5ed-f60cda270dd6";

export async function onRequestGet({ env }) {
  if (!env.COMICS_IMAGES) return new Response("Favicon unavailable", { status: 404 });

  // Read the known brand-logo object directly. Avoid relying on KV list metadata,
  // which can be eventually consistent immediately after an upload.
  const stored = await env.COMICS_IMAGES.getWithMetadata(BRAND_LOGO_KEY, "arrayBuffer");
  const bytes = stored?.value;
  const type = stored?.metadata?.contentType;

  if (!bytes || !["image/webp", "image/png", "image/jpeg"].includes(type)) {
    return new Response("Favicon unavailable", {
      status: 404,
      headers: { "Cache-Control": "no-store" }
    });
  }

  return new Response(bytes, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
