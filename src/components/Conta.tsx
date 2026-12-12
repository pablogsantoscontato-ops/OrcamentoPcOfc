import { Link, useRouterState } from "@tanstack/react-router";
import {
  AlertTriangle,
  Archive,
  CloudOff,
  LogIn,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { EXEMPLOS_INICIAIS, type ComponenteLinha } from "@/lib/orcamento";
import {
  EVENTO_CONTA,
  EVENTO_RASCUNHO,
  STORAGE_KEYS,
  lerConfig,
  lerJSON,
  apagarDadosAntigos,
  estadoConta,
  temDadosAntigos,
  type EstadoConta,
} from "@/lib/storage";

/** Estado do login e do salvamento, atualizado sozinho. */
export function useConta(): EstadoConta {
  const [estado, setEstado] = useState<EstadoConta>(estadoConta);
  useEffect(() => {
    const atualizar = () => setEstado(estadoConta());
    atualizar();
    window.addEventListener(EVENTO_CONTA, atualizar);
    return () => window.removeEventListener(EVENTO_CONTA, atualizar);
  }, []);
  return estado;
}

const ROTULO_STATUS: Record<EstadoConta["status"], string> = {
  visitante: "",
  carregando: "Carregando…",
  salvando: "Salvando…",
  salvo: "Salvo na conta",
  offline: "Sem conexão",
  erro: "Não salvou",
};

/** Botão do topo: "Entrar" ou o nome da pessoa com o estado do salvamento. */
export function BotaoConta({ onClick }: { onClick?: () => void }) {
  const { usuario, status } = useConta();
  const nome = usuario ? (usuario.nome || usuario.email.split("@")[0] || "Conta").slice(0, 14) : "";
  return (
    <Link
      to="/conta"
      className={`theme-toggle conta-btn ${usuario ? "logado" : ""}`}
      onClick={onClick}
      title={usuario ? `${usuario.email} · ${ROTULO_STATUS[status]}` : "Entrar ou criar conta"}
      aria-label={usuario ? `Conta de ${nome}: ${ROTULO_STATUS[status]}` : "Entrar ou criar conta"}
    >
      {usuario ? (
        <>
          <span className={`conta-ponto ${status}`} aria-hidden="true" />
          <UserRound className="h-3.5 w-3.5" />
          <span className="conta-nome">{nome}</span>
        </>
      ) : (
        <>
          <LogIn className="h-3.5 w-3.5" />
          <span>Entrar</span>
        </>
      )}
    </Link>
  );
}

/** Mostrado no lugar de Histórico e Notas para quem não entrou. */
export function PedirLogin({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="pc-card pedir-login">
      <ShieldCheck
        className="mx-auto mb-3 h-11 w-11 text-[var(--accent-brand)]"
        aria-hidden="true"
      />
      <h2>{titulo}</h2>
      <p>{children}</p>
      <div className="pedir-login-acoes">
        <Link to="/conta" search={{ modo: "entrar" }} className="pc-btn pc-btn-primary">
          <LogIn className="h-4 w-4" /> Entrar
        </Link>
        <Link to="/conta" search={{ modo: "criar" }} className="pc-btn pc-btn-outline-light">
          Criar conta grátis
        </Link>
      </div>
      <p className="pedir-login-nota">
        Sem conta, o orçamento do Início funciona normalmente, mas some ao fechar a aba.{" "}
        <Link to="/privacidade">Como seus dados são guardados</Link>
      </p>
    </section>
  );
}

/** Aviso no topo para quem tem dados da versão antiga (salvos só no navegador). */
export function FaixaDadosAntigos() {
  const { usuario } = useConta();
  const [tem, setTem] = useState(false);
  useEffect(() => {
    setTem(!usuario && temDadosAntigos());
  }, [usuario]);
  if (!tem) return null;
  return (
    <div className="faixa-conta" role="status">
      <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        Achamos orçamentos e notas salvos neste navegador pela versão antiga do site. Agora tudo
        fica na sua conta: <b>entre ou crie uma conta</b> e eles vão para ela automaticamente.
      </span>
      <span className="faixa-conta-acoes">
        <Link to="/conta" className="pc-btn pc-btn-primary pc-btn-sm">
          <LogIn className="h-3.5 w-3.5" /> Entrar
        </Link>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-outline-light pc-btn-sm"
          onClick={() => {
            if (
              window.confirm(
                "Apagar os orçamentos, o histórico e as notas antigos guardados neste navegador?\n\nNão dá para desfazer.",
              )
            ) {
              apagarDadosAntigos();
              setTem(false);
            }
          }}
        >
          <Trash2 className="h-3.5 w-3.5" /> Apagar daqui
        </Button>
      </span>
    </div>
  );
}

/** Aviso quando a conta não está conseguindo salvar. */
export function FaixaSemConexao() {
  const { usuario, status, erro } = useConta();
  if (!usuario || (status !== "offline" && status !== "erro")) return null;
  return (
    <div className="faixa-conta faixa-conta--alerta" role="status">
      <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {erro || "Sem conexão."} Pode continuar editando: o que mudou será salvo na conta quando a
        conexão voltar. Não feche a aba até aparecer <b>Salvo na conta</b> no topo.
      </span>
    </div>
  );
}

/**
 * Quem está sem conta já montou algo próprio? (as peças de exemplo do primeiro acesso não contam)
 */
export function visitanteTemOrcamento(): boolean {
  if (lerConfig().orcamentoMaximo > 0) return true;
  if (lerJSON<unknown>(STORAGE_KEYS.atual, null)) return true;
  if (lerJSON<unknown>(STORAGE_KEYS.historico, null)) return true;
  const linhas = lerJSON<unknown>(STORAGE_KEYS.linhas, null);
  if (!Array.isArray(linhas)) return false;
  const assinatura = (l: Partial<ComponenteLinha>) =>
    [
      l.categoria,
      l.marca,
      l.modelo,
      l.compatibilidade,
      l.loja,
      Number(l.valor) || 0,
      Number(l.quantidade) || 0,
    ]
      .map((x) => String(x ?? "").trim())
      .join("|");
  const exemplos = EXEMPLOS_INICIAIS.map(assinatura);
  const atuais = (linhas as Partial<ComponenteLinha>[]).map(assinatura);
  // vazio (a pessoa limpou) ou igual ao exemplo = nada a perder
  if (atuais.length === 0) return false;
  return atuais.length !== exemplos.length || atuais.some((a, i) => a !== exemplos[i]);
}

const CHAVE_ADIADO = "orcamento_pc_aviso_conta_adiado";

/**
 * Sem conta e com orçamento montado: avisa que os dados se perdem ao fechar a aba,
 * e o navegador pergunta antes de fechar ou recarregar.
 */
export function FaixaSemConta() {
  const { usuario } = useConta();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [tem, setTem] = useState(false);
  const [adiado, setAdiado] = useState(() => {
    try {
      return sessionStorage.getItem(CHAVE_ADIADO) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (usuario) {
      setTem(false);
      return;
    }
    // quem tem dados da versão antiga já vê a outra faixa (e esses dados não somem ao fechar)
    const conferir = () => setTem(!temDadosAntigos() && visitanteTemOrcamento());
    conferir();
    window.addEventListener(EVENTO_RASCUNHO, conferir);
    return () => window.removeEventListener(EVENTO_RASCUNHO, conferir);
  }, [usuario]);

  // Fechar/recarregar a aba com orçamento sem conta: o navegador confirma antes
  useEffect(() => {
    if (!tem) return;
    const antes = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, [tem]);

  if (!tem || adiado || pathname.endsWith("/conta")) return null;
  return (
    <div className="faixa-conta faixa-conta--alerta" role="status">
      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" aria-hidden="true" />
      <span>
        <b>Seu orçamento não está salvo.</b> Sem conta, ele some quando você fechar ou recarregar
        esta aba. Crie uma conta grátis para guardar e ver em qualquer aparelho.
      </span>
      <span className="faixa-conta-acoes">
        <Link to="/conta" search={{ modo: "criar" }} className="pc-btn pc-btn-primary pc-btn-sm">
          Criar conta
        </Link>
        <Link
          to="/conta"
          search={{ modo: "entrar" }}
          className="pc-btn pc-btn-outline-light pc-btn-sm"
        >
          <LogIn className="h-3.5 w-3.5" /> Entrar
        </Link>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-outline-light pc-btn-sm"
          aria-label="Esconder este aviso por agora"
          title="Esconder por agora (o navegador ainda avisa antes de fechar a aba)"
          onClick={() => {
            setAdiado(true);
            try {
              sessionStorage.setItem(CHAVE_ADIADO, "1");
            } catch {
              /* ignora */
            }
          }}
        >
          <X className="h-3.5 w-3.5" /> Agora não
        </Button>
      </span>
    </div>
  );
}
