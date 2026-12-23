import { billingKeyPrefix, emailEntitlementKey, getEnvironment, json, plusOneMonthAndGrace } from "./_shared.js";

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

async function getMapping(env, payment, prefix) {
  if (payment.paymentLink) {
    const byLink = await env.COMICS_IMAGES.get(prefix + "checkout:" + payment.paymentLink, "json");
    if (byLink) return byLink;
  }
  if (payment.subscription) {
    const bySubscription = await env.COMICS_IMAGES.get(prefix + "subscription:" + payment.subscription, "json");
    if (bySubscription) return bySubscription;
  }
  if (payment.customer) {
    const byCustomer = await env.COMICS_IMAGES.get(prefix + "customer:" + payment.customer, "json");
    if (byCustomer) return byCustomer;
  }
  if (payment.externalReference) {
    const byReference = await env.COMICS_IMAGES.get(prefix + "order:" + payment.externalReference, "json");
    if (byReference) return byReference;
  }
  return null;
}

async function activate(env, mapping, details, prefix) {
  const now = new Date();
  const entitlement = {
    userId: mapping.userId,
    email: mapping.email,
    planId: mapping.planId,
    planName: mapping.planName,
    method: mapping.method,
    status: "active",
    asaasSubscriptionId: details.subscriptionId || null,
    asaasCustomerId: details.customerId || null,
    lastPaymentId: details.paymentId || ("checkout:" + mapping.checkoutId),
    activeUntil: plusOneMonthAndGrace(details.dueDate || now.toISOString().slice(0, 10)),
    updatedAt: now.toISOString(),
    environment: mapping.environment
  };
  await env.COMICS_IMAGES.put(prefix + "entitlement:" + mapping.userId, JSON.stringify(entitlement));
  if (mapping.email) await env.COMICS_IMAGES.put(await emailEntitlementKey(mapping.email, prefix), JSON.stringify(entitlement));
  if (details.customerId) {
    await env.COMICS_IMAGES.put(prefix + "customer:" + details.customerId, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });
  }
  if (details.subscriptionId) {
    await env.COMICS_IMAGES.put(prefix + "subscription:" + details.subscriptionId, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });
  }
  if (details.paymentId) {
    await env.COMICS_IMAGES.put(prefix + "payment:" + details.paymentId, JSON.stringify({
      userId: mapping.userId, email: mapping.email, status: "CONFIRMED",
      subscription: details.subscriptionId || null, updatedAt: now.toISOString()
    }), { expirationTtl: 60 * 60 * 24 * 400 });
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const prefix = billingKeyPrefix(env, request);
  const config = getEnvironment(env, request);
  if (config.error) return json({ error: config.error }, 503);

  const token = env.ASAAS_WEBHOOK_TOKEN;
  const suppliedToken = request.headers.get("asaas-access-token") || "";
  if (config.name === "production" && !token) return json({ error: "O token de autenticação do Webhook ainda não está configurado." }, 503);
  if (token && !safeEqual(suppliedToken, token)) return json({ error: "Notificação não autenticada." }, 401);

  let payload;
  try { payload = await request.json(); }
  catch { return json({ error: "JSON inválido." }, 400); }

  const eventId = String(payload.id || "");
  const event = String(payload.event || "");
  if (!eventId || !event) return json({ error: "Evento incompleto." }, 400);
  const eventKey = prefix + "event:" + eventId;
  if (await env.COMICS_IMAGES.get(eventKey)) return json({ ok: true, duplicate: true });

  try {
    if (event === "CHECKOUT_PAID") {
      const checkout = payload.checkout || {};
      const checkoutId = String(checkout.id || "");
      if (!checkoutId || String(checkout.status || "") !== "PAID") {
        return json({ ok: true, ignored: "Checkout ainda não está pago." });
      }
      let mapping = await env.COMICS_IMAGES.get(prefix + "checkout:" + checkoutId, "json");
      if (!mapping && checkout.externalReference) mapping = await env.COMICS_IMAGES.get(prefix + "order:" + checkout.externalReference, "json");
      if (!mapping) return json({ error: "Checkout pago ainda sem vínculo interno; o Asaas pode reenviar o evento." }, 503);
      await activate(env, mapping, {
        customerId: checkout.customer || null,
        dueDate: new Date().toISOString().slice(0, 10),
        paymentId: null,
        subscriptionId: null
      }, prefix);
    } else if (event === "SUBSCRIPTION_CREATED" || event === "SUBSCRIPTION_UPDATED") {
      const subscription = payload.subscription || {};
      const customerId = String(subscription.customer || "");
      const mapping = customerId ? await env.COMICS_IMAGES.get(prefix + "customer:" + customerId, "json") : null;
      if (mapping && subscription.id) {
        await env.COMICS_IMAGES.put(prefix + "subscription:" + subscription.id, JSON.stringify(mapping), { expirationTtl: 60 * 60 * 24 * 400 });
        const current = await env.COMICS_IMAGES.get(prefix + "entitlement:" + mapping.userId, "json");
        if (current?.status === "active") {
          current.asaasSubscriptionId = subscription.id;
          current.updatedAt = new Date().toISOString();
          await env.COMICS_IMAGES.put(prefix + "entitlement:" + mapping.userId, JSON.stringify(current));
          if (mapping.email) await env.COMICS_IMAGES.put(await emailEntitlementKey(mapping.email, prefix), JSON.stringify(current));
        }
      }
    } else if (event.startsWith("PAYMENT_")) {
      const incoming = payload.payment || {};
      if (!incoming.id) return json({ error: "Evento de cobrança sem identificador." }, 400);
      const mapping = await getMapping(env, incoming, prefix);
      if (mapping && ["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"].includes(event)) {
        const statusResponse = await fetch(config.baseUrl + "/payments/" + encodeURIComponent(incoming.id), {
          headers: { access_token: config.apiKey, Accept: "application/json" }
        });
        const payment = await statusResponse.json().catch(() => ({}));
        if (!statusResponse.ok) throw new Error("Não foi possível confirmar a cobrança diretamente no Asaas.");
        if (!["CONFIRMED", "RECEIVED"].includes(String(payment.status || ""))) {
          return json({ ok: true, ignored: "Pagamento ainda não confirmado no Asaas." });
        }
        await activate(env, mapping, {
          customerId: payment.customer || incoming.customer || null,
          subscriptionId: payment.subscription || incoming.subscription || null,
          paymentId: payment.id,
          dueDate: payment.dueDate
        }, prefix);
      } else if (mapping && ["PAYMENT_REFUNDED", "PAYMENT_PARTIALLY_REFUNDED", "PAYMENT_CHARGEBACK_REQUESTED", "PAYMENT_RECEIVED_IN_CASH_UNDONE"].includes(event)) {
        const key = prefix + "entitlement:" + mapping.userId;
        const current = await env.COMICS_IMAGES.get(key, "json");
        if (current && (current.lastPaymentId === incoming.id || current.asaasSubscriptionId === incoming.subscription)) {
          current.status = "revoked";
          current.revokedAt = new Date().toISOString();
          current.revocationReason = event;
          await env.COMICS_IMAGES.put(key, JSON.stringify(current));
          if (mapping.email) {
            const emailKey = await emailEntitlementKey(mapping.email, prefix);
            const emailCurrent = await env.COMICS_IMAGES.get(emailKey, "json");
            if (emailCurrent) {
              emailCurrent.status = "revoked";
              emailCurrent.revokedAt = current.revokedAt;
              emailCurrent.revocationReason = event;
              await env.COMICS_IMAGES.put(emailKey, JSON.stringify(emailCurrent));
            }
          }
        }
      }
    }

    await env.COMICS_IMAGES.put(eventKey, "1", { expirationTtl: 60 * 60 * 24 * 60 });
    return json({ ok: true });
  } catch (error) {
    return json({ error: error.message || "Falha ao processar notificação." }, 502);
  }
}
