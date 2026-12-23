import { getEnvironment, json } from "./_shared.js";

export async function onRequestGet({ request, env }) {
  const config = getEnvironment(env, request);
  return json({
    environment: config.name,
    checkoutConfigured: !config.error && !!env.COMICS_IMAGES,
    sandboxKeyPresent: !!env.ASAAS_API_KEY_SANDBOX,
    productionKeyPresent: !!env.ASAAS_API_KEY,
    webhookTokenPresent: !!env.ASAAS_WEBHOOK_TOKEN,
    liveBillingEnabled: env.ASAAS_LIVE_BILLING_ENABLED === "true",
    message: config.error || "Configuração básica disponível."
  });
}
