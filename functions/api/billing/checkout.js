import { asaasRequest, authenticateReader, getActivePlan, getEnvironment, json } from "./_shared.js";

export async function onRequestPost({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "O armazenamento do projeto não está disponível." }, 503);

  const config = getEnvironment(env, request);
  if (config.error) return json({ error: config.error }, 503);

  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta de leitor antes de assinar." }, 401);

  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 2048) return json({ error: "Solicitação muito grande." }, 413);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Dados da contratação inválidos." }, 400);
  }

  const planId = String(body.planId || "");
  const method = String(body.method || "");
  if (!["PIX", "CREDIT_CARD"].includes(method)) {
    return json({ error: "Escolha Pix ou cartão de crédito." }, 400);
  }

  const plan = await getActivePlan(env, planId);
  if (!plan) return json({ error: "Esse plano não está disponível no momento." }, 404);
  if (plan.interval !== "MONTHLY") {
    return json({ error: "A cobrança anual ainda não está habilitada. Escolha um plano mensal." }, 400);
  }
  if (!Number.isInteger(Number(plan.priceCents)) || Number(plan.priceCents) < 500) {
    return json({ error: "O valor desse plano está incorreto. Avise a editora." }, 500);
  }

  const existing = await env.COMICS_IMAGES.get("billing:entitlement:" + user.id, "json").catch(() => null);
  if (existing?.status === "active" && Date.parse(existing.activeUntil || "") > Date.now()) {
    return json({ error: "Sua conta já possui uma assinatura ativa. Não criamos uma segunda cobrança." }, 409);
  }

  const rateKey = "billing:checkout-rate:" + user.id;
  const recent = await env.COMICS_IMAGES.get(rateKey);
  if (recent) return json({ error: "Você acabou de iniciar uma contratação. Aguarde um minuto antes de tentar novamente." }, 429);
  await env.COMICS_IMAGES.put(rateKey, "1", { expirationTtl: 60 });

  const externalReference = "SC-" + user.id + "-" + plan.id + "-" + crypto.randomUUID();
  const billingType = method === "PIX" ? "BOLETO" : "CREDIT_CARD";
  const description = method === "PIX"
    ? "Assinatura mensal " + plan.name + " da Selo Cavalcanti. Pagamento mensal por boleto com QR Code Pix."
    : "Assinatura mensal " + plan.name + " da Selo Cavalcanti. Cobrança recorrente no cartão de crédito.";

  const payload = {
    name: "Selo Cavalcanti - " + plan.name,
    description,
    value: Number(plan.priceCents) / 100,
    billingType,
    chargeType: "RECURRENT",
    subscriptionCycle: "MONTHLY",
    externalReference,
    notificationEnabled: true,
    limit: 1
  };
  if (method === "PIX") payload.dueDateLimitDays = 5;

  try {
    const created = await asaasRequest(config, "/paymentLinks", "POST", payload);
    if (!created.id || typeof created.url !== "string" || !created.url.startsWith("https://")) {
      return json({ error: "O Asaas não retornou um link de pagamento válido. Nenhum endereço foi enviado ao leitor." }, 502);
    }

    const mapping = {
      userId: user.id,
      planId: plan.id,
      planName: plan.name,
      priceCents: Number(plan.priceCents),
      method,
      billingType,
      paymentLinkId: String(created.id),
      environment: config.name,
      createdAt: new Date().toISOString()
    };
    await env.COMICS_IMAGES.put(
      "billing:checkout:" + created.id,
      JSON.stringify(mapping),
      { expirationTtl: 60 * 60 * 24 * 90 }
    );

    return json({
      url: created.url,
      method,
      methodLabel: method === "PIX" ? "Pix mensal" : "Cartão de crédito recorrente"
    });
  } catch (error) {
    await env.COMICS_IMAGES.delete(rateKey).catch(() => {});
    return json({ error: error.message || "Não foi possível iniciar o pagamento." }, 502);
  }
}
