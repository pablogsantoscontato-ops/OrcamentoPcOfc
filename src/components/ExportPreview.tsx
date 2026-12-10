import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Eye, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  NIVEL_ROTULO,
  RODAPE,
  CREDITOS,
  TEXTO_IA_LINHAS,
  TEXTO_IA_TITULO,
  baixarPDF,
  baixarTXT,
  copiarTexto,
  corPrioridade,
  fmtDataHora,
  paraTexto,
  rotuloLink,
  type Relatorio,
} from "@/lib/relatorio";
import { useApp } from "./AppShell";

type Formato = "pdf" | "txt";
const CHAVE_FORMATO = "orcamento_pc_formato_export";

function formatoSalvo(): Formato {
  try {
    return localStorage.getItem(CHAVE_FORMATO) === "txt" ? "txt" : "pdf";
  } catch {
    return "pdf";
  }
}

/**
 * Barra de exportação compacta, igual em Início, Detalhes, Histórico e Notas:
 * escolha o formato (PDF ou TXT) e use Visualizar ou Baixar. Copiar fica num ícone.
 * `montar` devolve o relatório na hora do clique (ou null se não houver o que exportar).
 */
export function ExportBar({
  montar,
  className = "",
  semCopiar = false,
}: {
  montar: () => Relatorio | null;
  className?: string;
  /** esconde o botão de copiar texto (ex.: tela inicial) */
  semCopiar?: boolean;
}) {
  const { showToast } = useApp();
  const [formato, setFormatoState] = useState<Formato>(formatoSalvo);
  const [aberto, setAberto] = useState<{ rel: Relatorio; formato: Formato } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [textoManual, setTextoManual] = useState<string | null>(null);

  const setFormato = (f: Formato) => {
    setFormatoState(f);
    try {
      localStorage.setItem(CHAVE_FORMATO, f);
    } catch {
      /* preferência não é essencial */
    }
  };

  const obter = () => {
    try {
      return montar();
    } catch {
      showToast("❌", "Não foi possível montar o conteúdo para exportar.");
      return null;
    }
  };

  const baixar = async () => {
    const m = obter();
    if (!m) return;
    if (formato === "txt") {
      if (baixarTXT(m)) showToast("💾", "TXT baixado!");
      else showToast("❌", "O navegador bloqueou o download.");
      return;
    }
    setGerando(true);
    try {
      await baixarPDF(m);
      showToast("✅", "PDF baixado!");
    } catch {
      showToast("❌", "Não foi possível gerar o PDF. Tente de novo.");
    } finally {
      setGerando(false);
    }
  };

  const handleCopiar = async () => {
    const m = obter();
    if (!m) return;
    const texto = paraTexto(m);
    try {
      await copiarTexto(texto);
      setCopiado(true);
      showToast("📋", "Texto copiado!");
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // Último recurso: mostra o texto selecionado para o usuário copiar manualmente.
      setTextoManual(texto);
    }
  };

  return (
    <>
      <div className={`export-bar ${className}`} role="group" aria-label="Exportar">
        <div className="export-formato" role="radiogroup" aria-label="Formato do arquivo">
          {(["pdf", "txt"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={formato === f}
              className={formato === f ? "ativo" : ""}
              onClick={() => setFormato(f)}
            >
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-outline"
          onClick={() => {
            const m = obter();
            if (m) setAberto({ rel: m, formato });
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          Visualizar
        </Button>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-accent"
          onClick={() => void baixar()}
          disabled={gerando}
        >
          {gerando ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          {gerando ? "Gerando..." : `Baixar ${formato.toUpperCase()}`}
        </Button>
        {!semCopiar && (
          <Button
            variant="ghost"
            type="button"
            className="pc-btn pc-btn-outline export-copiar"
            onClick={() => void handleCopiar()}
            disabled={copiado}
            title="Copiar texto"
            aria-label={copiado ? "Texto copiado" : "Copiar texto"}
          >
            {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </Button>
        )}
      </div>
      {aberto && (
        <PreviewModal
          relatorio={aberto.rel}
          formato={aberto.formato}
          onClose={() => setAberto(null)}
        />
      )}
      {textoManual !== null && (
        <Modal titulo="Copiar texto" onClose={() => setTextoManual(null)}>
          <p className="mb-3 text-sm text-muted-foreground">
            O navegador não deixou copiar automaticamente. O texto abaixo já está selecionado: use
            Ctrl+C (ou toque e segure → Copiar).
          </p>
          <textarea
            className="pc-textarea export-manual"
            readOnly
            value={textoManual}
            ref={(el) => el?.select()}
          />
        </Modal>
      )}
    </>
  );
}

/** Janela modal simples e acessível (Esc fecha, foco preso dentro). */
export function Modal({
  titulo,
  onClose,
  children,
  rodape,
  largo = false,
}: {
  titulo: string;
  onClose: () => void;
  children: React.ReactNode;
  rodape?: React.ReactNode;
  largo?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [onClose]);
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        className={`modal-content ${largo ? "modal-largo" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
      >
        <div className="modal-header">
          <h2>{titulo}</h2>
          <Button
            variant="ghost"
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="modal-body">{children}</div>
        {rodape && <div className="modal-footer">{rodape}</div>}
      </div>
    </div>
  );
}

function PreviewModal({
  relatorio,
  formato,
  onClose,
}: {
  relatorio: Relatorio;
  formato: Formato;
  onClose: () => void;
}) {
  const { showToast } = useApp();
  const [gerando, setGerando] = useState(false);
  const baixar = async () => {
    if (formato === "txt") {
      if (baixarTXT(relatorio)) showToast("💾", "TXT baixado!");
      else showToast("❌", "O navegador bloqueou o download.");
      return;
    }
    setGerando(true);
    try {
      await baixarPDF(relatorio);
      showToast("✅", "PDF baixado!");
    } catch {
      showToast("❌", "Não foi possível gerar o PDF. Tente de novo.");
    } finally {
      setGerando(false);
    }
  };
  return (
    <Modal
      titulo={formato === "pdf" ? "Visualizar PDF" : "Visualizar TXT"}
      onClose={onClose}
      largo
      rodape={
        <>
          <Button variant="ghost" type="button" className="pc-btn pc-btn-outline" onClick={onClose}>
            <X className="h-3.5 w-3.5" />
            Fechar
          </Button>
          <Button
            variant="ghost"
            type="button"
            className="pc-btn pc-btn-success"
            onClick={() => void baixar()}
            disabled={gerando}
          >
            {gerando ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {gerando ? "Gerando..." : formato === "pdf" ? "Baixar PDF" : "Baixar TXT"}
          </Button>
        </>
      }
    >
      {formato === "pdf" ? (
        <RelatorioPreview relatorio={relatorio} />
      ) : (
        <pre className="pv-txt">{paraTexto(relatorio)}</pre>
      )}
    </Modal>
  );
}

/** Desenha o relatório na tela imitando o PDF (mesmos blocos, mesma ordem). */
export function RelatorioPreview({ relatorio }: { relatorio: Relatorio }) {
  return (
    <div className="pv-envelope">
      <div className="pv-pagina">
        <div className="pv-topo">
          <span className="pv-logo" aria-hidden="true">
            <span />
          </span>
          <div className="pv-topo-txt">
            <div className="pv-titulo">{relatorio.titulo}</div>
            <div className="pv-marca">PC Orçamento</div>
          </div>
          <div className="pv-data">Gerado em {fmtDataHora(relatorio.data)}</div>
        </div>
        <div className="pv-corpo">
          {relatorio.blocos.map((b, i) => {
            switch (b.t) {
              case "resumo":
                return (
                  <div className="pv-resumo" key={i}>
                    {b.cards.map((c) => (
                      <div className="pv-card" key={c.rotulo}>
                        <span>{c.rotulo}</span>
                        <strong className={c.cor ? `pv-${c.cor}` : ""}>{c.valor}</strong>
                      </div>
                    ))}
                  </div>
                );
              case "secao":
                return (
                  <h3 className="pv-secao" key={i}>
                    {b.texto}
                  </h3>
                );
              case "info":
                return (
                  <div className="pv-info" key={i}>
                    {b.linhas.map((l) => (
                      <p key={l}>{l}</p>
                    ))}
                  </div>
                );
              case "peca":
                return (
                  <div className="pv-peca" key={i}>
                    <div className="pv-peca-titulo">
                      <span className="pv-num">{b.num}</span>
                      {b.titulo}
                    </div>
                    <div className="pv-campos">
                      {b.campos.map((c) => {
                        const prio = c.prioridade ? corPrioridade(c.v) : "";
                        return (
                          <div className={`pv-campo ${c.largo ? "pv-largo" : ""}`} key={c.r}>
                            <span>{c.r}</span>
                            <div>
                              {c.link ? (
                                <a href={c.link} target="_blank" rel="noopener noreferrer">
                                  {rotuloLink(c.link)}
                                </a>
                              ) : prio ? (
                                <span className={`pv-prio pv-prio-${prio}`}>{c.v}</span>
                              ) : (
                                c.v
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              case "avisos":
                return (
                  <div className="pv-avisos" key={i}>
                    <div className="pv-avisos-titulo">Verificação de compatibilidade</div>
                    {b.itens.map((a, k) => (
                      <div className="pv-aviso" key={k}>
                        <b className={`pv-nivel-${a.nivel}`}>{NIVEL_ROTULO[a.nivel]}</b> {a.texto}
                      </div>
                    ))}
                    <div className="pv-avisos-rodape">
                      Verificação básica e local. Confirme sempre no site do fabricante.
                    </div>
                  </div>
                );
              case "nota":
                return (
                  <div className="pv-nota" key={i}>
                    <div className="pv-nota-titulo">{b.titulo}</div>
                    {b.data && <div className="pv-nota-data">{b.data}</div>}
                    <div className="pv-nota-texto">{b.texto}</div>
                  </div>
                );
              case "total":
                return (
                  <div className="pv-total" key={i}>
                    <span>{b.rotulo}</span>
                    <strong>{b.valor}</strong>
                  </div>
                );
              case "vazio":
                return (
                  <div className="pv-vazio" key={i}>
                    {b.texto}
                  </div>
                );
              default:
                return null;
            }
          })}
          {relatorio.ia && (
            <div className="pv-pedido-ia">
              <div className="pv-pedido-ia-titulo">{TEXTO_IA_TITULO}</div>
              {TEXTO_IA_LINHAS.map((l, n) => (
                <p
                  key={n}
                  className={
                    n === 0 || n === TEXTO_IA_LINHAS.length - 1 ? "pv-ia-forte" : "pv-ia-item"
                  }
                >
                  {l}
                </p>
              ))}
            </div>
          )}
          <div className="pv-rodape">
            <strong>{RODAPE}</strong>

            <div className="pv-creditos">{CREDITOS}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
