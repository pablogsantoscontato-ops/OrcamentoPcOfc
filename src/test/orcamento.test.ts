import { describe, expect, it } from "vitest";
import {
  MAX_ORCAMENTO,
  MAX_PRECO,
  EXEMPLOS_INICIAIS,
  calcularResumo,
  centavos,
  criarLinha,
  fmt2,
  formatarMoedaBRL,
  getCamposInvalidos,
  mascararMoeda,
  parseMoedaBRL,
} from "@/lib/orcamento";

describe("Regras de orçamento e moeda BRL", () => {
  it("arredonda em centavos evitando erro de ponto flutuante", () => {
    expect(centavos(0.1 + 0.2)).toBe(0.3);
    expect(fmt2(1899.5)).toBe("1.899,50");
    expect(formatarMoedaBRL(3499)).toBe("R$ 3.499,00");
    expect(parseMoedaBRL("R$ 3.499,90")).toBe(3499.9);
  });

  it("bloqueia valores acima dos limites de peça e orçamento", () => {
    expect(mascararMoeda("99999,99", MAX_PRECO).excedeu).toBe(false);
    expect(mascararMoeda("100000,00", MAX_PRECO).excedeu).toBe(true);
    expect(mascararMoeda("999999,99", MAX_ORCAMENTO).excedeu).toBe(false);
    expect(mascararMoeda("1000000,00", MAX_ORCAMENTO).excedeu).toBe(true);
  });

  it("calcula total, sobrou e passou apenas dos selecionados", () => {
    const l1 = { ...criarLinha(1), valor: 1000, quantidade: 2, selecionado: true };
    const l2 = { ...criarLinha(2), valor: 500, quantidade: 1, selecionado: false };
    const comSelecao = calcularResumo([l1, l2], 3000);
    expect(comSelecao.total).toBe(2000);
    expect(comSelecao.sobrou).toBe(1000);
    expect(comSelecao.passou).toBe(-1000);
  });

  it("zera o total quando as peças de exemplo de R$ 7.954,00 estão desmarcadas", () => {
    const linhas = EXEMPLOS_INICIAIS.map((ex, i) => ({ ...criarLinha(i + 1), ...ex }));
    expect(
      calcularResumo(
        linhas.map((l) => ({ ...l, selecionado: true })),
        10000,
      ).total,
    ).toBe(7954);
    expect(calcularResumo(linhas, 10000)).toEqual({
      total: 0,
      orcamento: 10000,
      sobrou: 10000,
      passou: -10000,
      selecionadasCount: 0,
    });
    expect(calcularResumo([], 0).total).toBe(0);
  });

  it("recalcula após mudar seleção, preço e quantidade e volta a zero ao desmarcar", () => {
    const l1 = { ...criarLinha(1), valor: 1000, quantidade: 2, selecionado: true };
    const l2 = { ...criarLinha(2), valor: 500, quantidade: 1, selecionado: false };
    expect(calcularResumo([l1, l2], 3000).total).toBe(2000);
    const alterada = { ...l1, valor: 1200, quantidade: 3 };
    expect(calcularResumo([alterada, l2], 3000)).toEqual({
      total: 3600,
      orcamento: 3000,
      sobrou: -600,
      passou: 600,
      selecionadasCount: 1,
    });
    expect(calcularResumo([alterada, { ...l2, selecionado: true }], 3000).total).toBe(4100);
    expect(calcularResumo([{ ...alterada, selecionado: false }, l2], 3000).total).toBe(0);
  });

  it("valida os 6 campos obrigatórios da linha", () => {
    const vazia = criarLinha(1);
    const inv = getCamposInvalidos({ ...vazia, quantidade: 0 });
    expect(Object.keys(inv).sort()).toEqual([
      "categoria",
      "compatibilidade",
      "loja",
      "marca",
      "modelo",
      "quantidade",
    ]);

    const valida = {
      ...vazia,
      categoria: "Processador",
      marca: "AMD",
      modelo: "Ryzen 7 5700X",
      compatibilidade: "AM4",
      loja: "KaBuM!",
      quantidade: 1,
    };
    expect(getCamposInvalidos(valida)).toEqual({});
  });
});
