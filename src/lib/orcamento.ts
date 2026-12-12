import { STORAGE_KEYS, lerConfig, lerJSON, salvarConfig, salvarJSON } from "./storage";

export { STORAGE_KEYS };

export interface ComponenteLinha {
  id: number;
  selecionado: boolean;
  categoria: string;
  marca: string;
  modelo: string;
  compatibilidade: string;
  garantia: string;
  loja: string;
  link: string;
  rgb: string;
  cor: string;
  quantidade: number;
  valor: number;
  prioridade: string;
  status: string;
  dataCompra: string;
  observacoes: string;
  compativel: string;
}

export interface OrcamentoSalvo {
  id?: number;
  selecionado?: boolean;
  linhas: ComponenteLinha[];
  orcamentoMaximo: number;
  total: number;
  data: string;
  timestamp?: number;
}

export interface ContatoMensagem {
  nome: string;
  email: string;
  assunto: string;
  mensagem: string;
  data: string;
}

export const MAX_PRECO = 99999.99;
export const MAX_ORCAMENTO = 999999.99;
export const MAX_QUANTIDADE = 99;
export const LIMITE_NOTAS = 4000;

export const LIMITES_TEXTO: Record<string, number> = {
  modelo: 100,
  garantia: 30,
  link: 500,
  rgb: 30,
  cor: 30,
  status: 30,
  observacoes: 200,
};

export const CATEGORIAS = [
  "Processador",
  "Placa-mãe",
  "Placa de Vídeo",
  "Memória RAM",
  "SSD",
  "Fonte",
  "Gabinete",
  "Cooler",
  "Water Cooler",
  "Ventoinha",
  "Monitor",
  "Teclado",
  "Mouse",
  "Mousepad",
  "Headset",
  "Microfone",
  "Webcam",
  "Caixa de Som",
  "Mesa",
  "Cadeira",
  "Braço Articulado",
  "Cabo",
  "Extra 1",
  "Extra 2",
];

export const MARCAS = [
  "AMD",
  "Intel",
  "NVIDIA",
  "ASUS",
  "MSI",
  "Gigabyte",
  "ASRock",
  "Corsair",
  "Kingston",
  "XPG",
  "EVGA",
  "Redragon",
  "Logitech",
  "Razer",
  "HyperX",
  "BenQ",
  "AOC",
  "Dell",
  "LG",
  "Fifine",
  "Mancer",
  "Zotac",
  "Palit",
  "Galax",
  "Duex",
  "HP",
  "JBL",
  "Attack Shark",
  "Ajazz",
  "T-Dagger",
  "PNY",
  "Team Group",
  "Lenovo",
  "Intelbras",
];

export const CORES = [
  "Preto",
  "Branco",
  "Prata",
  "Cinza",
  "Vermelho",
  "Azul",
  "Verde",
  "Amarelo",
  "Laranja",
  "Roxo",
  "Rosa",
  "Dourado",
  "Cobre",
  "Transparente",
  "RGB",
  "ARGB",
  "Preto/Branco",
  "Branco/Preto",
];

export const COMPATIBILIDADES = [
  "AM4",
  "AM5",
  "LGA1700",
  "LGA1851",
  "DDR4",
  "DDR5",
  "PCIe 3.0",
  "PCIe 4.0",
  "PCIe 5.0",
  "SATA III",
  "M.2",
  "NVMe",
  "ATX",
  "Micro-ATX",
  "Mini-ITX",
  "E-ATX",
  "SFX",
  "120mm",
  "140mm",
  "HDMI",
  "HDMI 2.1",
  "DisplayPort",
  "DisplayPort 1.4",
  "USB",
  "USB 2.0",
  "USB 3.0",
  "USB-C",
  "Bluetooth",
  "Wireless",
  "P2",
  "XLR",
  "PCIe",
  "VESA 75x75",
  "VESA 100x100",
  "Bivolt",
  "110V",
  "220V",
];

export const LOJAS = [
  "KaBuM!",
  "Pichau",
  "TerabyteShop",
  "Amazon",
  "Mercado Livre",
  "Shopee",
  "Magazine Luiza",
  "Casas Bahia",
  "Fast Shop",
  "Kalunga",
  "ChipArt",
  "GK Info Store",
  "Patoloco",
  "WAZ",
  "Oficina dos Bits",
  "AliExpress Brasil",
];

export const RGB_OPCOES = ["Não", "RGB", "ARGB"];
export const PRIORIDADES = ["Alta", "Média", "Baixa", "Essencial", "Futuro Upgrade"];
export const STATUS_OPCOES = [
  "Comprando",
  "Pesquisando",
  "Encontrado",
  "Em promoção",
  "Aguardando Dinheiro",
  "Carrinho",
  "Enviado",
  "Entregue",
  "Comprado",
  "Instalado",
  "Testado",
  "Troca/Upgrade futuro",
  "Cancelado",
  "Planejando",
  "Pronto",
];
export const COMPATIVEL_OPCOES = ["Sim", "Não", "Analisar com IA"];

export const EXEMPLOS_INICIAIS: Omit<
  ComponenteLinha,
  "id" | "selecionado" | "garantia" | "observacoes" | "compativel"
>[] = [
  {
    categoria: "Processador",
    marca: "AMD",
    modelo: "Ryzen 7 5700X",
    compatibilidade: "AM4",
    loja: "KaBuM!",
    link: "https://www.kabum.com.br",
    rgb: "Não",
    cor: "Preto",
    quantidade: 1,
    valor: 1899.0,
    prioridade: "Alta",
    status: "Pesquisando",
    dataCompra: "2026-01-15",
  },
  {
    categoria: "Placa de Vídeo",
    marca: "NVIDIA",
    modelo: "RTX 4060 Ti",
    compatibilidade: "PCIe 4.0",
    loja: "Pichau",
    link: "https://www.pichau.com.br",
    rgb: "RGB",
    cor: "Preto",
    quantidade: 1,
    valor: 3499.0,
    prioridade: "Alta",
    status: "Comprando",
    dataCompra: "2026-01-20",
  },
  {
    categoria: "Memória RAM",
    marca: "Corsair",
    modelo: "Vengeance LPX 32GB (2x16)",
    compatibilidade: "DDR4",
    loja: "Amazon",
    link: "https://www.amazon.com.br",
    rgb: "Não",
    cor: "Preto",
    quantidade: 1,
    valor: 899.0,
    prioridade: "Média",
    status: "Encontrado",
    dataCompra: "2026-01-10",
  },
  {
    categoria: "SSD",
    marca: "Kingston",
    modelo: "NV2 1TB M.2",
    compatibilidade: "NVMe",
    loja: "TerabyteShop",
    link: "https://www.terabyteshop.com.br",
    rgb: "Não",
    cor: "Preto",
    quantidade: 1,
    valor: 459.0,
    prioridade: "Média",
    status: "Carrinho",
    dataCompra: "2026-01-18",
  },
  {
    categoria: "Fonte",
    marca: "Corsair",
    modelo: "RM750e 750W",
    compatibilidade: "ATX",
    loja: "KaBuM!",
    link: "https://www.kabum.com.br",
    rgb: "Não",
    cor: "Preto",
    quantidade: 1,
    valor: 759.0,
    prioridade: "Alta",
    status: "Pesquisando",
    dataCompra: "2026-01-22",
  },
  {
    categoria: "Gabinete",
    marca: "Redragon",
    modelo: "Wideload Pro",
    compatibilidade: "ATX",
    loja: "Pichau",
    link: "https://www.pichau.com.br",
    rgb: "ARGB",
    cor: "Preto",
    quantidade: 1,
    valor: 439.0,
    prioridade: "Baixa",
    status: "Planejando",
    dataCompra: "",
  },
];

export function centavos(n: number | string | undefined): number {
  return Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100;
}

export function fmt2(valor: number): string {
  const n = Number.isFinite(Number(valor)) ? Number(valor) : 0;
  const c = Math.round(Math.abs(n) * 100 + 1e-9);
  const inteiro = Math.floor(c / 100);
  const dec = String(c % 100).padStart(2, "0");
  return `${n < 0 && c > 0 ? "-" : ""}${String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${dec}`;
}

export function formatarMoedaBRL(valor: number): string {
  if (!Number.isFinite(valor) || valor === 0) return "R$ 0,00";
  const c = Math.round(Math.abs(valor) * 100 + 1e-9);
  const inteiro = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const dec = String(c % 100).padStart(2, "0");
  return `${valor < 0 && c > 0 ? "- " : ""}R$ ${inteiro},${dec}`;
}

export function parseMoedaBRL(valor: string): number {
  if (!valor) return 0;
  const limpo = valor
    .replace(/[R$\s]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  return parseFloat(limpo) || 0;
}

export function mascararMoeda(
  bruto: string,
  maximo: number,
): { formatado: string; numero: number; excedeu: boolean } {
  const limpo = bruto.replace(/[^\d,]/g, "");
  const posVirgula = limpo.indexOf(",");
  let inteiro = posVirgula === -1 ? limpo : limpo.slice(0, posVirgula);
  const decimal =
    posVirgula === -1
      ? null
      : limpo
          .slice(posVirgula + 1)
          .replace(/,/g, "")
          .slice(0, 2);
  inteiro = inteiro.replace(/^0+(?=\d)/, "");
  if (inteiro === "" && decimal === null) return { formatado: "", numero: 0, excedeu: false };
  if (inteiro === "") inteiro = "0";
  const numero = centavos(parseFloat(`${inteiro}.${decimal || "0"}`) || 0);
  if (numero > maximo) return { formatado: "", numero, excedeu: true };
  const inteiroFmt = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return {
    formatado: `R$ ${inteiroFmt}${decimal === null ? "" : `,${decimal}`}`,
    numero,
    excedeu: false,
  };
}

export function criarLinha(id: number): ComponenteLinha {
  return {
    id,
    selecionado: false,
    categoria: "",
    marca: "",
    modelo: "",
    compatibilidade: "",
    garantia: "",
    loja: "",
    link: "",
    rgb: "",
    cor: "",
    quantidade: 1,
    valor: 0,
    prioridade: "",
    status: "",
    dataCompra: "",
    observacoes: "",
    compativel: "",
  };
}

export function calcularTotalLinhas(linhas: ComponenteLinha[]): number {
  return centavos(
    linhas.reduce(
      (sum, l) => sum + centavos((Number(l.valor) || 0) * (Math.floor(Number(l.quantidade)) || 1)),
      0,
    ),
  );
}

export function calcularResumo(linhas: ComponenteLinha[], orcamentoMaximo: number) {
  const selecionadas = linhas.filter((l) => l.selecionado);
  const total = calcularTotalLinhas(selecionadas);
  const orcamento = centavos(orcamentoMaximo);
  const sobrou = centavos(orcamento - total);
  const passou = centavos(total - orcamento);
  return { total, orcamento, sobrou, passou, selecionadasCount: selecionadas.length };
}

export function getCamposInvalidos(linha: ComponenteLinha): Record<string, boolean> {
  const inv: Record<string, boolean> = {};
  if (!linha.categoria || linha.categoria.trim().length < 2) inv["categoria"] = true;
  if (!linha.marca || linha.marca.trim().length < 2) inv["marca"] = true;
  if (!linha.modelo || linha.modelo.trim().length < 2) inv["modelo"] = true;
  if (!linha.compatibilidade || linha.compatibilidade.trim().length < 2)
    inv["compatibilidade"] = true;
  if (!linha.loja || linha.loja.trim().length < 2) inv["loja"] = true;
  if (!linha.quantidade || linha.quantidade < 1) inv["quantidade"] = true;
  return inv;
}

export function sanitizarLinhas(raw: ComponenteLinha[]): ComponenteLinha[] {
  return raw.map((l, idx) => {
    const next: ComponenteLinha = { ...criarLinha(l.id ?? idx + 1), ...l };
    if ((Number(next.valor) || 0) > MAX_PRECO) next.valor = MAX_PRECO;
    if ((Number(next.quantidade) || 1) > MAX_QUANTIDADE) next.quantidade = MAX_QUANTIDADE;
    if ((Number(next.quantidade) || 1) < 1) next.quantidade = 1;
    for (const [campo, limite] of Object.entries(LIMITES_TEXTO)) {
      const val = next[campo as keyof ComponenteLinha];
      if (typeof val === "string" && val.length > limite) {
        (next as unknown as Record<string, unknown>)[campo] = val.slice(0, limite);
      }
    }
    return next;
  });
}

export function loadLinhasInicial(): ComponenteLinha[] {
  const salvo = lerJSON<unknown>(STORAGE_KEYS.linhas, undefined);
  if (salvo !== undefined) {
    return sanitizarLinhas(Array.isArray(salvo) ? (salvo as ComponenteLinha[]) : []);
  }
  const iniciais = EXEMPLOS_INICIAIS.map((ex, i) => ({
    ...criarLinha(i + 1),
    ...ex,
  }));
  salvarJSON(STORAGE_KEYS.linhas, iniciais);
  return iniciais;
}

export function saveLinhas(linhas: ComponenteLinha[]): void {
  salvarJSON(STORAGE_KEYS.linhas, linhas);
}

export function loadOrcamentoAtual(): OrcamentoSalvo | null {
  const parsed = lerJSON<OrcamentoSalvo | null>(STORAGE_KEYS.atual, null);
  if (!parsed || typeof parsed !== "object") return null;
  return {
    ...parsed,
    linhas: sanitizarLinhas(Array.isArray(parsed.linhas) ? parsed.linhas : []),
  };
}

export function saveOrcamentoAtual(dados: OrcamentoSalvo): void {
  salvarJSON(STORAGE_KEYS.atual, dados);
  if (dados.id !== undefined) {
    const historico = loadHistorico();
    const idx = historico.findIndex((h) => h.id === dados.id);
    if (idx !== -1) {
      historico[idx] = { ...historico[idx], ...dados };
      saveHistorico(historico);
    }
  }
}

export function loadHistorico(): OrcamentoSalvo[] {
  const parsed = lerJSON<unknown>(STORAGE_KEYS.historico, []);
  if (!Array.isArray(parsed)) return [];
  return (parsed as OrcamentoSalvo[])
    .filter((item) => item && typeof item === "object")
    .map((item, idx) => ({
      ...item,
      id: item.id ?? idx + 1,
      selecionado: item.selecionado ?? false,
      linhas: sanitizarLinhas(Array.isArray(item.linhas) ? item.linhas : []),
    }))
    .sort(
      (a, b) =>
        new Date(b.data || b.timestamp || 0).getTime() -
        new Date(a.data || a.timestamp || 0).getTime(),
    );
}

export function saveHistorico(historico: OrcamentoSalvo[]): void {
  salvarJSON(STORAGE_KEYS.historico, historico);
}

/** Data "AAAA-MM-DD" em dd/mm/aaaa, sem o erro de fuso horário de new Date("AAAA-MM-DD"). */
export function formatarDataISO(iso: string | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** Valida links: só http/https. Domínio sem protocolo ganha https://. */
export function urlValida(link: string | undefined): string | null {
  const t = (link || "").trim();
  if (!t) return null;
  const comProtocolo = /^[a-z][a-z0-9+.-]*:/i.test(t)
    ? t
    : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(t)
      ? `https://${t}`
      : "";
  if (!comProtocolo) return null;
  try {
    const u = new URL(comProtocolo);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

/** Coloca um orçamento salvo de volta no Início (as peças voltam desmarcadas). */
export function recuperarNoInicio(item: OrcamentoSalvo): void {
  const linhasLimpas = item.linhas.map((l) => ({ ...l, selecionado: false }));
  saveOrcamentoAtual({
    linhas: linhasLimpas,
    orcamentoMaximo: item.orcamentoMaximo || 0,
    total: item.total || calcularTotalLinhas(linhasLimpas),
    data: new Date().toISOString(),
  });
  saveLinhas(linhasLimpas);
  salvarConfig({ ...lerConfig(), orcamentoMaximo: item.orcamentoMaximo || 0 });
}
