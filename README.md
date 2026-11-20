<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0D1117,50:2563EB,100:00C6FF&height=230&section=header&text=Or%C3%A7amento%20PC&fontSize=48&fontColor=ffffff&fontAlignY=38&desc=Monte%2C%20organize%20e%20controle%20o%20or%C3%A7amento%20do%20seu%20computador&descSize=17&descAlignY=58&animation=fadeIn" width="100%"/>

<br/>

<img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white"/>
<img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white"/>
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black"/>
<img src="https://img.shields.io/badge/GitHub_Pages-0D1117?style=for-the-badge&logo=github&logoColor=white"/>

<br/><br/>

**🔗 [Acessar o site online](https://pablollindo.github.io/orcamentopc-atualizado/)**

</div>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 💻 Sobre o Projeto

O **Orçamento PC** é uma aplicação web para quem quer **planejar a compra de um computador** sem se perder em planilhas. Você cadastra cada componente da build (processador, placa de vídeo, memória, fonte, periféricos e mais), define um **orçamento máximo** e acompanha em tempo real quanto já gastou, quanto ainda sobra ou quanto passou do limite.

Quando a lista está pronta, é possível **enviar o orçamento para a página de detalhes**, gerar um **PDF** ou um **texto pronto para compartilhar** e guardar tudo no **histórico**.

> [!NOTE]
> O projeto roda **100% no navegador**: não precisa de servidor, cadastro ou banco de dados. Seus dados ficam salvos localmente no seu próprio aparelho.

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## ✨ Funcionalidades

| 🧩 Recurso | 📖 Descrição |
|:-----------|:-------------|
| **Lista de componentes** | Tabela completa com categoria, marca, modelo, compatibilidade, garantia, loja, link, RGB, cor, quantidade, valor, prioridade, status, data da compra e observações |
| **Controle financeiro** | Define o orçamento máximo e mostra o total atual, quanto **sobrou** e quanto **passou** do limite, com cores de alerta |
| **Campos inteligentes** | Sugestões de categorias, marcas, lojas e compatibilidades, com liberdade para digitar o que quiser |
| **Validação** | Os campos obrigatórios são verificados antes de enviar o orçamento |
| **Ações em lote** | Adicionar, duplicar, marcar todos, excluir selecionados e limpar tudo |
| **Detalhes** | Visualização organizada do orçamento enviado, com exportação em **PDF** e geração de **texto** (copiar ou baixar em TXT) |
| **Histórico** | Guarda os orçamentos anteriores, permite visualizar, **recuperar** e excluir |
| **Notas** | Espaço para anotações, com cópia, geração de texto e exportação em PDF |
| **Tema claro e escuro** | Alternância de tema com a preferência salva no navegador |
| **Responsivo** | Layout adaptado para computador, tablet e celular |

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 🖼️ Páginas

| 📄 Página | 🎯 Função |
|:----------|:----------|
| `index.html` | Início: monta a lista de componentes e controla o orçamento |
| `detalhes.html` | Resumo do orçamento enviado, com exportações |
| `historico.html` | Orçamentos salvos anteriormente |
| `notas.html` | Bloco de notas do projeto |
| `sobre.html` | Informações sobre o projeto |
| `contato.html` | Canais de contato |

<!-- Dica: adicione capturas de tela em uma pasta "docs/" e descomente as linhas abaixo
<div align="center">
  <img src="docs/inicio.png" width="48%"/>
  <img src="docs/detalhes.png" width="48%"/>
</div>
-->

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 🛠️ Tecnologias

| 🧱 Camada | ⚙️ Tecnologia |
|:----------|:--------------|
| **Estrutura** | `HTML5` |
| **Estilo** | `CSS3` `Variáveis CSS` `Flexbox` `Grid` `Tema claro/escuro` |
| **Lógica** | `JavaScript puro (Vanilla JS)` |
| **Armazenamento** | `localStorage` (dados salvos no navegador) |
| **Exportação PDF** | `jsPDF` (carregado via CDN) |
| **Hospedagem** | `GitHub Pages` |

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 📂 Estrutura do Projeto

```
orcamentopc-atualizado/
├── index.html
├── detalhes.html
├── historico.html
├── notas.html
├── sobre.html
├── contato.html
├── css/
│   ├── tema.css          # tema visual compartilhado por todas as páginas
│   ├── index.css
│   ├── detalhes.css
│   ├── historico.css
│   ├── notas.css
│   ├── sobre.css
│   └── contato.css
└── js/
    ├── index.js
    ├── detalhes.js
    ├── historico.js
    ├── notas.js
    ├── sobre.js
    └── contato.js
```

> 🎨 Para mudar as cores do site inteiro, edite as variáveis no topo do arquivo `css/tema.css`.

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 🚀 Como Usar

**Online:** acesse o link do site no topo desta página.

**Localmente:**

```bash
# 1. Clone o repositório
git clone https://github.com/pablollindo/orcamentopc-atualizado.git

# 2. Entre na pasta
cd orcamentopc-atualizado

# 3. Abra o index.html no navegador
```

Não é necessário instalar nada: basta dar dois cliques no `index.html`.

### Passo a passo de uso

1. Na página **Início**, clique em **Adicionar Linha** e preencha os componentes.
2. Informe o **Orçamento Máximo** e acompanhe o resumo financeiro.
3. Marque os itens desejados e clique em **Confirmar e enviar para Detalhes**.
4. Em **Detalhes**, exporte o PDF ou gere o texto do orçamento.
5. Consulte ou recupere versões antigas na página **Histórico**.

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 🔒 Privacidade

- Nenhum dado é enviado para servidores.
- Tudo fica salvo no `localStorage` do seu navegador.
- Limpar os dados do navegador apaga as informações salvas. Se precisar guardar um orçamento, exporte o PDF ou o TXT.
- Cada navegador ou aparelho tem a sua própria lista, sem sincronização entre eles.

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 🗺️ Próximos Passos

- [x] Cadastro e controle de componentes
- [x] Controle de orçamento (total, sobra e excedente)
- [x] Página de detalhes com exportação em PDF e TXT
- [x] Histórico com recuperação de orçamentos
- [x] Tema claro e escuro
- [x] Layout responsivo
- [ ] Verificação automática de compatibilidade entre peças
- [ ] Comparador de preços entre lojas
- [ ] Exportar e importar dados em arquivo (backup)
- [ ] Gráficos de gastos por categoria

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563EB,100:00C6FF&height=2" width="100%"/>

## 👤 Autor

**Pablo Gonçalves Santos**
Estudante de Sistemas de Informação | Interesse em Cibersegurança e Infraestrutura de Redes

Projeto desenvolvido com o auxílio de ferramentas de IA.

<div align="center">

<a href="https://www.linkedin.com/in/pablog-sntss/">
  <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn"/>
</a>
<a href="https://github.com/pablogsantoscontato-ops">
  <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"/>
</a>
<a href="mailto:pablogsantos.contato@gmail.com">
  <img src="https://img.shields.io/badge/Email-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Email"/>
</a>

<br/><br/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0D1117,50:2563EB,100:00C6FF&height=120&section=footer" width="100%"/>

</div>
