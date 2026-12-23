import { getEnvironment, json } from "./_shared.js";

export async function onRequestGet({ request, env }) {
  const host = new URL(request.url).hostname;
  const branch = String(env.CF_PAGES_BRANCH || "");
  const config = getEnvironment(env, request);

  return json({
    host,
    branch: branch || "(vazio)",
    selectedEnvironment: config.name,
    sandboxKeyConfigured: Boolean(env.ASAAS_API_KEY_SANDBOX),
    productionKeyConfigured: Boolean(env.ASAAS_API_KEY),
    liveBillingEnabled: env.ASAAS_LIVE_BILLING_ENABLED === "true",
    webhookTokenConfigured: Boolean(env.ASAAS_WEBHOOK_TOKEN),
    configurationError: config.error || null
  });
}
