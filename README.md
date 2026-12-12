# PC Orçamento

Site para planejar a montagem de um PC: peças, valores, compatibilidade, histórico, notas, FAQ e o assistente local **Atlas**.

Desenvolvido por **Pablo Gonçalves Santos**.

- Site estático (GitHub Pages), sem servidor próprio: o navegador fala direto com o Supabase só para a conta
- **Com conta** (e-mail e senha): orçamento, histórico, notas e preferências ficam salvos na nuvem e aparecem em qualquer aparelho
- **Sem conta**: dá para montar o orçamento, mas ele vale só enquanto a aba estiver aberta (recarregar mantém; fechar apaga). Histórico e notas pedem login. Para levar o orçamento sem conta, baixe o PDF ou o TXT
- Sem notificações, sem lembretes, sem pop-ups automáticos

## Conta na nuvem (Supabase)

A conta usa o [Supabase](https://supabase.com/) (login e banco de dados) chamado com `fetch`, sem biblioteca extra. O código fica em `src/lib/supabase.ts`; a camada que decide o que vai para a conta é `src/lib/storage.ts`; a tela é a rota `/conta`.

### O que fica onde

| Onde                                       | O quê                                                                                                                                   |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Na conta (Supabase)                        | tabela `orcamentos`: histórico de orçamentos (até 500 por conta)                                                                        |
|                                            | tabela `dados`: orçamento em edição, notas, configurações, conversa com o Atlas, avisos ocultados, formato de exportação, nome do Atlas |
| Só nesta aba (`sessionStorage`, sem conta) | rascunho do orçamento, configurações e conversa com o Atlas; some ao fechar a aba                                                       |
| No navegador (`localStorage`)              | tema claro/escuro e a sessão de login (`orcamento_pc_sessao`, só o token de acesso)                                                     |

Dados de versões antigas do site que estavam no `localStorage` são levados para a conta no primeiro login e apagados do navegador. Quem não quiser criar conta pode apagá-los pela tela de conta.

### Configuração

Não há variáveis de ambiente para o Supabase: o endereço do projeto e a _publishable key_ estão escritos em `src/lib/supabase.ts` (`SUPABASE_URL` e `CHAVE_PUBLICA`). Essa chave é pública por natureza; quem protege os dados são as regras de segurança do banco (RLS), que deixam cada pessoa ler e mudar só os próprios dados.

Para apontar para outro projeto Supabase:

1. Troque `SUPABASE_URL` e `CHAVE_PUBLICA` em `src/lib/supabase.ts`.
2. Troque o endereço em `connect-src` da política de segurança (CSP) em `vite.config.ts`, senão o site publicado não consegue falar com o banco.
3. No projeto Supabase, crie as tabelas `dados` (`user_id`, `chave`, `valor`, `atualizado_em`, única por `user_id, chave`) e `orcamentos` (`user_id`, `id`, `dados`, `total`, `criado_em`, `atualizado_em`, única por `user_id, id`), com RLS ligada, e a função `excluir_minha_conta` (usada em "Excluir conta").
4. Em **Authentication → URL Configuration**, cadastre o endereço do site (com `/conta`) nas URLs de redirecionamento, para os links de confirmação de cadastro e de troca de senha funcionarem.

## Requisitos

- [Node.js](https://nodejs.org/) 20 ou mais novo (recomendado 22)

## Rodar no computador

```bash
npm install
npm run dev        # abre em http://localhost:5173
```

## Outros comandos

```bash
npm test           # testes (Vitest)
npm run lint       # ESLint + Prettier
npm run build      # gera o site estático em dist/
npm run preview    # serve o dist/ localmente
```

## Hospedagem estática

O build gera só arquivos estáticos (`dist/`), então funciona em GitHub Pages, Netlify, Vercel, Cloudflare Pages ou qualquer hospedagem de arquivos.

### GitHub Pages (automático)

1. Envie este projeto para um repositório no GitHub (branch `main`).
2. No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada push na `main` roda `.github/workflows/deploy.yml`: instala, testa, gera e publica.
4. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

O caminho-base é definido pela variável `BASE_PATH` no build (o workflow usa o nome do repositório). Para gerar manualmente:

```bash
BASE_PATH=/nome-do-repositorio/ npm run build
```

O build também cria `404.html` (cópia do `index.html`, para as rotas funcionarem ao recarregar a página) e `.nojekyll`.

### Outra hospedagem na raiz do domínio

Basta `npm run build` (base `/`) e publicar a pasta `dist/`.

## Segurança

- Não há variáveis de ambiente obrigatórias. A única chave no código é a _publishable key_ do Supabase, que é pública; nunca coloque a _secret key_ (ou `service_role`) no site.
- No site publicado, a CSP só permite conexão externa com o endereço do Supabase.
- `.env` está no `.gitignore`; `.env.example` só tem comentários.

## Estrutura

```
src/
  routes/        páginas (Início, Detalhes, Histórico, Notas, Conta, FAQ, Privacidade, Sobre)
  components/    AppShell, Conta, ExportPreview (PDF/TXT/copiar), Compat, SupportChat (Atlas)
  lib/           orcamento, storage (conta/aba), supabase, relatorio (PDF/TXT), compat, busca, local-support (Atlas)
  test/          testes
public/fonts/    fonte Roboto embutida no PDF (acentos corretos)
```

Para mudar as regras de compatibilidade, edite o objeto `REGRAS` em `src/lib/compat.ts`.
