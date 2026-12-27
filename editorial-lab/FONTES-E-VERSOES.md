# Fontes, versões e auditoria

As cópias em `fontes/` são snapshots dos arquivos indicados. Os SHAs abaixo identificam o blob upstream consultado em 27/12/2026. Consulte o repositório original antes de usar scripts ou dependências; skills podem mudar.

| Skill / arquivo | Origem | SHA do arquivo consultado | Licença / decisão |
|---|---|---|---|
| Storywright | https://github.com/AdrianMastronardi/storywright/blob/main/SKILL.md | a240beda4481a5f04e6d5e5be5d1c9a437a0d41d | MIT; licença preservada |
| Story Architect | https://github.com/narrastory/story-architect-skill/blob/main/SKILL.md | cc7d4da0463e71126a2213b192c54c3ad1a3cdd3 | MIT; licença preservada |
| Fiction Skills README | https://github.com/robskidmore/fiction-skills/blob/main/README.md | 75c2717be3fff52a42805c3e5b9ebe4fc39c4a50 | MIT; README arquivado, buscar arquivos individuais conforme necessidade |
| Novel Architect | https://github.com/nawawwow/skills/blob/main/skills/novel-architect/SKILL.md | 760969f493d2d08754f3300626b14d853069b706 | MIT; licença preservada |
| Novel Storytelling | https://github.com/nawawwow/skills/blob/main/skills/novel-storytelling/SKILL.md | c08b1fc40f4a226b9e722eb24af551802d14080b | MIT; licença preservada |
| General Novel Editor README | https://github.com/Zvaj/GeneralNovelEditorSkill/blob/main/README.md | 2251c48f847268ae477ba2f3b56a5768f0248e79 | MIT declarado; caminho de SKILL.md não confirmado |
| Design Context | https://github.com/ArnavPuri/designskills/blob/main/skills/design-context/SKILL.md | f55b18322da849f5ff89a21b7d79da45f230f846 | MIT; licença preservada |
| Graphic Design | https://github.com/ArnavPuri/designskills/blob/main/skills/graphic-design/SKILL.md | 93e79c6d4e4bc57e37f5b4a6d603f13c0639a328 | MIT; licença preservada |
| Image Generation | https://github.com/ArnavPuri/designskills/blob/main/skills/image-generation/SKILL.md | 85e0b0b55d433c5dc92776e56a3ba84a4c878667 | MIT; licença preservada |
| Image Prompt | https://github.com/Mikefluff/skills/blob/main/skills/image-prompt/SKILL.md | 67c1fc843a804f676d388933c8c0747cf2320c8c | MIT; licença preservada |
| Web Visual Direction | https://github.com/divyanshu-iitian/agent-website-design-skills/blob/main/web-visual-direction/SKILL.md | cd269affbeff5583c0cf4084108f4d52dfba7c34 | MIT; licença preservada |
| Web Design System | https://github.com/divyanshu-iitian/agent-website-design-skills/blob/main/web-design-system/SKILL.md | 0d2526f6dd92d8f65078a4a2c7c1d8cd6cfe2b02 | MIT; licença preservada |
| Responsive UI QA | https://github.com/divyanshu-iitian/agent-website-design-skills/blob/main/responsive-ui-qa/SKILL.md | 27fd9b3eb70e2f942b5806353a474bf3fc3a2759 | MIT; licença preservada |
| Conversion & Accessibility Polish | https://github.com/divyanshu-iitian/agent-website-design-skills/blob/main/conversion-accessibility-polish/SKILL.md | 04494640a24f93cf180d8c80359231180df00865 | MIT; licença preservada |
| Cloudflare Web Perf | https://github.com/cloudflare/skills/blob/main/skills/web-perf/SKILL.md | 9c70b7079aef1fbac9af3669bd38d5dfb712f4b7 | Apache-2.0; licença a preservar junto à fonte |
| Cloudflare Workers Best Practices | https://github.com/cloudflare/skills/blob/main/skills/workers-best-practices/SKILL.md | 8d9947d971b22f29c8b90b0758952e7a37672efa | Apache-2.0; licença a preservar junto à fonte |

## Candidatos da lista inicial que não foram aprovados como fontes executáveis
- `junaid18183/novel-architect-skills`: README encontrado, mas contém apenas título; insuficiente para validar uma skill.
- `0x3-Security/skills`: acesso ao repositório/README retornou 404; não arquivar conteúdo sem verificar a origem.
- A pasta `.system/imagegen` do repositório `openai/skills` foi lida como referência oficial do fluxo de geração de imagens, mas não foi copiada integralmente porque a licença do repositório não foi confirmada nesta consulta. O ChatGPT já dispõe de ferramenta nativa de geração de imagens; o arquivo upstream não instala essa ferramenta.
- O repositório ArnavPuri/designskills não revelou uma skill específica de design de capa de livro; foram selecionadas suas metodologias gerais de contexto visual, design gráfico e geração de imagens.

## Segurança
Skills de terceiros são conteúdo não confiável. Ler e revisar antes de usar; não executar scripts, instalar dependências, usar chaves, permitir ferramentas ou fazer chamadas de rede sem avaliar a necessidade e autorização.
