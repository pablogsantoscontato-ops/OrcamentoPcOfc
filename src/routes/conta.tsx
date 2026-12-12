import { Button } from "@/components/ui/button";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Check,
  Cloud,
  Eye,
  EyeOff,
  History,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell, PageBanner, useApp } from "@/components/AppShell";
import { useConta } from "@/components/Conta";
import {
  calcularTotalLinhas,
  fmt2,
  loadHistorico,
  recuperarNoInicio,
  type OrcamentoSalvo,
} from "@/lib/orcamento";
import {
  EVENTO_DADOS_ALTERADOS,
  cadastrarConta,
  entrarConta,
  esqueciSenha,
  excluirConta,
  sairConta,
  traduzirErro,
  trocarSenha,
} from "@/lib/storage";

type Modo = "entrar" | "criar" | "esqueci" | "nova-senha";
interface BuscaConta {
  modo?: Modo | undefined;
  aviso?: string | undefined;
  confirmado?: boolean | undefined;
}

export const Route = createFileRoute("/conta")({
  validateSearch: (s: Record<string, unknown>): BuscaConta => ({
    modo: ["entrar", "criar", "esqueci", "nova-senha"].includes(String(s["modo"]))
      ? (s["modo"] as Modo)
      : undefined,
    aviso: typeof s["aviso"] === "string" ? s["aviso"].slice(0, 200) : undefined,
    confirmado:
      s["confirmado"] === 1 || s["confirmado"] === "1" || s["confirmado"] === true || undefined,
  }),
  head: () => ({
    meta: [
      { title: "Orçamento PC · Conta" },
      {
        name: "description",
        content:
          "Entre na sua conta para salvar orçamentos, histórico e notas e ver os últimos orçamentos.",
      },
    ],
  }),
  component: ContaPage,
});

/** Regras de senha forte (as mesmas para criar conta e trocar senha). */
const REGRAS_SENHA: { texto: string; ok: (s: string) => boolean }[] = [
  { texto: "8 caracteres ou mais", ok: (s) => s.length >= 8 },
  { texto: "Uma letra", ok: (s) => /\p{L}/u.test(s) },
  { texto: "Um número", ok: (s) => /\d/.test(s) },
  { texto: "Um símbolo (!@#…)", ok: (s) => /[^\p{L}\d\s]/u.test(s) },
];
const senhaForte = (s: string) => REGRAS_SENHA.every((r) => r.ok(s)) && s.length <= 72;

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

function CampoSenha({
  valor,
  onChange,
  rotulo,
  autoComplete,
}: {
  valor: string;
  onChange: (v: string) => void;
  rotulo: string;
  autoComplete: string;
}) {
  const [ver, setVer] = useState(false);
  return (
    <label>
      {rotulo}
      <span className="conta-senha">
        <input
          className="pc-input"
          type={ver ? "text" : "password"}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={72}
          required
        />
        <button
          type="button"
          onClick={() => setVer((v) => !v)}
          aria-label={ver ? "Esconder senha" : "Mostrar senha"}
          title={ver ? "Esconder senha" : "Mostrar senha"}
        >
          {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );
}

function RegrasSenha({ senha }: { senha: string }) {
  return (
    <ul className="conta-regras" aria-label="Regras da senha">
      {REGRAS_SENHA.map((r) => (
        <li key={r.texto} className={r.ok(senha) ? "ok" : ""}>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {r.texto}
        </li>
      ))}
    </ul>
  );
}

function ContaPage() {
  const busca = Route.useSearch();
  const { usuario } = useConta();

  return (
    <AppShell>
      <PageBanner
        eyebrow="Sua conta"
        title={usuario ? "Sua conta" : "Entre ou crie sua conta"}
        description={
          usuario
            ? "Seus orçamentos, histórico e notas ficam salvos aqui e aparecem em qualquer aparelho em que você entrar."
            : "Com uma conta grátis, seus orçamentos, histórico e notas ficam salvos e aparecem em qualquer aparelho."
        }
        badges={[
          { icon: <Cloud className="h-3.5 w-3.5" />, label: "Salvo na nuvem" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Só você vê seus dados" },
        ]}
      />
      {usuario ? <Logado busca={busca} /> : <Visitante busca={busca} />}
    </AppShell>
  );
}

/* ---------------- sem conta ---------------- */

function Visitante({ busca }: { busca: BuscaConta }) {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [modo, setModo] = useState<Modo>(
    busca.modo === "criar" || busca.modo === "esqueci" ? busca.modo : "entrar",
  );
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(
    busca.aviso
      ? { tipo: "erro", texto: busca.aviso }
      : busca.modo === "nova-senha"
        ? { tipo: "erro", texto: "Este link de troca de senha expirou. Peça um novo abaixo." }
        : null,
  );

  useEffect(() => {
    if (busca.modo === "criar" || busca.modo === "entrar" || busca.modo === "esqueci")
      setModo(busca.modo);
  }, [busca.modo]);

  const trocarModo = (m: Modo) => {
    setModo(m);
    setMsg(null);
    void navigate({ to: "/conta", search: { modo: m }, replace: true });
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!emailValido(email)) {
      setMsg({ tipo: "erro", texto: "Digite um e-mail válido." });
      return;
    }
    if (modo === "criar") {
      if (!senhaForte(senha)) {
        setMsg({ tipo: "erro", texto: "A senha ainda não cumpre todas as regras abaixo." });
        return;
      }
      if (senha !== senha2) {
        setMsg({ tipo: "erro", texto: "As duas senhas não são iguais." });
        return;
      }
    }
    setOcupado(true);
    try {
      if (modo === "entrar") {
        await entrarConta(email, senha);
        showToast("✅", "Você entrou! Seus dados estão salvos na conta.");
      } else if (modo === "criar") {
        const entrou = await cadastrarConta(email, senha, nome);
        if (entrou) showToast("✅", "Conta criada! Seu orçamento já está salvo nela.");
        else
          setMsg({
            tipo: "ok",
            texto: `Quase lá! Enviamos um link de confirmação para ${email.trim()}. Abra o e-mail (veja também o spam) e clique no link. Deixe esta aba aberta para não perder o orçamento atual.`,
          });
        setSenha("");
        setSenha2("");
      } else {
        await esqueciSenha(email);
        setMsg({
          tipo: "ok",
          texto:
            "Se existir uma conta com este e-mail, enviamos um link para criar uma nova senha. Veja também o spam.",
        });
      }
    } catch (err) {
      setMsg({ tipo: "erro", texto: traduzirErro(err) });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="conta-grade">
      <section className="pc-card">
        {modo !== "esqueci" && (
          <div className="conta-abas" role="tablist" aria-label="Entrar ou criar conta">
            <button
              type="button"
              role="tab"
              aria-selected={modo === "entrar"}
              onClick={() => trocarModo("entrar")}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modo === "criar"}
              onClick={() => trocarModo("criar")}
            >
              Criar conta
            </button>
          </div>
        )}
        {modo === "esqueci" && <h2 className="mb-3 text-lg font-bold">Esqueci minha senha</h2>}

        <form className="conta-form" onSubmit={(e) => void enviar(e)} noValidate>
          {modo === "criar" && (
            <label>
              Como quer ser chamado (opcional)
              <input
                className="pc-input"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={40}
                autoComplete="nickname"
              />
            </label>
          )}
          <label>
            E-mail
            <input
              className="pc-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              required
            />
          </label>
          {modo !== "esqueci" && (
            <CampoSenha
              rotulo="Senha"
              valor={senha}
              onChange={setSenha}
              autoComplete={modo === "criar" ? "new-password" : "current-password"}
            />
          )}
          {modo === "criar" && (
            <>
              <RegrasSenha senha={senha} />
              <CampoSenha
                rotulo="Repita a senha"
                valor={senha2}
                onChange={setSenha2}
                autoComplete="new-password"
              />
            </>
          )}

          {msg && (
            <p className={`conta-msg ${msg.tipo}`} role={msg.tipo === "erro" ? "alert" : "status"}>
              {msg.texto}
            </p>
          )}

          <Button
            variant="ghost"
            type="submit"
            className="pc-btn pc-btn-primary"
            disabled={ocupado}
          >
            {modo === "entrar" ? (
              <>
                <LogIn className="h-4 w-4" /> {ocupado ? "Entrando…" : "Entrar"}
              </>
            ) : modo === "criar" ? (
              <>
                <UserPlus className="h-4 w-4" /> {ocupado ? "Criando…" : "Criar conta grátis"}
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" /> {ocupado ? "Enviando…" : "Enviar link"}
              </>
            )}
          </Button>

          {modo === "entrar" && (
            <button type="button" className="conta-link" onClick={() => trocarModo("esqueci")}>
              Esqueci minha senha
            </button>
          )}
          {modo === "esqueci" && (
            <button type="button" className="conta-link" onClick={() => trocarModo("entrar")}>
              Voltar para Entrar
            </button>
          )}
          {modo === "criar" && (
            <p className="text-xs text-muted-foreground">
              Ao criar a conta você concorda com a <Link to="/privacidade">Política de dados</Link>.
            </p>
          )}
        </form>
      </section>

      <section className="pc-card politica">
        <h2>Por que criar uma conta?</h2>
        <ul>
          <li>
            <b>Nada se perde:</b> sem conta, o orçamento some ao fechar a aba.
          </li>
          <li>
            <b>Histórico e notas:</b> cada orçamento confirmado fica guardado para recuperar e
            exportar depois.
          </li>
          <li>
            <b>Qualquer aparelho:</b> comece no computador e continue no celular.
          </li>
          <li>
            <b>Grátis e privado:</b> só você vê seus orçamentos. Você pode excluir a conta quando
            quiser.
          </li>
        </ul>
        <p className="mt-3">
          <Link to="/privacidade" className="conta-link">
            Leia a Política de dados
          </Link>
        </p>
      </section>
    </div>
  );
}

/* ---------------- com conta ---------------- */

function Logado({ busca }: { busca: BuscaConta }) {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const { usuario, status, importados } = useConta();
  const [historico, setHistorico] = useState<OrcamentoSalvo[]>([]);
  const [trocando, setTrocando] = useState(busca.modo === "nova-senha");
  const [nova, setNova] = useState("");
  const [nova2, setNova2] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(
    busca.confirmado
      ? { tipo: "ok", texto: "E-mail confirmado! Sua conta está pronta." }
      : busca.modo === "nova-senha"
        ? { tipo: "ok", texto: "Crie sua nova senha abaixo." }
        : null,
  );

  useEffect(() => {
    const carregar = () => setHistorico(loadHistorico());
    carregar();
    window.addEventListener(EVENTO_DADOS_ALTERADOS, carregar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, carregar);
  }, []);

  if (!usuario) return null;
  const ultimos = historico.slice(0, 10);

  const abrir = (item: OrcamentoSalvo) => {
    if (!item.linhas?.length) {
      showToast("⚠️", "Este orçamento não tem peças para abrir.");
      return;
    }
    if (
      !window.confirm(
        "Abrir este orçamento no Início?\n\nEle substitui as peças que estão lá agora.",
      )
    )
      return;
    recuperarNoInicio(item);
    showToast("✅", "Orçamento aberto no Início!");
    void navigate({ to: "/" });
  };

  const salvarSenha = async (e: FormEvent) => {
    e.preventDefault();
    if (!senhaForte(nova)) {
      setMsg({ tipo: "erro", texto: "A nova senha ainda não cumpre todas as regras." });
      return;
    }
    if (nova !== nova2) {
      setMsg({ tipo: "erro", texto: "As duas senhas não são iguais." });
      return;
    }
    setOcupado(true);
    try {
      await trocarSenha(nova);
      setNova("");
      setNova2("");
      setTrocando(false);
      setMsg({ tipo: "ok", texto: "Senha trocada!" });
      void navigate({ to: "/conta", search: {}, replace: true });
    } catch (err) {
      setMsg({ tipo: "erro", texto: traduzirErro(err) });
    } finally {
      setOcupado(false);
    }
  };

  const sair = async () => {
    setOcupado(true);
    await sairConta().catch(() => {});
    setOcupado(false);
    showToast("👋", "Você saiu da conta. Seus dados continuam salvos nela.");
  };

  const excluir = async () => {
    const ok = window.confirm(
      "Excluir sua conta?\n\nIsso apaga para sempre a conta e todos os dados dela: orçamentos, histórico, notas e conversa. Não dá para desfazer.\n\nSe quiser guardar algo, exporte o PDF antes.",
    );
    if (!ok) return;
    const confirma = window.prompt("Para confirmar, digite EXCLUIR (em maiúsculas):");
    if (confirma !== "EXCLUIR") {
      showToast("⚠️", "Exclusão cancelada.");
      return;
    }
    setOcupado(true);
    try {
      await excluirConta();
      showToast("🗑️", "Conta e dados excluídos.");
      void navigate({ to: "/" });
    } catch (err) {
      setMsg({ tipo: "erro", texto: traduzirErro(err) });
    } finally {
      setOcupado(false);
    }
  };

  const rotuloStatus =
    status === "salvo"
      ? "Tudo salvo na conta"
      : status === "salvando" || status === "carregando"
        ? "Salvando…"
        : status === "offline"
          ? "Sem conexão: salva quando voltar"
          : "Não conseguiu salvar: tentando de novo";

  return (
    <div className="conta-grade">
      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <History className="h-5 w-5 text-[var(--accent-brand)]" />
            Últimos orçamentos
          </h2>
          <div>
            <span className="pc-badge">{historico.length} na conta</span>
          </div>
        </div>
        {importados > 0 && (
          <p className="conta-msg ok mb-3">
            {importados} orçamento(s) que estavam só neste navegador foram levados para a sua conta.
          </p>
        )}
        {ultimos.length === 0 ? (
          <div className="empty-state">
            <p>
              Nenhum orçamento salvo ainda. No Início, marque as peças e clique em{" "}
              <b>Confirmar e enviar para Detalhes</b>: o orçamento entra aqui.
            </p>
            <div className="mt-4">
              <Link to="/" className="pc-btn pc-btn-primary">
                Ir para o Início
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ul className="ultimos-lista">
              {ultimos.map((item, i) => {
                const total = calcularTotalLinhas(item.linhas || []);
                const teto = item.orcamentoMaximo || 0;
                const pecas = (item.linhas || [])
                  .map((l) => l.modelo || l.categoria)
                  .filter(Boolean)
                  .join(", ");
                return (
                  <li key={item.id ?? i} className="ultimos-item">
                    <div className="min-w-0">
                      <h3>
                        {new Date(item.data || item.timestamp || Date.now()).toLocaleString(
                          "pt-BR",
                          {
                            dateStyle: "short",
                            timeStyle: "short",
                          },
                        )}{" "}
                        <span className="whitespace-nowrap">
                          · {item.linhas?.length || 0} peça(s)
                        </span>
                      </h3>
                      <p title={pecas}>{pecas || "Sem peças"}</p>
                    </div>
                    <div className="ultimos-total">
                      R$ {fmt2(total)}
                      {teto > 0 && (
                        <small className={total <= teto ? "dentro" : "fora"}>
                          {total <= teto ? "Dentro do teto" : "Passou do teto"} (R$ {fmt2(teto)})
                        </small>
                      )}
                    </div>
                    <div className="ultimos-acoes">
                      <Button
                        variant="ghost"
                        type="button"
                        className="pc-btn pc-btn-recuperar pc-btn-sm"
                        onClick={() => abrir(item)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Abrir no Início
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4">
              <Link to="/historico" className="pc-btn pc-btn-outline-light">
                <History className="h-4 w-4" /> Ver histórico completo
              </Link>
            </div>
          </>
        )}
      </section>

      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <UserRound className="h-5 w-5 text-[var(--accent-brand)]" />
            Dados da conta
          </h2>
        </div>
        <div className="conta-info">
          {usuario.nome && (
            <span>
              Nome: <b>{usuario.nome}</b>
            </span>
          )}
          <span>
            E-mail: <b>{usuario.email}</b>
          </span>
          {usuario.criadoEm && (
            <span>Conta criada em {new Date(usuario.criadoEm).toLocaleDateString("pt-BR")}</span>
          )}
          <span>
            Situação: <b>{rotuloStatus}</b>
          </span>
        </div>

        {msg && (
          <p
            className={`conta-msg ${msg.tipo} mb-3`}
            role={msg.tipo === "erro" ? "alert" : "status"}
          >
            {msg.texto}
          </p>
        )}

        {trocando ? (
          <form className="conta-form mb-4" onSubmit={(e) => void salvarSenha(e)} noValidate>
            <CampoSenha
              rotulo="Nova senha"
              valor={nova}
              onChange={setNova}
              autoComplete="new-password"
            />
            <RegrasSenha senha={nova} />
            <CampoSenha
              rotulo="Repita a nova senha"
              valor={nova2}
              onChange={setNova2}
              autoComplete="new-password"
            />
            <div className="conta-acoes">
              <Button
                variant="ghost"
                type="submit"
                className="pc-btn pc-btn-primary"
                disabled={ocupado}
              >
                <KeyRound className="h-4 w-4" /> Salvar nova senha
              </Button>
              <Button
                variant="ghost"
                type="button"
                className="pc-btn pc-btn-outline-light"
                onClick={() => setTrocando(false)}
              >
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <div className="conta-acoes">
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-outline-light"
              onClick={() => {
                setMsg(null);
                setTrocando(true);
              }}
            >
              <KeyRound className="h-4 w-4" /> Trocar senha
            </Button>
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-outline-light"
              onClick={() => void sair()}
              disabled={ocupado}
            >
              <LogOut className="h-4 w-4" /> Sair
            </Button>
          </div>
        )}

        <div className="conta-perigo">
          <p>
            Excluir a conta apaga na hora todos os seus dados do banco. Veja o que guardamos na{" "}
            <Link to="/privacidade" className="conta-link">
              Política de dados
            </Link>
            .
          </p>
          <Button
            variant="ghost"
            type="button"
            className="pc-btn pc-btn-danger"
            onClick={() => void excluir()}
            disabled={ocupado}
          >
            <Trash2 className="h-4 w-4" /> Excluir conta e dados
          </Button>
        </div>
      </section>
    </div>
  );
}
