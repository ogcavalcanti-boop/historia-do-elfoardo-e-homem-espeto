import { asaasRequest, authenticateReader, billingKeyPrefix, emailEntitlementKey, getActivePlan, getEnvironment, json } from "./_shared.js";

function nextDueDate() {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export async function onRequestPost({ request, env }) {
  try {
  if (!env.COMICS_IMAGES) return json({ error: "O armazenamento do projeto não está disponível." }, 503);

  const prefix = billingKeyPrefix(env, request);
  const config = getEnvironment(env, request);
  if (config.error) return json({ error: config.error }, 503);

  const user = await authenticateReader(request).catch(() => null);
  if (!user?.id || !user.email) return json({ error: "Sua sessão de leitor expirou. Entre novamente na sua conta e tente outra vez." }, 401);

  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 2048) return json({ error: "Solicitação muito grande." }, 413);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Dados da contratação inválidos." }, 400); }

  const planId = String(body.planId || "");
  const method = String(body.method || "");

  if (!["PIX", "CREDIT_CARD"].includes(method)) return json({ error: "Escolha Pix ou cartão de crédito." }, 400);

  const plan = await getActivePlan(env, planId);
  if (!plan) return json({ error: "Esse plano não está disponível no momento." }, 404);
  if (plan.interval !== "MONTHLY") return json({ error: "A cobrança anual ainda não está habilitada. Escolha um plano mensal." }, 400);
  if (!Number.isInteger(Number(plan.priceCents)) || Number(plan.priceCents) < 500) {
    return json({ error: "O valor desse plano está incorreto. Avise a editora." }, 500);
  }

  const entitlementKey = prefix + "entitlement:" + user.id;
  let existing = await env.COMICS_IMAGES.get(entitlementKey, "json").catch(() => null);
  if (!existing && user.email) existing = await env.COMICS_IMAGES.get(await emailEntitlementKey(user.email, prefix), "json").catch(() => null);
  if (existing?.status === "active" && Date.parse(existing.activeUntil || "") > Date.now()) {
    return json({ error: "Sua conta já possui uma assinatura ativa. Não criamos uma segunda cobrança." }, 409);
  }

  // Bloqueio curto apenas para impedir cliques simultâneos. Ele é removido
  // assim que a sessão de checkout é criada, permitindo tentar novamente
  // imediatamente se o leitor fechar ou cancelar a página da Asaas.
  const rateKey = prefix + "checkout-lock:" + user.id;
  if (await env.COMICS_IMAGES.get(rateKey)) {
    return json({ error: "Já estamos preparando seu checkout. Aguarde alguns segundos e tente novamente." }, 409);
  }
  await env.COMICS_IMAGES.put(rateKey, "1", { expirationTtl: 15 });

  const orderId = crypto.randomUUID();
  const externalReference = "SC-" + user.id + "-" + plan.id + "-" + orderId;
  const payload = {
    billingTypes: [method === "PIX" ? "PIX" : "CREDIT_CARD"],
    chargeTypes: [method === "PIX" ? "DETACHED" : "RECURRENT"],
    minutesToExpire: 60,
    externalReference,
    callback: {
      successUrl: new URL("/assinaturas.html?checkout=success", request.url).toString(),
      cancelUrl: new URL("/assinaturas.html?checkout=canceled", request.url).toString(),
      expiredUrl: new URL("/assinaturas.html?checkout=expired", request.url).toString()
    },
    items: [{
      name: "Selo Cavalcanti - " + plan.name,
      description: "Assinatura mensal " + plan.name + " da Selo Cavalcanti",
      quantity: 1,
      value: Number(plan.priceCents) / 100
    }],
  };
  if (method === "CREDIT_CARD") {
    payload.subscription = { cycle: "MONTHLY", nextDueDate: nextDueDate() };
  }

  const mapping = {
    userId: user.id,
    email: user.email.toLowerCase(),
    planId: plan.id,
    planName: plan.name,
    priceCents: Number(plan.priceCents),
    method,
    checkoutId: null,
    externalReference,
    environment: config.name,
    createdAt: new Date().toISOString()
  };
  // Persiste o vínculo antes de chamar a Asaas para evitar checkout pago sem dono interno.
  await env.COMICS_IMAGES.put(prefix + "order:" + externalReference, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });

  try {
    const created = await asaasRequest(config, "/checkouts", "POST", payload);
    const checkoutId = String(created.id || "");
    // A documentação atual do Asaas orienta montar o link usando o ID retornado.
    // Produção e Sandbox usam domínios distintos para a página hospedada.
    if (!checkoutId) {
      throw new Error("O Asaas não retornou o identificador do checkout. Nenhum pagamento foi iniciado.");
    }
    const checkoutUrl = (config.name === "sandbox" ? "https://sandbox.asaas.com" : "https://asaas.com")
      + "/checkoutSession/show?id=" + encodeURIComponent(checkoutId);

    mapping.checkoutId = checkoutId;
    await env.COMICS_IMAGES.put(prefix + "checkout:" + checkoutId, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });
    await env.COMICS_IMAGES.put(prefix + "order:" + externalReference, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });
    await env.COMICS_IMAGES.delete(rateKey).catch(() => {});

    return json({
      url: checkoutUrl,
      method,
      methodLabel: method === "PIX" ? "Pix (pagamento mensal)" : "Cartão de crédito recorrente"
    });
  } catch (error) {
    await env.COMICS_IMAGES.delete(rateKey).catch(() => {});
    await env.COMICS_IMAGES.delete(prefix + "order:" + externalReference).catch(() => {});
    return json({ error: error.message || "Não foi possível iniciar o pagamento." }, 502);
  }
  } catch (error) {
    console.error("billing checkout unexpected error", error);
    return json({ error: "Falha interna ao preparar a contratação: " + (error?.message || "erro desconhecido") }, 500);
  }
}
