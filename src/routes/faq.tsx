import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronRight,
  Copy,
  Cpu,
  FileDown,
  HeartPulse,
  History,
  LifeBuoy,
  MessageCircle,
  Rocket,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppShell, PageBanner } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import {
  EXTERNAL_AI_GUIDANCE,
  EXTERNAL_AI_PROMPT,
  HELP_QUESTIONS,
  HELP_TOPICS,
  type HelpQuestion,
} from "@/lib/support-content";
import { copiarTexto } from "@/lib/relatorio";
import { buscarAjuda, partesDestacadas } from "@/lib/busca";
import { abrirAtlas } from "@/lib/atlas-eventos";

const SUGESTOES = ["como usar", "memória ram", "placa de vídeo", "fonte", "socket", "pdf"];

const ICONES: Record<string, LucideIcon> = {
  "Primeiros passos": Rocket,
  Orçamentos: Wallet,
  Exportação: FileDown,
  Histórico: History,
  Montagem: Wrench,
  Privacidade: ShieldCheck,
  Hardware: Cpu,
  "Uso e cuidados": HeartPulse,
};

const DESCRICOES: Record<string, string> = {
  "Primeiros passos": "Como usar o site do zero",
  Orçamentos: "Peças, totais e limites",
  Exportação: "PDF, TXT e cópia",
  Histórico: "Salvar e recuperar propostas",
  Montagem: "Compatibilidade e equilíbrio",
  Privacidade: "Onde ficam seus dados",
  Hardware: "Escolha de cada peça",
  "Uso e cuidados": "Celular, tema e manutenção",
};

const POPULARES = [
  "Como usar o site? (passo a passo)",
  "Como funciona a barra Exportar?",
  "Como funciona a verificação de compatibilidade?",
  "Qual potência de fonte eu preciso?",
  "Por que o total está R$ 0,00?",
  "Onde ficam meus orçamentos e minhas conversas?",
];

const PASSOS = [
  {
    n: 1,
    t: "Cadastre as peças",
    d: "No Início, use Adicionar Linha e preencha modelo, loja e valor.",
  },
  { n: 2, t: "Defina o teto", d: "Informe o Orçamento Máximo para ver quanto sobra ou falta." },
  {
    n: 3,
    t: "Confira a compatibilidade",
    d: "Os ícones na coluna # avisam socket, memória e fonte.",
  },
  { n: 4, t: "Exporte", d: "Escolha PDF ou TXT e visualize ou baixe com um clique." },
];

function Destaque({ texto, destaques }: { texto: string; destaques: string[] }) {
  return (
    <>
      {partesDestacadas(texto, destaques).map((p, i) =>
        p.marcado ? <mark key={i}>{p.t}</mark> : <span key={i}>{p.t}</span>,
      )}
    </>
  );
}

function Pergunta({
  item,
  destaques,
  aberta,
  indice,
}: {
  item: HelpQuestion;
  destaques: string[];
  aberta: boolean;
  indice: number;
}) {
  // Respostas em passos "1) ... 2) ..." viram lista numerada
  const passos = item.a.split(/\s?(?=\d\)\s)/).filter(Boolean);
  const emPassos = passos.length >= 3 && /^\d\)/.test(passos[0] ?? "");
  return (
    <details className="faq-item" open={aberta}>
      <summary>
        <span className="faq-item-num">{String(indice + 1).padStart(2, "0")}</span>
        <span className="faq-item-q">
          <Destaque texto={item.q} destaques={destaques} />
        </span>
        <ChevronRight className="faq-item-seta h-4 w-4" aria-hidden="true" />
      </summary>
      <div className="faq-item-a">
        {emPassos ? (
          <ol>
            {passos.map((p) => (
              <li key={p}>
                <Destaque texto={p.replace(/^\d\)\s*/, "")} destaques={destaques} />
              </li>
            ))}
          </ol>
        ) : (
          <p>
            <Destaque texto={item.a} destaques={destaques} />
          </p>
        )}
        <span className="faq-item-tag">{item.topic}</span>
      </div>
    </details>
  );
}

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "PC Orçamento · FAQ" },
      {
        name: "description",
        content:
          "Perguntas frequentes sobre o PC Orçamento: como usar o site, PDF, compatibilidade e montagem de PC.",
      },
      { property: "og:title", content: "PC Orçamento · FAQ" },
      {
        property: "og:description",
        content: "Central de ajuda do PC Orçamento: respostas rápidas e dicas de montagem.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FaqPage,
});

function FaqPage() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("Tudo");
  const [verPedido, setVerPedido] = useState(false);
  const [pedidoCopiado, setPedidoCopiado] = useState(false);
  const [pedidoErro, setPedidoErro] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  // Aceita ?q=termo no endereço
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q.slice(0, 80));
  }, []);
  const resultados = useMemo(() => buscarAjuda(query, topic), [query, topic]);
  const contagem = useMemo(() => {
    const c: Record<string, number> = { Tudo: HELP_QUESTIONS.length };
    for (const q of HELP_QUESTIONS) c[q.topic] = (c[q.topic] ?? 0) + 1;
    return c;
  }, []);
  const buscando = query.trim() !== "";
  const filtrando = buscando || topic !== "Tudo";
  const limpar = () => {
    setQuery("");
    setTopic("Tudo");
  };
  // Sem busca: agrupa por assunto, na ordem dos assuntos
  const grupos = useMemo(() => {
    if (buscando) return [];
    return HELP_TOPICS.filter((t) => t !== "Tudo" && (topic === "Tudo" || t === topic)).map(
      (t) => ({ topic: t, itens: resultados.filter((r) => r.item.topic === t) }),
    );
  }, [buscando, resultados, topic]);
  const populares = POPULARES.flatMap((q) => HELP_QUESTIONS.filter((i) => i.q === q));

  return (
    <AppShell narrow withFooter>
      <PageBanner
        eyebrow="Central de ajuda"
        title="Perguntas frequentes"
        description="Tudo sobre o PC Orçamento: como usar, exportar, conferir compatibilidade e escolher cada peça."
        badges={[
          { icon: <LifeBuoy className="h-4 w-4" />, label: `${HELP_QUESTIONS.length} respostas` },
          { icon: <Sparkles className="h-4 w-4" />, label: "Busca tolerante a erros" },
        ]}
      />
      <main className="faq-layout">
        <div className="faq-busca">
          <div className="help-search">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input
              aria-label="Buscar no FAQ"
              placeholder="Pesquise: como usar, ram, fonte, socket, PDF…"
              value={query}
              maxLength={80}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="help-search-clear"
                aria-label="Apagar busca"
                onClick={() => setQuery("")}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="faq-sugestoes" aria-label="Buscas rápidas">
            {SUGESTOES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setTopic("Tudo");
                  setQuery(s);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {!filtrando && (
          <>
            <section className="faq-secao" aria-labelledby="faq-comece">
              <h2 id="faq-comece" className="faq-titulo">
                Comece por aqui
              </h2>
              <ol className="faq-passos">
                {PASSOS.map((p) => (
                  <li key={p.n}>
                    <span>{p.n}</span>
                    <strong>{p.t}</strong>
                    <p>{p.d}</p>
                  </li>
                ))}
              </ol>
              <div className="faq-passos-acoes">
                <Link to="/" className="pc-btn pc-btn-accent">
                  Ir para o Início
                </Link>
                <Button
                  variant="ghost"
                  className="pc-btn pc-btn-outline"
                  onClick={() => abrirAtlas("Como usar o site?")}
                >
                  <MessageCircle className="h-4 w-4" />
                  Pedir um tour ao Atlas
                </Button>
                <Button
                  variant="ghost"
                  className="pc-btn pc-btn-outline"
                  aria-expanded={verPedido}
                  aria-controls="faq-pedido-ia"
                  onClick={() => setVerPedido((v) => !v)}
                >
                  <Sparkles className="h-4 w-4" />
                  {verPedido ? "Ocultar pedido para IA" : "Ver pedido para IA"}
                </Button>
              </div>
              {verPedido && (
                <div id="faq-pedido-ia" className="faq-pedido-ia">
                  <div className="faq-pedido-ia-topo">
                    <strong>Pedido pronto para colar na IA</strong>
                    <Button
                      variant="ghost"
                      className="pc-btn pc-btn-accent"
                      onClick={async () => {
                        try {
                          await copiarTexto(EXTERNAL_AI_PROMPT);
                          setPedidoCopiado(true);
                          setPedidoErro(false);
                          window.setTimeout(() => setPedidoCopiado(false), 2500);
                        } catch {
                          setPedidoErro(true);
                        }
                      }}
                    >
                      {pedidoCopiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {pedidoCopiado ? "Pedido copiado!" : "Copiar pedido"}
                    </Button>
                  </div>
                  <p className="faq-pedido-ia-dica">
                    Cole na IA que preferir (ChatGPT, Gemini, Copilot…) junto com o PDF do seu
                    orçamento. Ela testa compatibilidade, energia e espaço e alerta gargalos. Para
                    um pedido já com as suas peças, peça ao Atlas: “me dá um prompt”.
                  </p>
                  <pre>{EXTERNAL_AI_PROMPT}</pre>
                  {pedidoErro && (
                    <p role="alert">
                      Não foi possível copiar. Selecione o texto acima e copie manualmente.
                    </p>
                  )}
                </div>
              )}
            </section>

            <section className="faq-secao" aria-labelledby="faq-pop">
              <h2 id="faq-pop" className="faq-titulo">
                Mais procuradas
              </h2>
              <div className="faq-populares">
                {populares.map((item) => (
                  <button
                    key={item.q}
                    type="button"
                    onClick={() => {
                      setTopic("Tudo");
                      setQuery(item.q.replace(/[?()]/g, "").slice(0, 80));
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        <section className="faq-secao" aria-labelledby="faq-cat">
          <h2 id="faq-cat" className="faq-titulo">
            Navegue por assunto
          </h2>
          <div className="faq-categorias" role="group" aria-label="Assuntos">
            {HELP_TOPICS.map((t) => {
              const Icone = ICONES[t] ?? LifeBuoy;
              return (
                <button
                  key={t}
                  type="button"
                  className={topic === t ? "ativo" : ""}
                  aria-pressed={topic === t}
                  onClick={() => setTopic(t)}
                >
                  <Icone className="h-5 w-5" />
                  <span className="faq-cat-nome">{t === "Tudo" ? "Todas" : t}</span>
                  <span className="faq-cat-desc">
                    {t === "Tudo" ? "Ver todas as perguntas" : DESCRICOES[t]}
                  </span>
                  <span className="faq-cat-num">{contagem[t] ?? 0}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="help-status">
          <span aria-live="polite">
            {resultados.length === 1 ? "1 resultado" : `${resultados.length} resultados`}
            {topic !== "Tudo" ? ` em ${topic}` : ""}
            {buscando ? ` para “${query.trim()}”` : ""}
          </span>
          {filtrando && (
            <Button variant="outline" size="sm" onClick={limpar}>
              <X className="h-3.5 w-3.5" />
              Limpar filtros
            </Button>
          )}
        </div>

        {buscando ? (
          <div className="faq-lista">
            {resultados.map(({ item, destaques }, i) => (
              <Pergunta key={item.q} item={item} destaques={destaques} aberta={i < 2} indice={i} />
            ))}
          </div>
        ) : (
          grupos.map((g) => {
            const Icone = ICONES[g.topic] ?? LifeBuoy;
            return (
              <section key={g.topic} className="faq-grupo" aria-label={g.topic}>
                <h3>
                  <Icone className="h-4 w-4" />
                  {g.topic}
                  <small>{g.itens.length}</small>
                </h3>
                <div className="faq-lista">
                  {g.itens.map(({ item }, i) => (
                    <Pergunta key={item.q} item={item} destaques={[]} aberta={false} indice={i} />
                  ))}
                </div>
              </section>
            );
          })
        )}

        {resultados.length === 0 && (
          <div className="help-empty">
            <SearchX className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
            <h3>Nada encontrado{buscando ? ` para “${query.trim()}”` : ""}</h3>
            <p>Tente outra palavra, confira a digitação ou pergunte ao Atlas.</p>
            <div className="help-empty-sugestoes">
              <Button variant="outline" size="sm" onClick={() => abrirAtlas(query.trim())}>
                <MessageCircle className="h-3.5 w-3.5" />
                Perguntar ao Atlas
              </Button>
              <Button variant="outline" size="sm" onClick={limpar}>
                Ver todas
              </Button>
            </div>
          </div>
        )}

        <section className="faq-cta">
          <div>
            <h2>Não encontrou sua resposta?</h2>
            <p>
              O Atlas conversa com você aqui mesmo, usa os dados do seu orçamento e funciona sem
              internet.
            </p>
          </div>
          <Button
            variant="ghost"
            className="pc-btn pc-btn-accent"
            onClick={() => abrirAtlas(query.trim())}
          >
            <MessageCircle className="h-4 w-4" />
            Conversar com Atlas
          </Button>
        </section>

        <details className="faq-ia">
          <summary>
            <Sparkles className="h-4 w-4" />
            Analisar com IA: como pedir uma revisão fora do site
          </summary>
          <div className="faq-ia-corpo">
            <p>{EXTERNAL_AI_GUIDANCE}</p>
            <p className="faq-ia-destaque">
              <strong>Compatível não é o mesmo que bom desempenho.</strong> A IA responde com um
              veredito: “Tudo compatível e equilibrado”, “Tudo compatível, mas com gargalo em…” ou
              “Incompatível…”, e diz o que trocar.
            </p>
            <ol>
              <li>Escolha “Analisar com IA” no campo Compatível? das peças que deseja revisar.</li>
              <li>Confirme os itens, abra Detalhes, selecione-os e baixe o PDF.</li>
              <li>Anexe o PDF à IA de sua escolha e envie o pedido abaixo.</li>
              <li>Resolva as pendências e confira os dados oficiais antes de comprar.</li>
            </ol>
            <blockquote>{EXTERNAL_AI_PROMPT}</blockquote>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await copiarTexto(EXTERNAL_AI_PROMPT);
                  setCopied(true);
                  setCopyError(false);
                } catch {
                  setCopyError(true);
                }
              }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Pedido copiado" : "Copiar pedido de revisão"}
            </Button>
            {copyError && (
              <p role="alert">
                Não foi possível copiar. Selecione o pedido acima e copie manualmente.
              </p>
            )}
          </div>
        </details>
      </main>
      <footer className="pc-footer">
        Desenvolvido por <strong>Pablo Gonçalves Santos</strong>
      </footer>
    </AppShell>
  );
}
