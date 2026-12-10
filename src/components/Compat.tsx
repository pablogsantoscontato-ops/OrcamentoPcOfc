import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Puzzle, Search, X } from "lucide-react";
import { palavras, parecido } from "@/lib/texto";
import { Button } from "@/components/ui/button";
import {
  AVISO_CONSUMO,
  ROTULO,
  avisosOcultos,
  definirAvisosOcultos,
  ordenarAvisos,
  type AvisoCompat,
  type NivelCompat,
} from "@/lib/compat";

const EVENTO = "pco:compat-ocultos";

/** Estado "Ocultar avisos" compartilhado entre o painel e os ícones da tabela. */
export function useAvisosOcultos(): [boolean, (v: boolean) => void] {
  const [ocultos, setOcultos] = useState(false);
  useEffect(() => {
    setOcultos(avisosOcultos());
    const atualizar = () => setOcultos(avisosOcultos());
    window.addEventListener(EVENTO, atualizar);
    return () => window.removeEventListener(EVENTO, atualizar);
  }, []);
  const definir = (v: boolean) => {
    definirAvisosOcultos(v);
    setOcultos(v);
    window.dispatchEvent(new CustomEvent(EVENTO));
  };
  return [ocultos, definir];
}

function IconeNivel({
  nivel,
  className = "h-3.5 w-3.5",
}: {
  nivel: NivelCompat;
  className?: string;
}) {
  if (nivel === "atencao") return <AlertTriangle className={className} />;
  if (nivel === "conferir") return <Search className={className} />;
  return <CheckCircle2 className={className} />;
}

/**
 * Ícone discreto na tabela. Mostra o motivo ao passar o mouse, focar ou tocar.
 * O balão é desenhado fora da tabela (portal, posição fixa), para nunca ficar
 * escondido atrás das linhas ou cortado pela rolagem horizontal.
 */
export function CompatIcone({
  info,
  ocultos,
}: {
  info: { nivel: NivelCompat; textos: string[] } | undefined;
  ocultos: boolean;
}) {
  // lado: "direita" (ao lado do ícone, padrão), "abaixo" ou "acima" quando falta espaço
  const [pos, setPos] = useState<{
    x: number;
    y: number;
    lado: "direita" | "abaixo" | "acima";
    seta: number;
  } | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const abrir = () => {
    const r = botao.current?.getBoundingClientRect();
    if (!r) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const largura = Math.min(300, vw - 16);
    const altura = 110; // estimativa para decidir o lado
    const centroY = r.top + r.height / 2;
    if (r.right + 12 + largura <= vw - 8) {
      // Ao lado do ícone, centralizado na linha
      const y = Math.max(8 + altura / 2, Math.min(centroY, vh - 8 - altura / 2));
      setPos({ x: r.right + 12, y, lado: "direita", seta: centroY - y });
      return;
    }
    const x = Math.max(8, Math.min(r.left + r.width / 2 - 24, vw - largura - 8));
    const seta = r.left + r.width / 2 - x;
    if (r.bottom + 12 + altura <= vh) setPos({ x, y: r.bottom + 10, lado: "abaixo", seta });
    else setPos({ x, y: r.top - 10, lado: "acima", seta });
  };
  const fechar = () => setPos(null);
  useEffect(() => {
    if (!pos) return;
    // Fecha ao rolar ou redimensionar (a posição ficaria errada)
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [pos]);
  if (ocultos || !info || info.nivel === "ok") return null;
  const texto = `${ROTULO[info.nivel]}: ${info.textos.join(" ")}`;
  return (
    <span className="compat-ico-wrap">
      <button
        ref={botao}
        type="button"
        className={`compat-ico nivel-${info.nivel}`}
        aria-label={texto}
        aria-expanded={!!pos}
        onClick={abrir}
        onMouseEnter={abrir}
        onMouseLeave={fechar}
        onFocus={abrir}
        onBlur={fechar}
        onKeyDown={(e) => {
          if (e.key === "Escape") fechar();
        }}
      >
        <IconeNivel nivel={info.nivel} />
      </button>
      {pos &&
        createPortal(
          <div
            className={`compat-dica compat-dica--${info.nivel} compat-dica--${pos.lado}`}
            role="tooltip"
            style={
              {
                left: pos.x,
                top: pos.y,
                "--seta": `${pos.seta}px`,
              } as CSSProperties
            }
          >
            <div className="compat-dica-titulo">
              <IconeNivel nivel={info.nivel} className="h-4 w-4" />
              {info.nivel === "atencao"
                ? "Atenção: possível incompatibilidade"
                : "Conferir antes de comprar"}
            </div>
            {info.textos.length > 1 ? (
              <ul>
                {info.textos.map((t, n) => (
                  <li key={n}>{t}</li>
                ))}
              </ul>
            ) : (
              <p>{info.textos[0]}</p>
            )}
            <span className="compat-dica-rodape">Veja todos os avisos na página Detalhes.</span>
          </div>,
          document.body,
        )}
    </span>
  );
}

/** Filtra avisos por nível, tipo e palavra-chave (sem acento, tolera erro leve). */
export function filtrarAvisos(
  avisos: AvisoCompat[],
  nivel: NivelCompat | "todos",
  tipo: string,
  busca: string,
): AvisoCompat[] {
  const termos = palavras(busca);
  return avisos.filter((a) => {
    if (nivel !== "todos" && a.nivel !== nivel) return false;
    if (tipo !== "Todos" && a.titulo !== tipo) return false;
    if (!termos.length) return true;
    const alvo = palavras(`${a.titulo} ${a.mensagem} ${a.pecas.join(" ")} ${ROTULO[a.nivel]}`);
    return termos.every((t) => alvo.some((w) => w.includes(t) || parecido(w, t)));
  });
}

/** Painel "Verificação de compatibilidade" (Detalhes), com filtros e busca. */
export function CompatPainel({ avisos }: { avisos: AvisoCompat[] }) {
  const [ocultos, setOcultos] = useAvisosOcultos();
  const [nivel, setNivel] = useState<NivelCompat | "todos">("todos");
  const [tipo, setTipo] = useState("Todos");
  const [busca, setBusca] = useState("");
  const todos = ordenarAvisos(avisos);
  const lista = filtrarAvisos(todos, nivel, tipo, busca);
  const tipos = ["Todos", ...Array.from(new Set(todos.map((a) => a.titulo)))];
  const contaNivel = (n: NivelCompat) => todos.filter((a) => a.nivel === n).length;
  const filtrando = nivel !== "todos" || tipo !== "Todos" || busca.trim() !== "";
  return (
    <section className="compat-painel" aria-labelledby="compat-titulo">
      <div className="compat-cab">
        <h3 id="compat-titulo">
          <Puzzle className="h-4 w-4 text-[var(--accent-brand)]" />
          Verificação de compatibilidade
        </h3>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-outline pc-btn-sm"
          onClick={() => setOcultos(!ocultos)}
          aria-pressed={ocultos}
        >
          {ocultos ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {ocultos ? "Mostrar avisos" : "Ocultar avisos"}
        </Button>
      </div>
      {ocultos ? (
        <p className="compat-vazio">
          Avisos ocultos. Clique em &ldquo;Mostrar avisos&rdquo; para ver de novo.
        </p>
      ) : todos.length === 0 ? (
        <p className="compat-vazio">
          Nenhum aviso. Cadastre processador, placa-mãe, memória e fonte (com socket ou chipset, DDR
          e potência) para uma verificação mais completa.
        </p>
      ) : (
        <>
          <div className="compat-filtros">
            <div className="compat-niveis" role="group" aria-label="Filtrar por nível">
              <button
                type="button"
                className={nivel === "todos" ? "ativo" : ""}
                aria-pressed={nivel === "todos"}
                onClick={() => setNivel("todos")}
              >
                Todos <span>{todos.length}</span>
              </button>
              {(["atencao", "conferir", "ok"] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`nivel-${n} ${nivel === n ? "ativo" : ""}`}
                  aria-pressed={nivel === n}
                  onClick={() => setNivel(n)}
                  disabled={contaNivel(n) === 0}
                >
                  <IconeNivel nivel={n} />
                  {ROTULO[n]} <span>{contaNivel(n)}</span>
                </button>
              ))}
            </div>
            <div className="compat-busca-linha">
              <label className="compat-busca">
                <Search className="h-3.5 w-3.5" />
                <input
                  value={busca}
                  maxLength={60}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Palavra-chave: AM5, DDR4, fonte, modelo…"
                  aria-label="Buscar nos avisos por palavra-chave"
                />
              </label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                aria-label="Filtrar por tipo de verificação"
              >
                {tipos.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              {filtrando && (
                <button
                  type="button"
                  className="compat-limpar"
                  onClick={() => {
                    setNivel("todos");
                    setTipo("Todos");
                    setBusca("");
                  }}
                >
                  <X className="h-3.5 w-3.5" /> Limpar
                </button>
              )}
            </div>
          </div>
          {lista.length === 0 ? (
            <p className="compat-vazio">Nenhum aviso com esses filtros.</p>
          ) : (
            <ul className="compat-lista">
              {lista.map((a, i) => (
                <li key={i} className={`compat-item nivel-${a.nivel}`}>
                  <span className="compat-nivel">
                    <IconeNivel nivel={a.nivel} />
                    {ROTULO[a.nivel]}
                  </span>
                  <div className="compat-texto">
                    <strong>{a.titulo}:</strong> {a.mensagem}
                    {a.pecas.length > 0 && <small>Peças: {a.pecas.join(" · ")}</small>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <p className="compat-rodape">
        Verificação básica e local (socket, chipset, memória, fonte, cooler e M.2). Confirme sempre
        no site do fabricante.
      </p>
      <p className="compat-rodape compat-consumo" role="note">
        <strong>Energia:</strong> {AVISO_CONSUMO}
      </p>
    </section>
  );
}
