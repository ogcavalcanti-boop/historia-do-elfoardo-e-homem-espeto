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
function clean(value, max = 80) { return String(value || "").trim().replace(/[<>\\/]/g, "").slice(0, max); }

export async function onRequestPost({ request, env }) {
  if (!(await authorized(request))) return json({ error: "Senha incorreta." }, 401);
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Nenhum arquivo foi recebido." }, 400);
  const allowed = new Set(["image/webp", "image/png", "image/jpeg"]);
  if (!allowed.has(file.type)) return json({ error: "Formato inválido. Use WEBP, PNG ou JPG." }, 415);
  if (file.size <= 0 || file.size > 20 * 1024 * 1024) return json({ error: "A imagem deve ter até 20 MB." }, 413);
  const issue = clean(form.get("issue"), 60) || "Taboas City Comics";
  const page = clean(form.get("page"), 16) || "sem-numero";
  const title = clean(form.get("title"), 80) || file.name;
  const ext = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp";
  const id = crypto.randomUUID();
  const metadata = { issue, page, title, contentType: file.type, size: file.size, createdAt: new Date().toISOString(), fileName: clean(file.name, 120) };
  await env.COMICS_IMAGES.put(`img:${id}`, await file.arrayBuffer(), { metadata });
  return json({ ok: true, id, title, issue, page, url: `/api/comic-image/${id}`, contentType: file.type, extension: ext }, 201);
}
