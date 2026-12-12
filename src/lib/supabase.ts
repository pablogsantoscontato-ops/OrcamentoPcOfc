// Ligação com o Supabase (conta e banco de dados) sem biblioteca externa: só fetch.
// A chave abaixo é a "publishable key": é pública por natureza e só permite o que as regras
// de segurança do banco (RLS) deixam — cada pessoa lê e muda apenas os próprios dados.

export const SUPABASE_URL = "https://fzvahgifespfvrgfunjy.supabase.co";
const CHAVE_PUBLICA = "sb_publishable_wu-E4w_s5oQrVoFpKw_tJw_obQHfWmP";

/** Sessão de login guardada no navegador (só o "crachá" de acesso; os dados ficam na conta). */
const CHAVE_SESSAO = "orcamento_pc_sessao";

export interface Usuario {
  id: string;
  email: string;
  criadoEm?: string | undefined;
  nome?: string | undefined;
}

interface Sessao {
  access_token: string;
  refresh_token: string;
  expires_at: number; // segundos (época Unix)
  user: Usuario;
}

export class ErroSupabase extends Error {
  status: number;
  constructor(mensagem: string, status = 0) {
    super(mensagem);
    this.status = status;
  }
}

let sessao: Sessao | null = null;

function lerSessaoGuardada(): Sessao | null {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE_SESSAO) ?? "null") as Sessao | null;
    return s && s.access_token && s.refresh_token && s.user?.id ? s : null;
  } catch {
    return null;
  }
}
function guardarSessao(s: Sessao | null) {
  sessao = s;
  try {
    if (s) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(s));
    else localStorage.removeItem(CHAVE_SESSAO);
  } catch {
    /* navegador bloqueou: a sessão vale só enquanto a aba estiver aberta */
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function paraUsuario(u: any): Usuario {
  return {
    id: String(u?.id ?? ""),
    email: String(u?.email ?? ""),
    criadoEm: typeof u?.created_at === "string" ? u.created_at : undefined,
    nome: typeof u?.user_metadata?.nome === "string" ? u.user_metadata.nome : undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function paraSessao(d: any): Sessao {
  const expira =
    typeof d?.expires_at === "number"
      ? d.expires_at
      : Math.floor(Date.now() / 1000) + (Number(d?.expires_in) || 3600);
  return {
    access_token: String(d.access_token),
    refresh_token: String(d.refresh_token),
    expires_at: expira,
    user: paraUsuario(d.user),
  };
}

/** Traduz as mensagens do Supabase para algo que a pessoa entenda. */
export function traduzirErro(e: unknown): string {
  const m = String((e as Error)?.message ?? e ?? "").toLowerCase();
  if (/failed to fetch|network|load failed|networkerror/.test(m))
    return "Sem conexão com a internet. Tente de novo em instantes.";
  if (/invalid login credentials|invalid_credentials/.test(m)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/.test(m))
    return "Confirme seu e-mail antes de entrar: abra o link que enviamos para a sua caixa de entrada.";
  if (/already registered|already exists|user_already_exists/.test(m))
    return "Já existe uma conta com este e-mail. Use Entrar ou Esqueci a senha.";
  if (/rate limit|too many|over_email_send_rate_limit|security purposes/.test(m))
    return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
  if (/password.*(short|least|weak)|weak_password/.test(m))
    return "Senha fraca: use pelo menos 8 caracteres, com letra, número e símbolo.";
  if (/invalid.*email|email.*invalid|validation_failed/.test(m)) return "Este e-mail não é válido.";
  if (/same_password|should be different/.test(m))
    return "A nova senha precisa ser diferente da atual.";
  if (/jwt|token|session|not authenticated|401/.test(m))
    return "Sua sessão expirou. Entre de novo na sua conta.";
  if (/limite de 500/.test(m)) return "Limite de 500 orçamentos por conta. Apague alguns antigos.";
  return "Não foi possível concluir agora. Tente de novo em instantes.";
}

async function pedir(
  caminho: string,
  opcoes: {
    metodo?: string;
    corpo?: unknown;
    token?: string | null;
    cabecalhos?: Record<string, string>;
  } = {},
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
  const r = await fetch(SUPABASE_URL + caminho, {
    method: opcoes.metodo ?? "GET",
    headers: {
      apikey: CHAVE_PUBLICA,
      "Content-Type": "application/json",
      ...(opcoes.token ? { Authorization: `Bearer ${opcoes.token}` } : {}),
      ...(opcoes.cabecalhos ?? {}),
    },
    body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
  });
  const texto = await r.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let dados: any = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    dados = texto;
  }
  if (!r.ok) {
    const msg =
      dados?.msg ||
      dados?.message ||
      dados?.error_description ||
      dados?.error_code ||
      dados?.error ||
      `Erro ${r.status}`;
    throw new ErroSupabase(String(msg), r.status);
  }
  return dados;
}

/** Endereço do site (com o caminho-base do GitHub Pages) para os links dos e-mails. */
export function enderecoSite(): string {
  return window.location.origin + import.meta.env.BASE_URL;
}

let renovando: Promise<Sessao | null> | null = null;
async function renovar(): Promise<Sessao | null> {
  if (!sessao) return null;
  if (!renovando) {
    const rt = sessao.refresh_token;
    renovando = pedir("/auth/v1/token?grant_type=refresh_token", {
      metodo: "POST",
      corpo: { refresh_token: rt },
    })
      .then((d) => {
        const s = paraSessao(d);
        guardarSessao(s);
        return s;
      })
      .catch((e: unknown) => {
        // Token recusado (conta excluída, senha trocada em outro lugar…): encerra a sessão
        if (e instanceof ErroSupabase && e.status >= 400 && e.status < 500) guardarSessao(null);
        throw e;
      })
      .finally(() => {
        renovando = null;
      });
  }
  return renovando;
}

/** Token válido para falar com o banco (renova sozinho perto de expirar). */
async function token(): Promise<string> {
  if (!sessao) throw new ErroSupabase("not authenticated", 401);
  if (sessao.expires_at - Date.now() / 1000 < 60) await renovar();
  if (!sessao) throw new ErroSupabase("not authenticated", 401);
  return sessao.access_token;
}

/* ---------- Conta ---------- */

export const usuarioAtual = (): Usuario | null => sessao?.user ?? null;

/**
 * Ao abrir o site: recupera a sessão guardada ou a que veio no link do e-mail
 * (confirmação de cadastro ou troca de senha). Devolve o tipo do link, se houver.
 */
export async function iniciarSessao(): Promise<{ tipo: string | null; erro: string | null }> {
  const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
  const p = new URLSearchParams(hash);
  let tipo: string | null = null;
  let erro: string | null = null;
  if (p.get("access_token") && p.get("refresh_token")) {
    tipo = p.get("type");
    try {
      const user = await pedir("/auth/v1/user", { token: p.get("access_token") });
      guardarSessao(
        paraSessao({
          access_token: p.get("access_token"),
          refresh_token: p.get("refresh_token"),
          expires_at: Number(p.get("expires_at")) || undefined,
          expires_in: Number(p.get("expires_in")) || 3600,
          user,
        }),
      );
    } catch (e) {
      erro = traduzirErro(e);
    }
  } else if (p.get("error_description") || p.get("error")) {
    erro = /expired|invalid/i.test(p.get("error_description") ?? "")
      ? "Este link expirou ou já foi usado. Peça um novo."
      : traduzirErro(p.get("error_description") ?? p.get("error"));
  }
  if (p.get("access_token") || p.get("error") || p.get("error_description")) {
    // tira os tokens da barra de endereço
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  if (!sessao) sessao = lerSessaoGuardada();
  if (sessao) {
    try {
      await token();
      const user = await pedir("/auth/v1/user", { token: sessao.access_token });
      guardarSessao({ ...sessao, user: paraUsuario(user) });
    } catch (e) {
      if (e instanceof ErroSupabase && e.status >= 400 && e.status < 500) guardarSessao(null);
      else throw e; // sem internet: deixa quem chamou decidir
    }
  }
  return { tipo, erro };
}

export async function entrar(email: string, senha: string): Promise<Usuario> {
  const d = await pedir("/auth/v1/token?grant_type=password", {
    metodo: "POST",
    corpo: { email: email.trim(), password: senha },
  });
  const s = paraSessao(d);
  guardarSessao(s);
  return s.user;
}

/** Cria a conta. Devolve true se já entrou direto (sem precisar confirmar o e-mail). */
export async function cadastrar(email: string, senha: string, nome: string): Promise<boolean> {
  const d = await pedir(
    `/auth/v1/signup?redirect_to=${encodeURIComponent(enderecoSite() + "conta")}`,
    {
      metodo: "POST",
      corpo: { email: email.trim(), password: senha, data: { nome: nome.trim().slice(0, 40) } },
    },
  );
  if (d?.access_token) {
    guardarSessao(paraSessao(d));
    return true;
  }
  // Supabase devolve um usuário "falso" sem identidades quando o e-mail já existe
  if (d && Array.isArray(d.identities) && d.identities.length === 0)
    throw new ErroSupabase("user already registered", 400);
  return false;
}

export async function esqueciSenha(email: string): Promise<void> {
  await pedir(`/auth/v1/recover?redirect_to=${encodeURIComponent(enderecoSite() + "conta")}`, {
    metodo: "POST",
    corpo: { email: email.trim() },
  });
}

export async function trocarSenha(nova: string): Promise<void> {
  await pedir("/auth/v1/user", { metodo: "PUT", corpo: { password: nova }, token: await token() });
}

export async function sair(): Promise<void> {
  const t = sessao?.access_token;
  guardarSessao(null);
  if (t) await pedir("/auth/v1/logout", { metodo: "POST", token: t }).catch(() => {});
}

export async function excluirConta(): Promise<void> {
  await pedir("/rest/v1/rpc/excluir_minha_conta", {
    metodo: "POST",
    corpo: {},
    token: await token(),
  });
  guardarSessao(null);
}

/* ---------- Dados (tabelas "dados" e "orcamentos") ---------- */

export interface LinhaDado {
  chave: string;
  valor: string;
}
export interface LinhaOrcamento {
  id: number;
  dados: unknown;
  total: number;
  criado_em: string;
}

export async function baixarDados(): Promise<LinhaDado[]> {
  return pedir("/rest/v1/dados?select=chave,valor", { token: await token() });
}

export async function gravarDados(linhas: LinhaDado[]): Promise<void> {
  const uid = sessao?.user.id;
  await pedir("/rest/v1/dados?on_conflict=user_id,chave", {
    metodo: "POST",
    corpo: linhas.map((l) => ({
      user_id: uid,
      chave: l.chave,
      valor: l.valor,
      atualizado_em: new Date().toISOString(),
    })),
    token: await token(),
    cabecalhos: { Prefer: "resolution=merge-duplicates,return=minimal" },
  });
}

export async function apagarDados(chaves: string[]): Promise<void> {
  if (!chaves.length) return;
  await pedir(`/rest/v1/dados?chave=in.(${chaves.map(encodeURIComponent).join(",")})`, {
    metodo: "DELETE",
    token: await token(),
  });
}

export async function baixarOrcamentos(): Promise<LinhaOrcamento[]> {
  return pedir(
    "/rest/v1/orcamentos?select=id,dados,total,criado_em&order=criado_em.desc&limit=500",
    {
      token: await token(),
    },
  );
}

export async function gravarOrcamentos(lista: LinhaOrcamento[]): Promise<void> {
  if (!lista.length) return;
  const uid = sessao?.user.id;
  await pedir("/rest/v1/orcamentos?on_conflict=user_id,id", {
    metodo: "POST",
    corpo: lista.map((o) => ({ user_id: uid, ...o, atualizado_em: new Date().toISOString() })),
    token: await token(),
    cabecalhos: { Prefer: "resolution=merge-duplicates,return=minimal" },
  });
}

export async function apagarOrcamentos(ids: number[]): Promise<void> {
  if (!ids.length) return;
  await pedir(`/rest/v1/orcamentos?id=in.(${ids.join(",")})`, {
    metodo: "DELETE",
    token: await token(),
  });
}
