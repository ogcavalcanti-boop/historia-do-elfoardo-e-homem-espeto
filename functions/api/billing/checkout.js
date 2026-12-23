import { asaasRequest, authenticateReader, billingKeyPrefix, emailEntitlementKey, getActivePlan, getEnvironment, json } from "./_shared.js";

function validCpf(value) {
  const cpf = String(value || "").replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  if (digit !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  digit = (sum * 10) % 11;
  if (digit === 10) digit = 0;
  return digit === Number(cpf[10]);
}

function validPhone(value) {
  const phone = String(value || "").replace(/\D/g, "");
  return phone.length === 10 || phone.length === 11;
}

function nextDueDate() {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 19).replace("T", " ");
}

export async function onRequestPost({ request, env }) {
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
  const cpf = String(body.cpf || "").replace(/\D/g, "");
  const phone = String(body.phone || "").replace(/\D/g, "");

  if (!["PIX", "CREDIT_CARD"].includes(method)) return json({ error: "Escolha Pix ou cartão de crédito." }, 400);
  if (!validCpf(cpf)) return json({ error: "Confira o CPF informado." }, 400);
  if (!validPhone(phone)) return json({ error: "Informe um telefone com DDD válido." }, 400);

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

  const rateKey = prefix + "checkout-rate:" + user.id;
  if (await env.COMICS_IMAGES.get(rateKey)) return json({ error: "Você acabou de iniciar uma contratação. Aguarde um minuto antes de tentar novamente." }, 429);
  await env.COMICS_IMAGES.put(rateKey, "1", { expirationTtl: 60 });

  const orderId = crypto.randomUUID();
  const externalReference = "SC-" + user.id + "-" + plan.id + "-" + orderId;
  const displayName = String(user.name || user.email.split("@")[0] || "Leitor").slice(0, 100);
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
    customerData: {
      name: displayName,
      cpfCnpj: cpf,
      email: user.email,
      phone
    }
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
    // Usa o link devolvido pela Asaas para manter o domínio correto de cada ambiente.
    const checkoutUrl = typeof created.link === "string" ? created.link : null;
    let checkoutHost = "";
    try { checkoutHost = new URL(checkoutUrl).hostname; } catch {}
    const validHost = config.name === "sandbox"
      ? checkoutHost === "sandbox.asaas.com"
      : checkoutHost === "asaas.com";
    if (!checkoutId || !checkoutUrl || !validHost) {
      throw new Error("O Asaas não retornou um link de checkout válido para o ambiente " + config.name + ". Nenhum pagamento foi iniciado.");
    }

    mapping.checkoutId = checkoutId;
    await env.COMICS_IMAGES.put(prefix + "checkout:" + checkoutId, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });
    await env.COMICS_IMAGES.put(prefix + "order:" + externalReference, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });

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
}
