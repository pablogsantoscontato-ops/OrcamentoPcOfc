import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  MessageCircle,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import logo from "@/assets/pc-logo.png";
import { Button } from "@/components/ui/button";
import { nomeUsuario, responderAtlas } from "@/lib/local-support";
import { copiarTexto } from "@/lib/relatorio";
import { HELP_TOPICS, supportSuggestions } from "@/lib/support-content";
import { readChat, saveChat, clearChat, messageText, type ChatMessage } from "@/lib/chat-storage";
import { EVENTO_DADOS_ALTERADOS, armazenamentoSite } from "@/lib/storage";
import { EVENTO_ABRIR_ATLAS } from "@/lib/atlas-eventos";

function novoId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `m-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Negrito com **texto** (o resto é sempre texto puro, nunca HTML). */
function inline(texto: string): ReactNode[] {
  return texto
    .split(/(\*\*[^*]+\*\*)/g)
    .map((p, i) =>
      p.startsWith("**") && p.endsWith("**") && p.length > 4 ? (
        <strong key={i}>{p.slice(2, -2)}</strong>
      ) : (
        <Fragment key={i}>{p}</Fragment>
      ),
    );
}

/** Mini-markdown seguro: parágrafos, listas "- " e separador "---". */
function Texto({ texto }: { texto: string }) {
  const blocos = texto.split(/\n{2,}/);
  return (
    <>
      {blocos.map((bloco, i) => {
        if (bloco.trim() === "---") return <hr key={i} className="support-sep" />;
        const linhas = bloco.split("\n");
        const itens = linhas.filter((l) => l.startsWith("- "));
        const outras = linhas.filter((l) => !l.startsWith("- "));
        return (
          <div key={i} className="support-bloco">
            {outras.map((l, k) => (
              <p key={k}>{inline(l)}</p>
            ))}
            {itens.length > 0 && (
              <ul>
                {itens.map((l, k) => (
                  <li key={k}>{inline(l.slice(2))}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </>
  );
}

export default function SupportChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [topic, setTopic] = useState("Tudo");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [noFim, setNoFim] = useState(true);
  const [pendente, setPendente] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const explore = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    setMessages(readChat(armazenamentoSite));
    const recarregar = () => setMessages(readChat(armazenamentoSite));
    window.addEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
  }, []);
  useEffect(() => {
    if (open) textarea.current?.focus();
  }, [open]);
  const rolarParaFim = () => {
    const el = lista.current;
    if (el) el.scrollTop = el.scrollHeight;
  };
  useEffect(() => {
    if (open) requestAnimationFrame(rolarParaFim);
  }, [messages, open, busy]);

  const persist = (next: ChatMessage[]) => {
    try {
      saveChat(armazenamentoSite, next);
    } catch {
      setError("O navegador não permitiu salvar esta conversa.");
    }
  };

  const send = async (text: string) => {
    const pergunta = text.trim().slice(0, 500);
    if (!pergunta || busy) return;
    if (explore.current) explore.current.open = false;
    const user: ChatMessage = {
      id: novoId(),
      role: "user",
      parts: [{ type: "text", text: pergunta }],
    };
    const history = [...messages, user];
    setMessages(history);
    persist(history);
    setInput("");
    setError("");
    setSearch("");
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 200));
    let resposta;
    try {
      resposta = responderAtlas(
        pergunta,
        topic,
        messages.map((m) => ({ role: m.role, content: messageText(m) })),
      );
    } catch {
      resposta = { texto: "Desculpe, algo deu errado ao montar a resposta. Tente de novo." };
    }
    const next: ChatMessage[] = [
      ...history,
      {
        id: novoId(),
        role: "assistant",
        parts: [{ type: "text", text: resposta.texto }],
        ...(resposta.opcoes ? { opcoes: resposta.opcoes } : {}),
        ...("copiar" in resposta && resposta.copiar ? { copiar: resposta.copiar } : {}),
      },
    ];
    setMessages(next);
    persist(next);
    setBusy(false);
    textarea.current?.focus();
  };

  // Outras páginas (FAQ) podem abrir o Atlas já com uma pergunta
  useEffect(() => {
    const abrir = (e: Event) => {
      setOpen(true);
      const q = (e as CustomEvent<string>).detail;
      if (typeof q === "string" && q.trim()) setPendente(q.trim());
    };
    window.addEventListener(EVENTO_ABRIR_ATLAS, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_ATLAS, abrir);
  }, []);
  useEffect(() => {
    if (pendente && open && !busy) {
      setPendente(null);
      void send(pendente);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendente, open, busy]);

  const wipe = () => {
    if (busy || !window.confirm("Apagar toda a conversa salva?")) return;
    try {
      clearChat(armazenamentoSite);
      setMessages([]);
      setError("");
      setInput("");
      setSearch("");
      textarea.current?.focus();
    } catch {
      setError("Não foi possível apagar a conversa.");
    }
  };

  const filtered = messages.filter((m) =>
    messageText(m).toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
  );
  const ultimaId = messages.at(-1)?.id;

  return (
    <div className="support-widget">
      {open && (
        <section
          className="support-panel"
          role="dialog"
          aria-label="Atlas — assistente PC Orçamento"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          <header className="support-header">
            <img src={logo} alt="" width={40} height={40} />
            <div>
              <h2>
                Atlas <span>PC Orçamento</span>
              </h2>
              <p>
                <i /> Assistente do site · sem IA externa
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Limpar conversa"
              aria-label="Limpar conversa"
              disabled={busy || messages.length === 0}
              onClick={wipe}
            >
              <Trash2 />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Fechar chat"
              aria-label="Fechar chat"
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
          </header>
          <div className="support-toolbar">
            <label>
              <Search className="h-4 w-4" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Filtrar mensagens por texto"
                placeholder="Filtrar mensagens…"
              />
            </label>
            <select
              aria-label="Assunto do chat"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              {HELP_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div
            className="support-log"
            role="log"
            aria-live="polite"
            ref={lista}
            onScroll={(e) => {
              const el = e.currentTarget;
              setNoFim(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
            }}
          >
            {messages.length === 0 && (
              <div className="support-welcome">
                <img src={logo} alt="" width={60} height={60} />
                <h3>{nomeUsuario() ? `Olá, ${nomeUsuario()}!` : "Vamos montar seu PC?"}</h3>
                <p>
                  Sou o Atlas. Converse comigo do seu jeito: pergunte como usar o site, o total, a
                  compatibilidade das peças ou peça uma divisão de orçamento. Respondo na hora, sem
                  IA externa.
                </p>
                <div className="support-suggestions">
                  {[
                    "Como usar o site?",
                    "Quanto custa tudo?",
                    "Está tudo compatível?",
                    "Falta alguma peça?",
                    "Montar PC gamer com R$ 5.000",
                  ].map((q) => (
                    <Button variant="outline" key={q} disabled={busy} onClick={() => void send(q)}>
                      {q}
                      <ArrowUp className="h-3 w-3 rotate-45" />
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {filtered.map((m) => (
              <div key={m.id} className={`support-msg support-msg--${m.role}`}>
                <div
                  className={
                    m.role === "user" ? "support-user-message" : "support-assistant-message"
                  }
                >
                  <Texto texto={messageText(m)} />
                </div>
                {m.role === "assistant" && m.copiar && (
                  <button
                    type="button"
                    className="support-copiar"
                    onClick={() => {
                      copiarTexto(m.copiar ?? "")
                        .then(() => {
                          setCopiadoId(m.id);
                          setTimeout(() => setCopiadoId(null), 1800);
                        })
                        .catch(() =>
                          setError("Não foi possível copiar. Selecione o texto e copie."),
                        );
                    }}
                  >
                    {copiadoId === m.id ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiadoId === m.id ? "Pedido copiado!" : "Copiar pedido para a IA"}
                  </button>
                )}
                {m.role === "assistant" && m.opcoes && m.id === ultimaId && !search && (
                  <div className="support-opcoes">
                    {m.opcoes.map((o) => (
                      <button key={o} type="button" disabled={busy} onClick={() => void send(o)}>
                        {o}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {search && filtered.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma mensagem encontrada.</p>
            )}
            {busy && <p className="support-digitando">Atlas está preparando a resposta…</p>}
            {error && (
              <p role="alert" className="support-error">
                {error}
              </p>
            )}
          </div>
          {!noFim && (
            <button
              type="button"
              className="support-scroll"
              aria-label="Ir à última mensagem"
              onClick={rolarParaFim}
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}
          {messages.length > 0 && (
            <details className="support-explore" ref={explore}>
              <summary>Mais perguntas · {topic}</summary>
              <div className="support-suggestions">
                {supportSuggestions(topic).map((q) => (
                  <Button variant="outline" key={q} disabled={busy} onClick={() => void send(q)}>
                    {q}
                    <ArrowUp className="h-3 w-3 rotate-45" />
                  </Button>
                ))}
              </div>
            </details>
          )}
          <form
            className="support-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <div className="support-input">
              <textarea
                ref={textarea}
                value={input}
                maxLength={500}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Sua pergunta para Atlas"
                placeholder="Escreva sua pergunta…"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
              />
              <div className="support-input-rodape">
                <Link to="/faq" className="text-xs text-muted-foreground">
                  FAQ completo
                </Link>
                <Button
                  type="submit"
                  size="icon-sm"
                  aria-label="Enviar pergunta"
                  title="Enviar pergunta"
                  disabled={busy || !input.trim()}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p>Com conta, a conversa fica salva · Sem conta, só nesta aba</p>
          </form>
        </section>
      )}
      <Button
        className="support-launcher"
        aria-label={open ? "Fechar assistente" : "Abrir assistente"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X /> : <MessageCircle />}
        <span>{open ? "Fechar" : "Conversar com Atlas"}</span>
      </Button>
    </div>
  );
}
