# Configurar contas de leitores — Selo Cavalcanti

A tela de conta já está integrada ao site. Para ativar os cadastros reais, falta criar e conectar o projeto gratuito de autenticação.

## 1. Projeto Supabase já criado
O projeto **Selo Cavalcanti** já existe e está ativo. Não crie outro projeto nem altere `auth-config.js`: a URL e a chave pública já estão conectadas.

## 2. URL de retorno do site
No Supabase, abra **Authentication → URL Configuration** e configure:
- **Site URL:** `https://taboas-city-comics.pages.dev` (mantenha este endereço como Produção).
- **Redirect URLs:** adicione os dois endereços:
  - `https://taboas-city-comics.pages.dev/**`
  - `https://feature-asaas-checkout.taboas-city-comics.pages.dev/**` (Preview de homologação; necessário para o login Google retornar à página de assinaturas no Sandbox).

O botão Google foi ajustado para retornar sempre ao endereço oficial publicado, mesmo quando a página é aberta em ambiente local.

## 3. Habilitar Google OAuth (etapa ainda necessária)
O log real do Supabase registra `provider is not enabled` em `/authorize`. Isso confirma que o provedor Google ainda está desabilitado no projeto.

1. Acesse https://console.cloud.google.com/ e crie ou selecione um projeto Google Cloud.
2. Configure a tela de consentimento OAuth com o nome **Selo Cavalcanti**.
3. Crie uma credencial **OAuth Client ID → Web application**.
4. Em **Authorized JavaScript origins**, adicione `https://taboas-city-comics.pages.dev`.
5. No painel Supabase, abra **Authentication → Providers → Google** e copie o **Callback URL** exibido.
6. Cadastre esse endereço em **Authorized redirect URIs** na credencial Google Cloud.
7. Copie o **Client ID** e o **Client Secret** gerados pelo Google para os campos correspondentes no provedor Google do Supabase e habilite o provedor.

**Segurança:** o Client Secret deve ficar somente no painel Supabase. Nunca o coloque no GitHub, no HTML ou em `auth-config.js`.

Sem o Client ID e o Client Secret do Google, não é possível habilitar o provedor por código do site. Essa credencial precisa ser criada na conta Google que controla o OAuth.

## 5. Testar
- Cadastre uma conta com e-mail e senha.
- Confirme o e-mail recebido.
- Entre novamente.
- Teste recuperação de senha.
- Teste Continuar com Google.

## O que já está no código
- Modal de conta integrado ao cabeçalho.
- Cadastro e login por e-mail/senha.
- Fluxo de confirmação por e-mail.
- Recuperação de senha.
- Login Google via Supabase OAuth.
- Persistência e encerramento de sessão.
- Acesso do leitor separado do painel administrativo.

## Observação de segurança
O login de leitor ainda não protege conteúdo exclusivo nem concede privilégios administrativos. Antes de lançar conteúdo pago ou área privada, será necessário definir regras de acesso e políticas no banco (RLS). O painel da editora continua usando seu acesso administrativo independente.
