# PC Orçamento

Site para planejar a montagem de um PC: peças, valores, compatibilidade, histórico, notas, backup e o assistente local **Atlas**.

- 100% no navegador, sem servidor, sem API e sem conta
- Dados salvos no `localStorage` deste navegador (use a página **Backup** para levar a outro aparelho)
- Sem notificações, sem lembretes, sem pop-ups automáticos

Projeto independente: não usa Lovable, Supabase nem nenhum serviço externo.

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

- Não há chaves nem variáveis de ambiente. `.env` está no `.gitignore`; `.env.example` só tem comentários.
- Backups importados são validados e tratados sempre como texto; campos desconhecidos são ignorados.

## Estrutura

```
src/
  routes/        páginas (Início, Detalhes, Histórico, Notas, Backup, Perguntas, Sobre)
  components/    AppShell, ExportPreview (PDF/TXT/copiar), Compat, SupportChat (Atlas)
  lib/           orcamento, storage, relatorio (PDF/TXT), compat, busca, backup, local-support (Atlas)
  test/          testes
public/fonts/    fonte Roboto embutida no PDF (acentos corretos)
```

Para mudar as regras de compatibilidade, edite o objeto `REGRAS` em `src/lib/compat.ts`.
