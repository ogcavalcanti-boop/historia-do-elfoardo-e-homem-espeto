// Números do painel. Somente leitura: não cria, altera nem apaga nenhum registro, e não chama o Asaas.
// Devolve apenas contagens, sem nomes, e-mails ou dados de pagamento.
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
function authorized(request, env) {
  const supplied = request.headers.get("Authorization") || "";
  const actual = supplied.startsWith("Bearer ") ? supplied.slice(7) : "";
  return !!env.EDITOR_PASSWORD && actual === env.EDITOR_PASSWORD;
}
const ACCOUNT = "2e62614498282ceb636c6fd88eb9dcba";
const LIMIT = 400;

async function keys(env, prefix) {
  const names = [];
  let cursor;
  do {
    const page = await env.COMICS_IMAGES.list({ prefix, cursor, limit: 1000 });
    names.push(...page.keys.map(k => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor && names.length < 5000);
  return names;
}
const read = (env, names) => Promise.all(names.slice(0, LIMIT).map(n => env.COMICS_IMAGES.get(n, "json").catch(() => null)));

async function visits(env) {
  if (!env.CF_ANALYTICS_TOKEN) return null;
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const query = `query{viewer{accounts(filter:{accountTag:"${ACCOUNT}"}){total:rumPageloadEventsAdaptiveGroups(limit:1,filter:{date_geq:"${since}",requestHost:"taboas-city-comics.pages.dev"}){count sum{visits}}}}}`;
  try {
    const response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST", headers: { Authorization: "Bearer " + env.CF_ANALYTICS_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify({ query })
    });
    const data = await response.json();
    const account = data?.data?.viewer?.accounts?.[0];
    if (!account) return null;
    return { visits: account.total[0]?.sum?.visits || 0, views: account.total[0]?.count || 0 };
  } catch { return null; }
}

export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return json({ error: "Senha incorreta ou acesso não configurado." }, 401);
  try {
    const [orderKeys, entitlementKeys, paymentKeys, site] = await Promise.all([
      keys(env, "billing:order:"), keys(env, "billing:entitlement:"), keys(env, "billing:payment:"), visits(env)
    ]);
    const orders = (await read(env, orderKeys)).filter(Boolean);
    const access = (await read(env, entitlementKeys)).filter(Boolean);
    const month = Date.now() - 30 * 864e5;
    return json({
      attempts: {
        total: orderKeys.length,
        last30: orders.filter(o => Date.parse(o.createdAt || "") > month).length,
        pix: orders.filter(o => o.method === "PIX").length,
        card: orders.filter(o => o.method === "CREDIT_CARD").length,
        people: new Set(orders.map(o => o.userId).filter(Boolean)).size
      },
      subscribers: access.filter(a => a.status === "active" && Date.parse(a.activeUntil || "") > Date.now()).length,
      payments: paymentKeys.length,
      partial: orderKeys.length > LIMIT || entitlementKeys.length > LIMIT,
      visits: site
    });
  } catch {
    return json({ error: "Não foi possível ler os números agora." }, 500);
  }
}
