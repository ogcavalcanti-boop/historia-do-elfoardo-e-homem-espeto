const PASSWORD_SALT = Uint8Array.from(atob("DVFl5TRw4u/nxEvupQhFIg=="), c => c.charCodeAt(0));
const PASSWORD_HASH = Uint8Array.from(atob("RarNXQ4+gpC2Waqt70PzPQaxzNmy4PO1jsFPoD+VeI4="), c => c.charCodeAt(0));

async function authorized(request) {
  const supplied = request.headers.get("Authorization") || "";
  const actual = supplied.startsWith("Bearer ") ? supplied.slice(7) : "";
  if (!actual || actual.length > 128) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(actual),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: PASSWORD_SALT, iterations: 120000, hash: "SHA-256" },
    key,
    256
  ));

  if (derived.length !== PASSWORD_HASH.length) return false;
  let difference = 0;
  for (let i = 0; i < derived.length; i++) difference |= derived[i] ^ PASSWORD_HASH[i];
  return difference === 0;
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
