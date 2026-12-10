// Acesso seguro ao localStorage. Tudo do site fica só neste navegador.
// Se o armazenamento estiver cheio ou bloqueado (modo anônimo, política do navegador),
// nada quebra: as funções devolvem um valor padrão e avisam a interface por um evento.

export const STORAGE_KEYS = {
  linhas: "orcamento_pc_linhas",
  atual: "orcamento_pc_atual",
  historico: "orcamento_pc_historico",
  notas: "orcamento_pc_notas",
  notasData: "orcamento_pc_notas_data",
  config: "orcamento_pc_config",
  contatos: "orcamento_pc_contatos",
  chat: "orcamento_pc_support_chat",
  ocultarAvisos: "orcamento_pc_ocultar_avisos",
  ultimoBackup: "orcamento_pc_ultimo_backup",
  theme: "theme",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const EVENTO_ERRO_ARMAZENAMENTO = "pco:erro-armazenamento";
export const EVENTO_DADOS_ALTERADOS = "pco:dados-alterados";

function avisarErro(erro: unknown) {
  if (typeof window === "undefined") return;
  const cheio =
    erro instanceof DOMException &&
    (erro.name === "QuotaExceededError" || erro.name === "NS_ERROR_DOM_QUOTA_REACHED");
  window.dispatchEvent(
    new CustomEvent(EVENTO_ERRO_ARMAZENAMENTO, {
      detail: cheio
        ? "O armazenamento do navegador está cheio. Faça um backup e apague itens antigos."
        : "O navegador bloqueou o armazenamento local. Seus dados podem não ser salvos.",
    }),
  );
}

export function storageDisponivel(): boolean {
  try {
    const k = "__pco_teste__";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

export function lerJSON<T>(chave: string, padrao: T): T {
  const bruto = ler(chave);
  if (bruto === null) return padrao;
  try {
    return JSON.parse(bruto) as T;
  } catch {
    return padrao;
  }
}

export function salvar(chave: string, valor: string): boolean {
  try {
    localStorage.setItem(chave, valor);
    return true;
  } catch (e) {
    avisarErro(e);
    return false;
  }
}

export function salvarJSON(chave: string, valor: unknown): boolean {
  return salvar(chave, JSON.stringify(valor));
}

export function remover(chave: string): void {
  try {
    localStorage.removeItem(chave);
  } catch (e) {
    avisarErro(e);
  }
}

export interface ConfigApp {
  orcamentoMaximo: number;
}

export function lerConfig(): ConfigApp {
  const c = lerJSON<Partial<ConfigApp>>(STORAGE_KEYS.config, {});
  const n = Number(c?.orcamentoMaximo);
  return { orcamentoMaximo: Number.isFinite(n) && n > 0 ? n : 0 };
}

export function salvarConfig(c: ConfigApp): boolean {
  return salvarJSON(STORAGE_KEYS.config, c);
}

/** Avisa as páginas abertas que os dados mudaram (ex.: após importar um backup). */
export function avisarDadosAlterados(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENTO_DADOS_ALTERADOS));
}
