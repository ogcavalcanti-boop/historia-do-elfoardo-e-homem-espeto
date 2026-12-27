# Catálogo de skills — Desenvolvimento do site Selo Cavalcanti

## Stack confirmada no repositório
README e index.html da branch main foram consultados. A base atual é:
- HTML, CSS e JavaScript puros.
- Cloudflare Pages Functions.
- Cloudflare KV (binding `COMICS_IMAGES`).
- Supabase e integrações já existentes devem ser verificadas no código antes de qualquer alteração.
Não presumir React, Next.js, Vite, Tailwind ou Wrangler config: os arquivos de configuração procurados não foram encontrados na raiz consultada.

## Skills selecionadas
1. **Cloudflare Workers Best Practices** — padrões de runtime, bindings, segurança, logs, segredos, validação e APIs da plataforma. Aplicar somente quando a mudança envolver Pages Functions/Workers; preservar o Pages existente. Fonte: https://github.com/cloudflare/skills/tree/main/skills/workers-best-practices
2. **Cloudflare Web Performance** — auditoria de Core Web Vitals, requests, imagens, fontes, render-blocking e acessibilidade. Fonte: https://github.com/cloudflare/skills/tree/main/skills/web-perf
3. **Web Visual Direction** — direção de arte com base em produto, público, hierarquia e implementação. Fonte: https://github.com/divyanshu-iitian/agent-website-design-skills/tree/main/web-visual-direction
4. **Web Design System** — tokens, tipografia, cores semânticas, estados, componentes e consistência. Fonte: https://github.com/divyanshu-iitian/agent-website-design-skills/tree/main/web-design-system
5. **Responsive UI QA** — matriz de telas e estados, diagnóstico de overflow, regressões e verificação cross-viewport. Fonte: https://github.com/divyanshu-iitian/agent-website-design-skills/tree/main/responsive-ui-qa
6. **Conversion & Accessibility Polish** — navegação, formulários, CTAs, semântica, teclado, foco, contraste e acessibilidade. Fonte: https://github.com/divyanshu-iitian/agent-website-design-skills/tree/main/conversion-accessibility-polish
7. **Designskills** — contexto de marca, design gráfico e imagem como referências para peças visuais e materiais do site. Fonte: https://github.com/ArnavPuri/designskills

## Skills deliberadamente não selecionadas
- React/Next.js-specific skills: não correspondem à stack HTML/CSS/JS atual.
- Wrangler CLI-specific workflow: não há configuração Wrangler confirmada na raiz; consultar somente se o projeto passar a usá-la.
- Skills que dependam de chaves pagas/API externa não devem ser introduzidas sem aprovação e análise de custo.
- Repositórios com README vazio, caminho de skill não encontrado ou origem/licença incerta não são copiados como executáveis.

## Protocolo de mudança no site
1. Ler instruções e inspecionar arquivos atuais antes de codificar.
2. Entender o fluxo existente e identificar arquivos impactados.
3. Preservar comportamento desktop ao corrigir mobile: testar ambos, não duplicar regras sem necessidade.
4. Manter mudanças pequenas, reversíveis e em branch própria.
5. Não mexer em domínio, DNS, secrets, Pages settings, KV, Supabase, Asaas ou deploy sem autorização explícita.
6. Verificar funcionamento real e declarar claramente o que não foi testado.
7. Apresentar diff/preview e aguardar aprovação antes de merge ou deploy.
