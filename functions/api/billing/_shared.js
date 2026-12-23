const SUPABASE_URL = "https://ezehejcnkhrwaraknkpe.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_NwLzgG1KJcAatmghPI25cA_PgsIVXX3";

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export function getEnvironment(env, request) {
  const branch = String(env.CF_PAGES_BRANCH || "");
  const host = new URL(request.url).hostname;
  // A non-production Pages hostname must always use Sandbox, even if the branch
  // metadata is unexpectedly reported as "main".
  const isPreview = host !== "taboas-city-comics.pages.dev" || (branch !== "" && branch !== "main");

  if (isPreview) {
    if (!env.ASAAS_API_KEY_SANDBOX) return { name: "sandbox", error: "A chave ASAAS_API_KEY_SANDBOX ainda não está configurada no ambiente Preview do Cloudflare." };
    return { name: "sandbox", baseUrl: "https://api-sandbox.asaas.com/v3", apiKey: env.ASAAS_API_KEY_SANDBOX };
  }
  if (env.ASAAS_LIVE_BILLING_ENABLED !== "true") return { name: "production", error: "A cobrança em Produção está bloqueada até concluirmos e homologarmos os testes no Sandbox." };
  if (!env.ASAAS_API_KEY) return { name: "production", error: "A variável ASAAS_API_KEY não está configurada em Produção." };
  return { name: "production", baseUrl: "https://api.asaas.com/v3", apiKey: env.ASAAS_API_KEY };
}

export async function authenticateReader(request) {
  const header = request.headers.get("Authorization") || "";
  const match = header.match(/^Bearer +(.+)$/i);
  if (!match) return null;
  const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: "Bearer " + match[1] }
  });
  if (!response.ok) return null;
  const user = await response.json();
  if (!user || typeof user.id !== "string") return null;
  const metadata = user.user_metadata || {};
  return {
    id: user.id,
    email: user.email || null,
    name: metadata.full_name || metadata.name || metadata.nome || null
  };
}

export async function asaasRequest(config, path, method = "GET", body) {
  const response = await fetch(config.baseUrl + path, {
    method,
    headers: {
      access_token: config.apiKey,
      "User-Agent": "Selo-Cavalcanti/1.0",
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const responseText = await response.text();
  let data = {};
  try { data = responseText ? JSON.parse(responseText) : {}; } catch {}
  if (!response.ok) {
    const detail = Array.isArray(data.errors) ? data.errors.map(item => item.description || item.code).filter(Boolean).join("; ") : "";
    throw new Error(detail || data.message || (responseText && responseText.length < 500 ? responseText : "") || "O Asaas recusou a solicitação (HTTP " + response.status + ").");
  }
  return data;
}

export async function getActivePlan(env, planId) {
  const fallback = [
    { id: "essencial", name: "Essencial", description: "Leitura completa dos próximos lançamentos e apoio à criação independente.", priceCents: 1099, interval: "MONTHLY", features: ["Acesso integral às próximas HQs para assinantes", "Leitura completa dos capítulos lançados durante a assinatura", "Apoio direto à produção da Selo Cavalcanti"], active: true, highlight: false },
    { id: "plus", name: "Plus", description: "Tudo do Essencial, com vantagens extras para acompanhar os bastidores.", priceCents: 1999, interval: "MONTHLY", features: ["Todos os benefícios do Essencial", "Acesso antecipado a lançamentos selecionados", "Conteúdos de bastidores e materiais extras"], active: true, highlight: true },
    { id: "premium", name: "Premium", description: "A experiência mais completa, com benefícios especiais para os maiores apoiadores.", priceCents: 2999, interval: "MONTHLY", features: ["Todos os benefícios do Plus", "Materiais exclusivos especiais", "Conteúdos bônus e experiências adicionais para apoiadores"], active: true, highlight: false }
  ];
  let plans = fallback;
  try {
    const saved = await env.COMICS_IMAGES.get("billing:plans", "json");
    if (Array.isArray(saved) && saved.length) plans = saved;
  } catch {}
  return plans.find(plan => plan.id === planId && plan.active === true) || null;
}

export function isIsoDate(value) {
  return typeof value === "string" && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value);
}

export function plusOneMonthAndGrace(dateString) {
  const source = isIsoDate(dateString) ? dateString : new Date().toISOString().slice(0, 10);
  const [year, month, day] = source.split("-").map(Number);
  const nextMonthIndex = month;
  const nextYear = year + Math.floor(nextMonthIndex / 12);
  const normalizedMonth = nextMonthIndex % 12;
  const lastDay = new Date(Date.UTC(nextYear, normalizedMonth + 1, 0)).getUTCDate();
  const next = new Date(Date.UTC(nextYear, normalizedMonth, Math.min(day, lastDay) + 5));
  return next.toISOString();
}


export async function emailEntitlementKey(email, prefix = "billing:") {
  const normalized = String(email || "").trim().toLowerCase();
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  return prefix + "entitlement-email:" + hash;
}


export function billingKeyPrefix(env, request) {
  const branch = String(env.CF_PAGES_BRANCH || "");
  const host = new URL(request.url).hostname;
  const isPreview = host !== "taboas-city-comics.pages.dev" || (branch !== "" && branch !== "main");
  // Preview and Production share the app KV namespace; isolate all billing records.
  return isPreview ? "sandbox:billing:" : "billing:";
}
