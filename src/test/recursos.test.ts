import { beforeEach, describe, expect, it } from "vitest";
import { criarLinha, type ComponenteLinha } from "@/lib/orcamento";
import { analisarCompat, socketPorModeloCPU } from "@/lib/compat";
import { blocosOrcamento, blocosNota, paraTexto, pdfLimpar, type Relatorio } from "@/lib/relatorio";
import { buscarAjuda, partesDestacadas } from "@/lib/busca";
import { gerarCSV, mesclar, validarBackup, montarBackup, type DadosBackup } from "@/lib/backup";
import { responderAtlas, detectarIntencoes } from "@/lib/local-support";
import { STORAGE_KEYS } from "@/lib/storage";

const linha = (id: number, campos: Partial<ComponenteLinha>): ComponenteLinha => ({
  ...criarLinha(id),
  ...campos,
});

describe("Verificação de compatibilidade", () => {
  it("avisa socket diferente entre processador e placa-mãe", () => {
    const av = analisarCompat([
      linha(1, { categoria: "Processador", modelo: "Ryzen 7 7700X" }),
      linha(2, { categoria: "Placa-mãe", modelo: "B550", compatibilidade: "AM-4 DDR 4" }),
    ]);
    expect(av.find((a) => a.titulo === "Socket")?.nivel).toBe("atencao");
  });

  it("deduz o socket pelo modelo e pede a placa-mãe", () => {
    expect(socketPorModeloCPU("core i5 12400f")).toBe("LGA1700");
    expect(socketPorModeloCPU("ryzen 7 5700x")).toBe("AM4");
    const av = analisarCompat([linha(1, { categoria: "Processador", modelo: "Core i5-12400F" })]);
    expect(av[0]?.nivel).toBe("conferir");
    expect(av[0]?.mensagem).toContain("LGA1700");
  });

  it("estima a fonte e respeita a marcação manual Sim", () => {
    const pecas = [
      linha(1, { categoria: "Processador", modelo: "Ryzen 9 7950X" }),
      linha(2, { categoria: "Placa de Vídeo", modelo: "RTX 4090" }),
      linha(3, { categoria: "Fonte", modelo: "650W" }),
    ];
    expect(analisarCompat(pecas).find((a) => a.titulo === "Fonte")?.nivel).toBe("atencao");
    pecas[2] = { ...pecas[2]!, compativel: "Sim" };
    expect(analisarCompat(pecas).find((a) => a.titulo === "Fonte")?.nivel).toBe("ok");
  });

  it("nunca quebra com dados estranhos", () => {
    expect(analisarCompat(null)).toEqual([]);
    expect(analisarCompat([null, 3, "x", {}] as unknown)).toEqual([]);
  });
});

describe("Relatório (PDF/TXT)", () => {
  const pecas = [
    linha(1, {
      categoria: "Processador",
      modelo: "Ryzen 5 5600",
      valor: 899.9,
      quantidade: 2,
      link: "www.kabum.com.br/produto/1",
      prioridade: "Alta",
    }),
  ];

  it("mostra Não definido sem teto e soma valor × quantidade", () => {
    const blocos = blocosOrcamento(pecas, 0);
    const resumo = blocos[0];
    expect(resumo?.t).toBe("resumo");
    if (resumo?.t === "resumo") {
      expect(resumo.cards[0]?.valor).toBe("Não definido");
      expect(resumo.cards[1]?.valor).toBe("R$ 1.799,80");
      expect(resumo.cards[2]?.valor).toBe("—");
    }
    const peca = blocos.find((b) => b.t === "peca");
    if (peca?.t === "peca") {
      expect(peca.campos.find((c) => c.r === "Link")?.link).toBe(
        "https://www.kabum.com.br/produto/1",
      );
      expect(peca.campos.find((c) => c.r === "Garantia")?.v).toBe("—");
    }
  });

  it("gera TXT com rodapé local e parágrafo para IA", () => {
    const m: Relatorio = {
      titulo: "Orçamento para PC",
      arquivo: "x",
      ia: true,
      data: new Date(),
      blocos: blocosOrcamento(pecas, 1000),
    };
    const txt = paraTexto(m);
    expect(txt).toContain("PC Orçamento v1.0 — Todos os dados são locais");
    expect(txt).toContain("Passou R$ 799,80");
    expect(txt).toContain("Para uma segunda opinião");
  });

  it("nota vazia vira aviso e nota cheia mantém o texto", () => {
    expect(blocosNota("")[0]?.t).toBe("vazio");
    const b = blocosNota("ação ç ã", "2026-01-02T10:00:00Z")[0];
    expect(b?.t === "nota" && b.texto).toBe("ação ç ã");
  });

  it("remove emojis mas mantém acentos no PDF", () => {
    expect(pdfLimpar("Olá 🚀 peça ✅", true)).toBe("Olá peça");
    expect(pdfLimpar("Coração → ok", false)).toBe("Coração  ok");
  });
});

describe("Busca de perguntas", () => {
  it("entende sinônimos, erros de digitação e acentos", () => {
    expect(buscarAjuda("ram").some((r) => r.item.q.includes("DDR4 ou DDR5"))).toBe(true);
    expect(buscarAjuda("memoira").length).toBeGreaterThan(0);
    expect(buscarAjuda("placa de vídeo").some((r) => r.item.q.includes("placa de vídeo"))).toBe(
      true,
    );
    expect(buscarAjuda("xyzabc")).toEqual([]);
  });
  it("filtra por assunto", () => {
    expect(buscarAjuda("pdf", "Exportação").every((r) => r.item.topic === "Exportação")).toBe(true);
  });
  it("destaca sem depender de acento", () => {
    const partes = partesDestacadas("Memória e fonte", ["memoria"]);
    expect(partes[0]).toEqual({ t: "Memória", marcado: true });
  });
});

describe("Backup", () => {
  beforeEach(() => localStorage.clear());

  it("CSV usa ponto e vírgula, vírgula decimal e protege fórmulas", () => {
    const csv = gerarCSV([linha(1, { modelo: "=HACK()", valor: 1234.5, quantidade: 2 })]);
    expect(csv.split("\r\n")[0]).toContain("Categoria;Marca;Modelo");
    expect(csv).toContain("'=HACK()");
    expect(csv).toContain("1234,50;2469,00");
  });

  it("valida o formato e limpa campos desconhecidos", () => {
    expect(() => validarBackup("{")).toThrow("JSON válido");
    expect(() => validarBackup(JSON.stringify({ formato: "outro" }))).toThrow();
    const v = validarBackup(
      JSON.stringify({
        formato: "pc-orcamento-backup",
        versao: 1,
        dados: {
          linhas: [{ modelo: "<img src=x onerror=alert(1)>", valor: "999999", hack: true }],
          notas: "a".repeat(4000),
        },
      }),
    );
    expect(v.dados.linhas[0]?.modelo).toBe("<img src=x onerror=alert(1)>"); // fica como texto
    expect(v.dados.linhas[0]?.valor).toBe(99999.99);
    expect((v.dados.linhas[0] as unknown as Record<string, unknown>)["hack"]).toBeUndefined();
    expect(v.dados.notas.length).toBe(3000);
    expect(v.avisos.length).toBe(1);
  });

  it("exporta e reimporta o mesmo conteúdo", () => {
    localStorage.setItem(
      STORAGE_KEYS.linhas,
      JSON.stringify([linha(1, { modelo: "RTX 4060", valor: 2000 })]),
    );
    localStorage.setItem(STORAGE_KEYS.notas, "minha nota");
    const v = validarBackup(JSON.stringify(montarBackup()));
    expect(v.dados.linhas[0]?.modelo).toBe("RTX 4060");
    expect(v.dados.notas).toBe("minha nota");
  });

  it("mesclar não duplica peças", () => {
    const base: DadosBackup = {
      linhas: [linha(1, { modelo: "A", valor: 10 })],
      atual: null,
      historico: [],
      notas: "x",
      notasData: "",
      config: { tema: "", orcamentoMaximo: 0, ocultarAvisos: false },
      atlas: [],
    };
    const novo: DadosBackup = {
      ...base,
      linhas: [linha(1, { modelo: "A", valor: 10 }), linha(2, { modelo: "B" })],
      notas: "y",
    };
    const r = mesclar(base, novo);
    expect(r.addPecas).toBe(1);
    expect(r.dados.linhas.map((l) => l.modelo)).toEqual(["A", "B"]);
    expect(r.dados.notas).toContain("--- Nota importada ---");
  });
});

describe("Atlas", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      STORAGE_KEYS.linhas,
      JSON.stringify([
        linha(1, {
          categoria: "Processador",
          modelo: "Ryzen 7 5700X",
          valor: 1000,
          selecionado: true,
        }),
        linha(2, {
          categoria: "Placa de Vídeo",
          modelo: "RTX 4060",
          valor: 2000,
          selecionado: false,
        }),
      ]),
    );
  });

  it("usa os dados do orçamento", () => {
    expect(responderAtlas("quanto custa tudo?").texto).toContain("R$ 1.000,00");
    expect(responderAtlas("qual a peça mais cara").texto).toContain("Ryzen 7 5700X");
  });

  it("responde mais de uma intenção e tolera erros", () => {
    const r = responderAtlas("qnto custa e qual a garantai?");
    expect(detectarIntencoes("qnto custa e qual a garantai?")).toContain("garantia");
    expect(r.texto).toContain("R$ 1.000,00");
    expect(r.texto).toContain("sem garantia");
  });

  it("verifica compatibilidade e socket perguntado", () => {
    expect(responderAtlas("serve em placa AM5?").texto).toContain("não encaixa");
    expect(responderAtlas("está tudo compatível?").texto).toContain("Confirme sempre");
  });

  it("pede esclarecimento ou admite que não entendeu", () => {
    expect(responderAtlas("placa").opcoes?.length).toBeGreaterThan(1);
    const r = responderAtlas("asdfgh qwerty");
    expect(r.texto).toContain("Ainda não tenho uma resposta");
    expect(r.opcoes?.length).toBe(4);
  });
});
