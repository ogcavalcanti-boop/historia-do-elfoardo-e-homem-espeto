# Taboas City Comics

Portal de HQs independentes, com leitor dinâmico e painel privado para publicação de imagens.

## Como funciona
- A homepage não contém mais a edição ilustrada antiga fixa no código.
- A HQ publicada é montada com imagens enviadas pela área do editor.
- O editor permite cadastrar capa, páginas, imagens de personagens e imagens de destaque.
- A prévia organiza a capa e as páginas por numeração.
- Cada imagem pode ser removida individualmente.
- As imagens são armazenadas no Cloudflare KV, na binding `COMICS_IMAGES`.

## Configuração
O projeto usa Cloudflare Pages Functions. Configure as variáveis secretas `EDITOR_PASSWORD` nos ambientes Production e Preview do projeto Pages. Nunca coloque a senha no repositório.

## Tecnologias
HTML, CSS e JavaScript puros; Cloudflare Pages Functions e KV.
