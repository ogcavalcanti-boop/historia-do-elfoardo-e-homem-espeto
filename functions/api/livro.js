import { authenticateReader, billingKeyPrefix, emailEntitlementKey, getCreatorPartnerAccess, json } from "./billing/_shared.js";
import { assinaturaDoLeitor, NIVEL_ANTECIPADO } from "./assinante.js";

// Criador parceiro lê apenas as obras liberadas para divulgação.
const OBRAS_CRIADOR = ["konrad", "doze"];
// Livros lançados em 5/1. Antes da data leem a autoria, os criadores e os assinantes a partir do nível "antecipa" de cada livro
// (Doze: qualquer plano; Konrad: Plus e Premium). Depois: uma parte grátis, o resto para assinantes.
const CEO_EMAIL = "og.cavalcanti@gmail.com";
const RELEASE = Date.parse("2027-01-05T00:00:00-03:00");
const LIVROS = {
  doze: { key: "draft:doze-segundos:project", title: "Doze Segundos", free: 5, antecipa: 1 },
  konrad: { key: "draft:konrad-weiss:project", title: "As Fitas de Konrad Weiss", free: 3, antecipa: NIVEL_ANTECIPADO, fechado: true }
};

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const id = new URL(request.url).searchParams.get("obra");
  if (!Object.hasOwn(LIVROS, id)) return json({ error: "Obra não encontrada." }, 404);
  const livro = LIVROS[id];

  const user = await authenticateReader(request).catch(() => null);
  const isCEO = String(user?.email || "").trim().toLowerCase() === CEO_EMAIL;
  // Livro em reescrita: fechado para todos, menos a autoria, mesmo depois de 5/1.
  if (livro.fechado && !isCEO) return json({ error: "Este livro está sendo reescrito e volta em breve.", locked: true }, 403);
  const antes = Date.now() < RELEASE;
  const criador = !isCEO && OBRAS_CRIADOR.includes(id) && !!env.COMICS_IMAGES && !!user && !!(await getCreatorPartnerAccess(env, user, request));
  const antecipado = !isCEO && antes && !!env.COMICS_IMAGES && (await assinaturaDoLeitor(request, env, user)).nivel >= livro.antecipa;
  if (antes && !isCEO && !antecipado && !criador) return json({ error: "A leitura abre em 5 de janeiro. Assinantes " + (livro.antecipa > 1 ? "Plus e Premium " : "") + "já podem ler: entre na sua conta ou veja os planos.", locked: true, release: RELEASE }, 403);

  let full = isCEO || antecipado || criador;
  if (user && !full) {
    const prefix = billingKeyPrefix(env, request);
    let entitlement = await env.COMICS_IMAGES.get(prefix + "entitlement:" + user.id, "json").catch(() => null);
    if (!entitlement && user.email) entitlement = await env.COMICS_IMAGES.get(await emailEntitlementKey(user.email, prefix), "json").catch(() => null);
    const expiry = Date.parse(entitlement?.activeUntil || "");
    full = entitlement?.status === "active" && Number.isFinite(expiry) && expiry > Date.now();
  }

  // Só título e capítulos saem daqui; as notas editoriais ficam no editor.
  const project = await env.COMICS_IMAGES.get(livro.key, "json").catch(() => null);
  const all = Array.isArray(project?.chapters) ? project.chapters : [];
  if (!all.length) return json({ error: "O livro ainda não está disponível." }, 404);
  const chapters = (full ? all : all.slice(0, livro.free)).map(c => ({ title: String(c.title || ""), text: String(c.text || "") }));
  return json({ title: livro.title, chapters, total: all.length, full });
}
