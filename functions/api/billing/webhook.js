import { asaasRequest, getEnvironment, json, plusOneMonthAndGrace } from "./_shared.js";

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

async function resolveMapping(env, payment) {
  if (payment.paymentLink) {
    const byLink = await env.COMICS_IMAGES.get("billing:checkout:" + payment.paymentLink, "json");
    if (byLink) return byLink;
  }
  if (payment.subscription) {
    const bySubscription = await env.COMICS_IMAGES.get("billing:subscription:" + payment.subscription, "json");
    if (bySubscription) return bySubscription;
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);

  const config = getEnvironment(env, request);
  if (config.error) return json({ error: config.error }, 503);

  const token = env.ASAAS_WEBHOOK_TOKEN;
  const suppliedToken = request.headers.get("asaas-access-token") || "";
  if (config.name === "production" && !token) {
    return json({ error: "O token de autenticação do Webhook ainda não está configurado." }, 503);
  }
  if (token && !safeEqual(suppliedToken, token)) {
    return json({ error: "Notificação não autenticada." }, 401);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "JSON inválido." }, 400);
  }

  const eventId = String(payload.id || "");
  const event = String(payload.event || "");
  const incoming = payload.payment || {};
  const paymentId = String(incoming.id || "");
  if (!eventId || !event || !paymentId) return json({ error: "Evento incompleto." }, 400);

  const eventKey = "billing:event:" + eventId;
  const handled = await env.COMICS_IMAGES.get(eventKey);
  if (handled) return json({ ok: true, duplicate: true });

  try {
    const payment = await asaasRequest(config, "/payments/" + encodeURIComponent(paymentId));
    const mapping = await resolveMapping(env, payment) || await resolveMapping(env, incoming);

    if (mapping && payment.subscription) {
      await env.COMICS_IMAGES.put(
        "billing:subscription:" + payment.subscription,
        JSON.stringify(mapping),
        { expirationTtl: 60 * 60 * 24 * 400 }
      );
    }

    if (mapping && ["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"].includes(event)) {
      if (!["CONFIRMED", "RECEIVED"].includes(String(payment.status || ""))) {
        return json({ ok: true, ignored: "Pagamento ainda não confirmado no Asaas." });
      }

      const entitlement = {
        userId: mapping.userId,
        planId: mapping.planId,
        planName: mapping.planName,
        method: mapping.method,
        status: "active",
        asaasSubscriptionId: payment.subscription || null,
        asaasCustomerId: payment.customer || null,
        lastPaymentId: payment.id,
        activeUntil: plusOneMonthAndGrace(payment.dueDate),
        updatedAt: new Date().toISOString(),
        environment: config.name
      };

      await env.COMICS_IMAGES.put(
        "billing:entitlement:" + mapping.userId,
        JSON.stringify(entitlement)
      );
      await env.COMICS_IMAGES.put(
        "billing:payment:" + payment.id,
        JSON.stringify({ event, status: payment.status, userId: mapping.userId, paymentLink: payment.paymentLink || null, subscription: payment.subscription || null, updatedAt: new Date().toISOString() }),
        { expirationTtl: 60 * 60 * 24 * 400 }
      );
    }

    if (mapping && ["PAYMENT_REFUNDED", "PAYMENT_PARTIALLY_REFUNDED", "PAYMENT_CHARGEBACK_REQUESTED", "PAYMENT_RECEIVED_IN_CASH_UNDONE"].includes(event)) {
      const key = "billing:entitlement:" + mapping.userId;
      const current = await env.COMICS_IMAGES.get(key, "json");
      if (current && current.lastPaymentId === payment.id) {
        current.status = "revoked";
        current.revokedAt = new Date().toISOString();
        current.revocationReason = event;
        await env.COMICS_IMAGES.put(key, JSON.stringify(current));
      }
    }

    await env.COMICS_IMAGES.put(eventKey, "1", { expirationTtl: 60 * 60 * 24 * 30 });
    return json({ ok: true });
  } catch (error) {
    return json({ error: error.message || "Falha ao processar notificação." }, 502);
  }
}
