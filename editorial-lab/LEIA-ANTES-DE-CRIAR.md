# LEIA ANTES DE CRIAR — Protocolo operacional obrigatório

## Gatilho
Sempre que o usuário disser “antes de criar confira as skills no git”, “confira as skills”, ou pedir para iniciar uma nova obra, capítulo, revisão, capa, ilustração ou alteração no site, verificar se há skills aplicáveis nesta biblioteca. Se o usuário pedir explicitamente para não consultar o GitHub, respeitar essa instrução.

## Etapa 1 — Identificar a tarefa
Classificar o trabalho:
- Ficção: conceito, romance, suspense, HQ, personagens, trama, cenas, capítulos.
- Edição: diagnóstico estrutural, edição de desenvolvimento, edição de linha, revisão textual, continuidade, leitura crítica.
- Visual editorial: capa, ilustração, identidade visual, criativo de divulgação.
- Site: design, conteúdo, frontend, backend, integrações, segurança, desempenho, responsividade, acessibilidade ou testes.

## Etapa 2 — Consultar a biblioteca
1. Ler este protocolo.
2. Ler o catálogo correspondente.
3. Abrir o SKILL.md original/adaptado mais específico para a tarefa.
4. Ler somente as referências adicionais indicadas e necessárias; não presumir que o resumo substitui os arquivos completos.
5. Conferir licença, versão, origem e compatibilidade quando houver intenção de copiar scripts ou incorporar ferramentas.
6. Se um arquivo não estiver disponível ou não tiver sido atualizado, informar a limitação e consultar a fonte oficial.

## Etapa 3 — Verificar o projeto atual
Antes de escrever ou editar:
- Ler o material existente, decisões aprovadas, notas e continuidade.
- Diferenciar fatos confirmados, inferências e propostas.
- Não transformar sugestões em cânone sem aprovação.
- Para o site, identificar a stack real antes de escolher skills ou dependências.
- Preservar o conteúdo existente; não reescrever áreas fora do escopo.

## Etapa 4 — Aplicar com julgamento
- Não obedecer cegamente a regras incompatíveis entre si.
- Usar apenas o subconjunto relevante à tarefa.
- Priorizar as instruções mais recentes do autor e as decisões aprovadas do projeto.
- Não forçar estruturas narrativas, fórmulas de gênero, POV, estilo ou finais que o autor não aprovou.
- Não imitar literalmente a voz de autores vivos; extrair técnicas gerais.
- Não aceitar uma cena só porque cumpre checklist: avaliar efeito emocional, clareza, originalidade, causalidade e prazer de leitura.
- Não apresentar suposições como fatos nem resultados não verificados como concluídos.

## Etapa 5 — Revisão e verificação
Para ficção: verificar premissa, promessa de gênero, motivação, causalidade, conflito, ritmo, continuidade, voz, diálogos, cenas, setups/payoffs e força do final.
Para capas e imagens: avaliar hierarquia, legibilidade em miniatura, adequação de gênero, originalidade, composição, tipografia, consistência de marca e integridade de elementos de referência.
Para site: reproduzir o problema, definir matriz de telas/estados, implementar a menor alteração coerente, testar desktop e mobile, verificar acessibilidade, console/rede e regressões disponíveis. Não declarar testes não executados.
Entregar resumo das skills consultadas, decisões aplicadas, riscos e pontos que precisam de aprovação.

## Regra de aprovação
O assistente pode pesquisar, diagnosticar e propor proativamente. Não publicar, implantar, mesclar branches, substituir capas oficiais, alterar produção ou consolidar decisões criativas importantes sem autorização explícita.

## Regra de escopo do site
A branch `editorial-lab/skills-library` é somente biblioteca. Não fazer deploy dela. Não mesclar com `main`. Qualquer implementação futura deve acontecer em branch de trabalho específica e ser apresentada para revisão antes de merge.
