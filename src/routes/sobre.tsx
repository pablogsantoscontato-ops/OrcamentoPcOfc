import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  BarChart3,
  Cpu,
  FileDown,
  FileText,
  HelpCircle,
  History,
  Home,
  Info,
  Layers,
  MessageCircle,
  Moon,
  NotebookPen,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AppShell, PageBanner } from "@/components/AppShell";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Orçamento PC · Sobre" },
      {
        name: "description",
        content:
          "Conheça o Orçamento PC, suas novidades, funcionalidades, guia de uso e perguntas frequentes.",
      },
      { property: "og:title", content: "Orçamento PC · Sobre" },
      {
        property: "og:description",
        content:
          "Conheça o Orçamento PC, suas novidades, funcionalidades, guia de uso e perguntas frequentes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SobrePage,
});

const PAGINAS = [
  {
    Icon: Home,
    title: "Início",
    desc: "Adicione, edite e valide todos os componentes da sua workstation.",
    badge: "Cadastro",
  },
  {
    Icon: FileText,
    title: "Detalhes",
    desc: "Visualize o orçamento consolidado e exporte relatórios em PDF ou TXT.",
    badge: "Exportação",
  },
  {
    Icon: History,
    title: "Histórico",
    desc: "Consulte propostas confirmadas e restaure builds antigas em um clique.",
    badge: "Recuperação",
  },
  {
    Icon: NotebookPen,
    title: "Notas",
    desc: "Bloco de notas técnico com salvamento automático e limite de 4.000 caracteres.",
    badge: "Anotações",
  },
  {
    Icon: Info,
    title: "Sobre",
    desc: "Visão geral da plataforma, novidades, recursos e perguntas frequentes.",
    badge: "Documentação",
  },
  {
    Icon: MessageCircle,
    title: "Perguntas e dicas",
    desc: "Respostas sobre orçamentos, exportação e montagem, com atendimento pelo assistente.",
    badge: "Ajuda",
  },
];

const FEATURES = [
  {
    Icon: Layers,
    title: "Gerenciamento Completo",
    desc: "Cadastre categoria, marca, modelo, compatibilidade, loja, garantia e observações.",
  },
  {
    Icon: BarChart3,
    title: "Cálculos em Tempo Real",
    desc: "Acompanhe total, saldo disponível, excedente e percentual de uso instantaneamente.",
  },
  {
    Icon: FileDown,
    title: "Exportação Profissional",
    desc: "Gere documentos prontos em PDF ou TXT com todos os detalhes técnicos.",
  },
  {
    Icon: History,
    title: "Histórico Automático",
    desc: "Todas as propostas confirmadas ficam salvas no histórico da sua conta.",
  },
  {
    Icon: NotebookPen,
    title: "Bloco de Notas",
    desc: "Anote especificações técnicas com salvamento automático e exportação.",
  },
  {
    Icon: ShieldCheck,
    title: "Conta e privacidade",
    desc: "Com conta, seus dados ficam salvos na nuvem e só você os vê.",
  },
  {
    Icon: Moon,
    title: "Tema Claro e Escuro",
    desc: "Interface de alto contraste adaptada para longas sessões de trabalho.",
  },
  {
    Icon: Smartphone,
    title: "Layout Responsivo",
    desc: "Experiência fluida em desktops, tablets e smartphones.",
  },
  {
    Icon: RefreshCw,
    title: "Recuperação Rápida",
    desc: "Restaure qualquer orçamento anterior para o editor principal.",
  },
];

const FAQS = [
  {
    q: "Meus dados ficam seguros?",
    a: "Sim. Com conta, os dados ficam no banco de dados da sua conta, protegidos por regras que só deixam você ver os seus; a senha é guardada embaralhada. Veja a página Política de dados.",
  },
  {
    q: "Como faço para exportar meu orçamento?",
    a: "Marque os itens e, na barra Exportar, escolha PDF ou TXT. Use Visualizar para conferir antes ou Baixar para salvar direto.",
  },
  {
    q: "Posso apagar um orçamento do histórico?",
    a: "Sim. Na página Histórico, selecione os itens e clique em Excluir Selecionados ou Limpar Tudo.",
  },
  {
    q: "Como guardo uma cópia do meu orçamento?",
    a: "Na barra Exportar, escolha PDF ou TXT e clique em Baixar. O arquivo fica no seu aparelho e pode ser compartilhado. Nada é enviado pela internet.",
  },
  {
    q: "O que posso fazer na página de Notas?",
    a: "Registrar ideias e especificações com limite de 4.000 caracteres, salvamento automático e exportação em PDF/TXT.",
  },
  {
    q: "Funciona no celular?",
    a: "Sim. O layout transforma a tabela em cartões estruturados para edição confortável em telas menores.",
  },
  {
    q: "O sistema é gratuito?",
    a: "Sim. O Orçamento PC é totalmente gratuito para uso pessoal ou profissional.",
  },
];

function SobrePage() {
  return (
    <AppShell narrow withFooter>
      <PageBanner
        eyebrow="Sobre a Plataforma"
        title="Precisão técnica para orçamentos de hardware"
        description="Uma ferramenta corporativa para especificar, controlar custos e exportar propostas de computadores com clareza."
        badges={[
          { icon: <Cpu className="h-3.5 w-3.5" />, label: "Montagem profissional" },
          { icon: <TrendingUp className="h-3.5 w-3.5" />, label: "Controle financeiro" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "100% Local" },
        ]}
      />

      <section className="pc-card">
        <h2>
          <Info className="h-5 w-5 text-[var(--accent-brand)]" /> O que é o Orçamento PC?
        </h2>
        <p className="mt-3 text-muted-foreground">
          O <strong className="text-foreground">Orçamento PC</strong> facilita a criação de
          orçamentos detalhados para montagem de computadores. Adicione todos os componentes, defina
          valores e quantidades e acompanhe o total em tempo real com validação, exportação em
          PDF/TXT e histórico automático.
        </p>
      </section>

      <section className="pc-card novidades">
        <div className="novidades-topo">
          <div>
            <h2>
              <Sparkles className="h-5 w-5 text-[var(--accent-brand)]" /> Novidades
            </h2>
            <p className="text-sm text-muted-foreground">
              As principais melhorias desta versão, organizadas por área.
            </p>
          </div>
          <span className="novidades-selo">Atualização</span>
        </div>

        <div className="novidades-grupo">
          <h3>Valores e cálculos</h3>
          <div className="novidades-grid">
            <div className="novidade">
              <span className="novidade-icone">
                <TrendingUp className="h-5 w-5 text-[var(--accent-brand)]" />
              </span>
              <div>
                <h4 className="font-bold">
                  Campos de valor em tempo real <span className="novidade-tag">Novo</span>
                </h4>
                <p className="text-sm text-muted-foreground">
                  Formatação em reais enquanto você digita com separador de milhar e precisão em
                  centavos.
                </p>
              </div>
            </div>
            <div className="novidade">
              <span className="novidade-icone">
                <ShieldCheck className="h-5 w-5 text-[var(--accent-brand)]" />
              </span>
              <div>
                <h4 className="font-bold">
                  Limites de valores e texto <span className="novidade-tag">Novo</span>
                </h4>
                <p className="text-sm text-muted-foreground">
                  Peças até R$ 99.999,99, orçamento até R$ 999.999,99, quantidade até 99 e limites
                  por campo.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="novidades-grupo">
          <h3>Compatibilidade</h3>
          <div className="novidades-grid">
            <div className="novidade">
              <span className="novidade-icone">
                <Cpu className="h-5 w-5 text-[var(--accent-brand)]" />
              </span>
              <div>
                <h4 className="font-bold">
                  Opção “Analisar com IA” <span className="novidade-tag">Novo</span>
                </h4>
                <p className="text-sm text-muted-foreground">
                  Marque peças no PDF e anexe o arquivo a uma IA fora deste site. O pedido pronto
                  faz a IA testar a compatibilidade e alertar gargalos: se tudo for compatível, ela
                  confirma, mas avisa quando alguma peça vai deixar o PC travando ou lento. Confira
                  as especificações oficiais antes de comprar; o site não realiza a análise.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pc-card">
        <h2>
          <Layers className="h-5 w-5 text-[var(--accent-brand)]" /> Páginas do Sistema
        </h2>
        <div className="paginas-grid mt-4">
          {PAGINAS.map(({ Icon, ...p }) => (
            <div key={p.title} className="pagina-item">
              <span className="icon text-[var(--on-accent)]">
                <Icon className="h-5 w-5" />
              </span>
              <h4 className="font-bold">{p.title}</h4>
              <p className="text-sm text-muted-foreground">{p.desc}</p>
              <span className="badge-page">{p.badge}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="pc-card">
        <h2>
          <BarChart3 className="h-5 w-5 text-[var(--accent-brand)]" /> Funcionalidades
        </h2>
        <div className="features-grid mt-4">
          {FEATURES.map(({ Icon, ...f }) => (
            <div key={f.title} className="feature">
              <span className="icon text-[var(--on-accent)]">
                <Icon className="h-5 w-5" />
              </span>
              <h4 className="font-bold">{f.title}</h4>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="pc-card">
        <h2>
          <HelpCircle className="h-5 w-5 text-[var(--accent-brand)]" /> Perguntas Frequentes
        </h2>
        <div className="mt-3 divide-y divide-border">
          {FAQS.map((item) => (
            <div key={item.q} className="py-3.5">
              <div className="text-base font-semibold">{item.q}</div>
              <p className="mt-1 text-sm text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>
        <Link to="/faq" className="pc-btn pc-btn-outline mt-4 inline-flex">
          Ver todas as perguntas no FAQ
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="pc-card border-2 border-[var(--accent-brand)] text-center">
        <Award className="mx-auto mb-3 h-10 w-10 text-[var(--accent-brand)]" />
        <h2 className="justify-center">Créditos</h2>
        <p className="mt-2 text-base font-medium">
          Desenvolvido por <strong>Pablo Gonçalves Santos</strong>
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <span className="badge-tech primary">React</span>
          <span className="badge-tech">Vite</span>
          <span className="badge-tech">TypeScript</span>
          <span className="badge-tech">LocalStorage</span>
          <span className="badge-tech">jsPDF</span>
        </div>
        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
          © 2026 PC Orçamento · Versão 1.0 · Pablo Gonçalves Santos
        </p>
      </section>

      <div className="py-4 text-center">
        <Link to="/" className="pc-btn pc-btn-accent px-8 py-3.5 text-sm">
          <span>Começar a montar seu PC agora</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <footer className="pc-footer">
        Desenvolvido por <strong>Pablo Gonçalves Santos</strong>
      </footer>
    </AppShell>
  );
}
