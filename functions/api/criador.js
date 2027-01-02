import { authenticateReader, getCreatorPartnerAccess, json } from "./billing/_shared.js";

// Área do criador parceiro. O material só sai daqui para quem tem código ativo (e para a autoria).
const CEO_EMAIL = "og.cavalcanti@gmail.com";

const MATERIAL = {
  obra: {
    nome: "As Fitas de Konrad Weiss",
    pagina: "/universos/as-fitas-de-konrad-weiss/#leitura",
    capa: "/capas/konrad-capa.jpg",
    sinopse: "Algumas gravações deveriam ter permanecido esquecidas. O que essas fitas registram, e por que alguém tentou deixá-las para trás? Terror psicológico para adultos, da Selo Cavalcanti."
  },
  ganchos: [
    "Algumas gravações deveriam ter permanecido esquecidas.",
    "Você encontra uma fita sem dono. Aperta o play?",
    "Por que alguém tentaria deixar essas gravações para trás?",
    "Se você gosta de terror que mexe com a cabeça, guarda esse nome: Konrad Weiss."
  ],
  roteiros: [
    ["A pergunta", "Abra com um gancho em texto grande. Mostre a capa. Feche perguntando: “Você apertaria o play?”. De 7 a 15 segundos."],
    ["O clima", "Luz baixa, um gravador ou fone de ouvido, som de chiado que você tenha direito de usar. Leia a sinopse devagar e mostre a capa no final. De 20 a 30 segundos."],
    ["Sua reação", "Conte o que você sentiu na leitura, com as suas palavras, sem revelar o que acontece. Termine indicando para quem o livro é. De 30 a 60 segundos."]
  ],
  legendas: [
    "#publi Algumas gravações deveriam ter permanecido esquecidas. 📼 As Fitas de Konrad Weiss, da Selo Cavalcanti. Manda para quem teria coragem de apertar o play.",
    "#publi Li e não vou dar spoiler. 📼 As Fitas de Konrad Weiss. Link na bio da @selo.cavalcanti."
  ],
  desempenho: [
    "Prenda nos 3 primeiros segundos: comece pela pergunta, não por “oi, gente”.",
    "Grave em pé (9:16), com boa resolução, sem bordas e sem marca d’água de outro aplicativo.",
    "Publique material seu. Repostagem pura alcança menos.",
    "Faça vídeos curtos, que a pessoa veja até o fim ou de novo.",
    "Peça para enviar a um amigo: envio por direct é um dos sinais que mais contam.",
    "Coloque texto na tela, porque muita gente assiste sem som.",
    "Depois de publicar, olhe três números: tempo médio assistido, curtidas por alcance e envios por alcance. Repita o formato que foi melhor."
  ],
  regras: [
    "Marque como publicidade (“#publi” ou o selo de parceria paga), visível sem precisar tocar em “mais”. O acesso grátis já é um benefício.",
    "Sem spoilers: não conte o final nem a solução do mistério.",
    "Não compartilhe o texto do livro, prints das páginas nem o seu código.",
    "Trechos citados: no máximo três linhas.",
    "Avise que a obra é para adultos."
  ]
};

export async function onRequestGet({ request, env }) {
  if (!env.COMICS_IMAGES) return json({ error: "Armazenamento indisponível." }, 503);
  const user = await authenticateReader(request).catch(() => null);
  if (!user) return json({ error: "Entre na sua conta.", logado: false }, 401);
  const autoria = String(user.email || "").trim().toLowerCase() === CEO_EMAIL;
  const acesso = await getCreatorPartnerAccess(env, user, request);
  if (!autoria && !acesso) return json({ error: "Esta área é dos criadores parceiros.", logado: true }, 403);
  return json({ nome: acesso?.creatorName || "Autoria", ...MATERIAL });
}
