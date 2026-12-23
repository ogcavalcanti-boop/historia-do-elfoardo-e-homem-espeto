# Configurar contas de leitores — Selo Cavalcanti

A tela de conta já está integrada ao site. Para ativar os cadastros reais, falta criar e conectar o projeto gratuito de autenticação.

## 1. Criar o projeto Supabase
1. Acesse https://supabase.com e crie uma conta (pode usar seu Google).
2. Clique em **New project**.
3. Nome: **Selo Cavalcanti**.
4. Crie uma senha forte para o banco e guarde-a em local seguro.
5. Escolha a região mais próxima disponível e aguarde a criação.

## 2. Copiar os dados para o site
1. No projeto, abra **Project Settings → API** (ou **Connect**, conforme a interface).
2. Copie **Project URL**.
3. Copie a chave pública **anon / publishable**.
4. Abra o arquivo `auth-config.js` deste repositório.
5. Substitua `https://SEU_PROJETO.supabase.co` e `SUA_CHAVE_ANON_PUBLIC` pelos valores reais e salve.

**Importante:** nunca use nem publique a chave `service_role` ou qualquer segredo privado.

## 3. Ativar cadastro por e-mail
1. No Supabase, abra **Authentication → Providers → Email**.
2. Mantenha Email habilitado.
3. Em **Authentication → URL Configuration**, defina:
   - Site URL: `https://taboas-city-comics.pages.dev`
   - Redirect URLs: `https://taboas-city-comics.pages.dev/**`
4. Para entrega confiável dos e-mails de confirmação e recuperação, configure SMTP próprio em **Authentication → SMTP Settings**. Sem SMTP próprio, o envio padrão pode ser limitado.

## 4. Ativar login Google
1. No Google Cloud Console: https://console.cloud.google.com/
2. Crie um projeto chamado **Selo Cavalcanti Login**.
3. Configure a tela de consentimento OAuth (tipo External; nome do app: Selo Cavalcanti).
4. Crie uma credencial **OAuth Client ID → Web application**.
5. Em **Authorized JavaScript origins**, adicione:
   `https://taboas-city-comics.pages.dev`
6. No Supabase, abra **Authentication → Providers → Google** e copie o **Callback URL** exibido.
7. Cole esse callback em **Authorized redirect URIs** na credencial Google.
8. Copie o Google Client ID e Client Secret para os campos Google do Supabase e habilite o provedor.

O segredo Google fica somente no painel Supabase. Nunca o coloque no GitHub ou em `auth-config.js`.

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
