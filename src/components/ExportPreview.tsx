import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Eye, FileText, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  NIVEL_ROTULO,
  RODAPE,
  TEXTO_IA,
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

/**
 * Barra padrão de exportação, igual em Início, Detalhes, Histórico e Notas:
 * Pré-visualizar PDF · Baixar TXT · Copiar texto.
 * `montar` devolve o relatório na hora do clique (ou null se não houver o que exportar).
 */
export function ExportBar({
  montar,
  className = "",
}: {
  montar: () => Relatorio | null;
  className?: string;
}) {
  const { showToast } = useApp();
  const [aberto, setAberto] = useState<Relatorio | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [textoManual, setTextoManual] = useState<string | null>(null);

  const obter = () => {
    try {
      return montar();
    } catch {
      showToast("❌", "Não foi possível montar o conteúdo para exportar.");
      return null;
    }
  };

  const handleTXT = () => {
    const m = obter();
    if (!m) return;
    if (baixarTXT(m)) showToast("💾", "TXT baixado!");
    else showToast("❌", "O navegador bloqueou o download.");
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
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-document"
          onClick={() => {
            const m = obter();
            if (m) setAberto(m);
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          Pré-visualizar PDF
        </Button>
        <Button variant="ghost" type="button" className="pc-btn pc-btn-text" onClick={handleTXT}>
          <FileText className="h-3.5 w-3.5" />
          Baixar TXT
        </Button>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-outline"
          onClick={() => void handleCopiar()}
          disabled={copiado}
        >
          {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiado ? "Copiado!" : "Copiar texto"}
        </Button>
      </div>
      {aberto && <PreviewModal relatorio={aberto} onClose={() => setAberto(null)} />}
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

function PreviewModal({ relatorio, onClose }: { relatorio: Relatorio; onClose: () => void }) {
  const { showToast } = useApp();
  const [gerando, setGerando] = useState(false);
  const baixar = async () => {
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
      titulo="Pré-visualizar PDF"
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
            {gerando ? "Gerando..." : "Baixar PDF"}
          </Button>
        </>
      }
    >
      <RelatorioPreview relatorio={relatorio} />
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
          <div className="pv-rodape">
            <strong>{RODAPE}</strong>
            {relatorio.ia && <p>{TEXTO_IA}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
