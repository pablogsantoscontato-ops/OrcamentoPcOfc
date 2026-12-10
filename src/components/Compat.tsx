import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Puzzle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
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

/** Ícone discreto na tabela. Mostra o motivo ao passar o mouse ou tocar. */
export function CompatIcone({
  info,
  ocultos,
}: {
  info: { nivel: NivelCompat; textos: string[] } | undefined;
  ocultos: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  if (ocultos || !info || info.nivel === "ok") return null;
  const texto = `${ROTULO[info.nivel]}: ${info.textos.join(" ")}`;
  return (
    <span className="compat-ico-wrap">
      <button
        type="button"
        className={`compat-ico nivel-${info.nivel}`}
        aria-label={texto}
        title={texto}
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        onBlur={() => setAberto(false)}
      >
        <IconeNivel nivel={info.nivel} />
      </button>
      {aberto && (
        <span className="compat-dica" role="tooltip">
          {texto}
        </span>
      )}
    </span>
  );
}

/** Painel "Verificação de compatibilidade" (Detalhes). */
export function CompatPainel({ avisos }: { avisos: AvisoCompat[] }) {
  const [ocultos, setOcultos] = useAvisosOcultos();
  const lista = ordenarAvisos(avisos);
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
      ) : lista.length === 0 ? (
        <p className="compat-vazio">
          Nenhum aviso. Cadastre processador, placa-mãe, memória e fonte (com socket, DDR e
          potência) para uma verificação mais completa.
        </p>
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
      <p className="compat-rodape">
        Verificação básica e local. Confirme sempre no site do fabricante.
      </p>
    </section>
  );
}
