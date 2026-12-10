import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  CheckCheck,
  Copy,
  Check,
  HardDrive,
  Search,
  SearchX,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppShell, PageBanner } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { EXTERNAL_AI_GUIDANCE, EXTERNAL_AI_PROMPT, HELP_TOPICS } from "@/lib/support-content";
import { copiarTexto } from "@/lib/relatorio";
import { buscarAjuda, partesDestacadas } from "@/lib/busca";

const SUGESTOES = ["memória ram", "placa de vídeo", "fonte", "socket", "pdf", "backup"];

function Destaque({ texto, destaques }: { texto: string; destaques: string[] }) {
  return (
    <>
      {partesDestacadas(texto, destaques).map((p, i) =>
        p.marcado ? <mark key={i}>{p.t}</mark> : <span key={i}>{p.t}</span>,
      )}
    </>
  );
}

export const Route = createFileRoute("/perguntas")({
  head: () => ({
    meta: [
      { title: "PC Orçamento · Perguntas e dicas" },
      {
        name: "description",
        content: "Respostas sobre orçamentos, PDF, histórico e dicas de montagem de computadores.",
      },
      { property: "og:title", content: "PC Orçamento · Perguntas e dicas" },
      {
        property: "og:description",
        content: "Tire dúvidas sobre o PC Orçamento e planeje sua montagem com segurança.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QuestionsPage,
});

function QuestionsPage() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("Tudo");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  // Aceita ?q=termo no endereço (ex.: links do Atlas)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q.slice(0, 80));
  }, []);
  const resultados = useMemo(() => buscarAjuda(query, topic), [query, topic]);
  const contagem = useMemo(() => {
    const todos = buscarAjuda(query, "Tudo");
    const c: Record<string, number> = { Tudo: todos.length };
    for (const r of todos) c[r.item.topic] = (c[r.item.topic] ?? 0) + 1;
    return c;
  }, [query]);
  const filtrando = query.trim() !== "" || topic !== "Tudo";
  const limpar = () => {
    setQuery("");
    setTopic("Tudo");
  };
  return (
    <AppShell narrow withFooter>
      <PageBanner
        eyebrow="Central de ajuda"
        title="Perguntas e dicas"
        description="Respostas para seu orçamento. Cuidado em cada escolha da sua próxima montagem."
        badges={[
          { icon: <BookOpen className="h-4 w-4" />, label: "Do primeiro componente ao PDF" },
        ]}
      />
      <main className="help-layout">
        <div className="help-search">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            aria-label="Buscar perguntas"
            placeholder="Buscar: ram, placa de vídeo, fonte, socket, PDF…"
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
        <div className="help-status">
          <span aria-live="polite">
            {resultados.length === 1 ? "1 resultado" : `${resultados.length} resultados`}
            {topic !== "Tudo" ? ` em ${topic}` : ""}
          </span>
          {filtrando && (
            <Button variant="outline" size="sm" onClick={limpar}>
              <X className="h-3.5 w-3.5" />
              Limpar filtros
            </Button>
          )}
        </div>
        <div className="help-filters" aria-label="Assuntos">
          {HELP_TOPICS.map((t) => (
            <Button
              key={t}
              variant="outline"
              className={topic === t ? "selected" : ""}
              aria-pressed={topic === t}
              onClick={() => setTopic(t)}
            >
              {t}
              <span className="help-chip-count">{contagem[t] ?? 0}</span>
            </Button>
          ))}
        </div>
        <section className="help-external-review" aria-labelledby="external-review-title">
          <h2 id="external-review-title">Analisar com IA: revisão fora do site</h2>
          <p>{EXTERNAL_AI_GUIDANCE}</p>
          <ol>
            <li>Escolha “Analisar com IA” no campo Compatível? das peças que deseja revisar.</li>
            <li>Confirme os itens, abra Detalhes, selecione-os e exporte o PDF.</li>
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
        </section>
        <div>
          {resultados.map(({ item, destaques }, i) => (
            <details key={item.q} className="help-question" open={query.trim() !== "" && i < 3}>
              <summary>
                <small>
                  {String(i + 1).padStart(2, "0")} / {item.topic}
                </small>
                <Destaque texto={item.q} destaques={destaques} />
              </summary>
              <p>
                <Destaque texto={item.a} destaques={destaques} />
              </p>
            </details>
          ))}
          {resultados.length === 0 && (
            <div className="help-empty">
              <SearchX className="mx-auto mb-2 h-10 w-10 text-muted-foreground" />
              <h3>Nada encontrado{query.trim() ? ` para “${query.trim()}”` : ""}</h3>
              <p>
                Tente outra palavra, confira a digitação ou veja todos os assuntos. Você também pode
                perguntar ao Atlas, no canto da tela.
              </p>
              <div className="help-empty-sugestoes">
                {SUGESTOES.map((sug) => (
                  <Button
                    key={sug}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTopic("Tudo");
                      setQuery(sug);
                    }}
                  >
                    {sug}
                  </Button>
                ))}
                <Button variant="outline" size="sm" onClick={limpar}>
                  Ver tudo
                </Button>
              </div>
            </div>
          )}
        </div>
        <section className="help-tips" aria-label="Dicas de montagem">
          <article>
            <Wallet className="h-6 w-6 text-primary" />
            <h3>Comece pelo teto</h3>
            <p>
              Reserve uma margem para frete, montagem e periféricos antes de distribuir o
              investimento.
            </p>
          </article>
          <article>
            <CheckCheck className="h-6 w-6 text-primary" />
            <h3>Confira o conjunto</h3>
            <p>
              Socket, memória, fonte e espaço interno precisam funcionar juntos. Verifique as fichas
              técnicas.
            </p>
          </article>
          <article>
            <HardDrive className="h-6 w-6 text-primary" />
            <h3>Guarde uma cópia</h3>
            <p>Exporte a proposta antes de limpar dados do navegador ou mudar de aparelho.</p>
          </article>
        </section>
      </main>
      <footer className="pc-footer">
        Feito por <strong>Pablo Santos</strong>
      </footer>
    </AppShell>
  );
}
