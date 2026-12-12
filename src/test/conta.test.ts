// Conta e salvamento na nuvem, com um Supabase falso (nenhuma conta real é usada).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  STORAGE_KEYS,
  enviar,
  entrarConta,
  estadoConta,
  iniciarArmazenamento,
  ler,
  limparMemoria,
  salvar,
  sairConta,
  temDadosAntigos,
} from "@/lib/storage";

interface Pedido {
  url: string;
  metodo: string;
  corpo: unknown;
  auth: string | null;
}

function supabaseFalso(dados: { chave: string; valor: string }[] = [], orcs: unknown[] = []) {
  const pedidos: Pedido[] = [];
  const resp = (body: unknown, status = 200) =>
    new Response(body === null ? "" : JSON.stringify(body), { status });
  const fetchFalso = vi.fn(async (url: string, init?: RequestInit) => {
    const h = new Headers(init?.headers);
    pedidos.push({
      url,
      metodo: init?.method ?? "GET",
      corpo: init?.body ? JSON.parse(String(init.body)) : undefined,
      auth: h.get("Authorization"),
    });
    if (url.includes("grant_type=password")) {
      const b = JSON.parse(String(init?.body)) as { password: string };
      if (b.password !== "Senha!123")
        return resp({ error_code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
      return resp({
        access_token: "tok",
        refresh_token: "ref",
        expires_in: 3600,
        user: { id: "u1", email: "teste@exemplo.com" },
      });
    }
    if (url.includes("/auth/v1/logout")) return resp(null, 204);
    if (url.includes("/rest/v1/dados") && (init?.method ?? "GET") === "GET") return resp(dados);
    if (url.includes("/rest/v1/orcamentos") && (init?.method ?? "GET") === "GET") return resp(orcs);
    return resp(null, 201);
  });
  vi.stubGlobal("fetch", fetchFalso);
  return pedidos;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  limparMemoria();
});
afterEach(async () => {
  // cada teste começa deslogado (a sessão fica na memória do módulo)
  await sairConta().catch(() => {});
  vi.unstubAllGlobals();
});

describe("Sem conta", () => {
  it("não envia nada para a internet e guarda o rascunho só na aba", async () => {
    const pedidos = supabaseFalso();
    await iniciarArmazenamento();
    expect(estadoConta().usuario).toBeNull();
    salvar(STORAGE_KEYS.linhas, "[]");
    salvar(STORAGE_KEYS.notas, "segredo");
    expect(sessionStorage.getItem(STORAGE_KEYS.linhas)).toBe("[]");
    expect(sessionStorage.getItem(STORAGE_KEYS.notas)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.linhas)).toBeNull();
    expect(pedidos).toHaveLength(0);
  });
  it("o tema continua no aparelho", () => {
    salvar(STORAGE_KEYS.theme, "dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });
});

describe("Com conta", () => {
  it("senha errada dá mensagem clara", async () => {
    supabaseFalso();
    await iniciarArmazenamento();
    await expect(entrarConta("teste@exemplo.com", "errada")).rejects.toThrow();
    expect(estadoConta().usuario).toBeNull();
  });

  it("ao entrar, traz os dados da conta e junta o rascunho da aba", async () => {
    supabaseFalso(
      [{ chave: "notas", valor: "nota da nuvem" }],
      [
        {
          id: 5,
          dados: { linhas: [], total: 10, data: "2026-12-01T10:00:00Z" },
          total: 10,
          criado_em: "2026-12-01T10:00:00Z",
        },
      ],
    );
    await iniciarArmazenamento();
    salvar(STORAGE_KEYS.linhas, '[{"id":1}]');
    await entrarConta("teste@exemplo.com", "Senha!123");
    expect(estadoConta().usuario?.email).toBe("teste@exemplo.com");
    expect(ler(STORAGE_KEYS.notas)).toBe("nota da nuvem");
    expect(ler(STORAGE_KEYS.linhas)).toBe('[{"id":1}]');
    expect(JSON.parse(ler(STORAGE_KEYS.historico) ?? "[]")).toHaveLength(1);
    expect(sessionStorage.getItem(STORAGE_KEYS.linhas)).toBeNull();
  });

  it("envia só o que mudou, com o token da pessoa", async () => {
    const pedidos = supabaseFalso();
    await iniciarArmazenamento();
    await entrarConta("teste@exemplo.com", "Senha!123");
    pedidos.length = 0;
    salvar(STORAGE_KEYS.notas, "oi");
    salvar(
      STORAGE_KEYS.historico,
      JSON.stringify([{ id: 7, linhas: [], total: 3, data: "2026-12-10T00:00:00Z" }]),
    );
    await enviar();
    const dados = pedidos.find((p) => p.url.includes("/rest/v1/dados") && p.metodo === "POST");
    expect(dados?.corpo).toEqual([
      expect.objectContaining({ chave: "notas", valor: "oi", user_id: "u1" }),
    ]);
    expect(dados?.auth).toBe("Bearer tok");
    const orc = pedidos.find((p) => p.url.includes("/rest/v1/orcamentos") && p.metodo === "POST");
    expect(orc?.corpo).toEqual([expect.objectContaining({ id: 7, total: 3 })]);

    // apagar do histórico apaga na conta
    pedidos.length = 0;
    salvar(STORAGE_KEYS.historico, "[]");
    await enviar();
    expect(pedidos.some((p) => p.metodo === "DELETE" && p.url.includes("id=in.(7)"))).toBe(true);
  });

  it("leva os dados da versão antiga para a conta e apaga do navegador", async () => {
    localStorage.setItem(
      STORAGE_KEYS.historico,
      JSON.stringify([{ id: 1, linhas: [], total: 1, data: "2025-01-01" }]),
    );
    localStorage.setItem(STORAGE_KEYS.notas, "nota antiga");
    const pedidos = supabaseFalso();
    await iniciarArmazenamento();
    expect(temDadosAntigos()).toBe(true);
    await entrarConta("teste@exemplo.com", "Senha!123");
    expect(estadoConta().importados).toBe(1);
    expect(temDadosAntigos()).toBe(false);
    expect(pedidos.some((p) => p.url.includes("/rest/v1/orcamentos") && p.metodo === "POST")).toBe(
      true,
    );
    expect(ler(STORAGE_KEYS.notas)).toBe("nota antiga");
  });

  it("ao sair, nada fica no aparelho", async () => {
    supabaseFalso([{ chave: "notas", valor: "x" }]);
    await iniciarArmazenamento();
    await entrarConta("teste@exemplo.com", "Senha!123");
    await sairConta();
    expect(estadoConta().usuario).toBeNull();
    expect(ler(STORAGE_KEYS.notas)).toBeNull();
    expect(localStorage.getItem("orcamento_pc_sessao")).toBeNull();
  });
});
