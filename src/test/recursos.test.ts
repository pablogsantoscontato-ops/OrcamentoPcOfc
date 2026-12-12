import { beforeEach, describe, expect, it } from "vitest";
import { criarLinha, type ComponenteLinha } from "@/lib/orcamento";
import { analisarCompat, socketPorModeloCPU } from "@/lib/compat";
import { blocosOrcamento, blocosNota, paraTexto, pdfLimpar, type Relatorio } from "@/lib/relatorio";
import { buscarAjuda, partesDestacadas } from "@/lib/busca";
import { responderAtlas, detectarIntencoes } from "@/lib/local-support";
import { STORAGE_KEYS, limparMemoria, salvar } from "@/lib/storage";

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
    expect(txt).toContain(
      "PC Orçamento v1.0 — Gerado em pablogsantoscontato-ops.github.io/OrcamentoPcOfc",
    );
    expect(txt).toContain("Passou R$ 799,80");
    expect(txt).toContain("PEDIDO PARA REVISÃO POR IA");
    expect(txt).toContain("Energia:");
    expect(txt).toContain("12VHPWR");
    expect(
      txt
        .trim()
        .endsWith(
          "Desenvolvido por Pablo Gonçalves Santos · PC Orçamento " + new Date().getFullYear(),
        ),
    ).toBe(true);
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

describe("Atlas", () => {
  beforeEach(() => {
    limparMemoria();
    salvar(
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

describe("Compatibilidade por palavras-chave", () => {
  it("estimativa de energia avisa que é aproximada, com data de revisão", async () => {
    const { CONSUMO_REVISAO } = await import("@/lib/compat");
    const pecas = [
      linha(1, { categoria: "Processador", modelo: "Ryzen 5 5600" }),
      linha(2, { categoria: "Placa de Vídeo", modelo: "RTX 4060" }),
      linha(3, { categoria: "Fonte", modelo: "650W" }),
    ];
    const msg = analisarCompat(pecas).find((a) => a.titulo === "Fonte")?.mensagem ?? "";
    expect(msg).toContain("aproximado");
    expect(msg).toContain(CONSUMO_REVISAO.curto);
    const txt = paraTexto({
      titulo: "T",
      ia: false,
      arquivo: "t",
      data: new Date(),
      blocos: blocosOrcamento(pecas, 5000),
    });
    expect(txt).toContain(`revisada em ${CONSUMO_REVISAO.rotulo}`);
    expect(txt).toContain("exige atualização");
  });
  it("reconhece peças atuais do mercado", () => {
    const n = (t: string) => t.toLowerCase().replace(/-/g, " ");
    expect(socketPorModeloCPU(n("Ryzen 7 9800X3D"))).toBe("AM5");
    expect(socketPorModeloCPU(n("Ryzen 5 8600G"))).toBe("AM5");
    expect(socketPorModeloCPU(n("Core Ultra 7 265K"))).toBe("LGA1851");
    expect(socketPorModeloCPU(n("Core i5-14400F"))).toBe("LGA1700");
    expect(socketPorModeloCPU(n("Core 5 120F"))).toBe("LGA1700");
    // Ryzen 9000 em placa AM4 (B550) é incompatível; em B850 está ok
    const ruim = analisarCompat([
      linha(1, { categoria: "Processador", modelo: "Ryzen 7 9800X3D" }),
      linha(2, { categoria: "Placa-mãe", modelo: "MSI B550 Tomahawk" }),
    ]);
    expect(ruim.find((a) => a.titulo === "Socket")?.nivel).toBe("atencao");
    const bom = analisarCompat([
      linha(1, { categoria: "Processador", modelo: "Ryzen 7 9800X3D" }),
      linha(2, { categoria: "Placa-mãe", modelo: "ASUS TUF B850-Plus" }),
      linha(3, { categoria: "Memória RAM", modelo: "Kingston Fury 32GB 6000MHz" }),
    ]);
    expect(bom.find((a) => a.titulo === "Socket")?.nivel).toBe("ok");
    expect(bom.some((a) => a.titulo === "Memória" && a.nivel === "atencao")).toBe(false);
    // RTX 5090 numa fonte de 650W passa do limite
    const fonte = analisarCompat([
      linha(1, { categoria: "Processador", modelo: "Core Ultra 9 285K" }),
      linha(2, { categoria: "Placa de Vídeo", modelo: "RTX 5090" }),
      linha(3, { categoria: "Fonte", modelo: "650W 80 Plus Gold" }),
    ]);
    expect(fonte.find((a) => a.titulo === "Fonte")?.nivel).toBe("atencao");
  });
  it("reconhece chipset da placa-mãe e memória pela frequência", () => {
    const av = analisarCompat([
      linha(1, { categoria: "Processador", modelo: "Ryzen 7 7700X" }),
      linha(2, { categoria: "Placa-mãe", modelo: "ASUS TUF B550M-Plus" }),
      linha(3, { categoria: "Memória RAM", modelo: "Fury Beast 16GB 3200MHz" }),
    ]);
    expect(av.find((a) => a.titulo === "Socket")?.mensagem).toContain("AM4");
    expect(av.find((a) => a.titulo === "Socket")?.nivel).toBe("atencao");
    expect(av.some((a) => a.titulo === "Memória" && a.mensagem.includes("DDR4"))).toBe(true);
  });
  it("plataforma só DDR5 deduz a memória da placa", () => {
    const av = analisarCompat([
      linha(1, { categoria: "Placa-mãe", modelo: "B650M Aorus" }),
      linha(2, { categoria: "Memória RAM", modelo: "Vengeance DDR4 16GB" }),
    ]);
    expect(av.find((a) => a.titulo === "Memória")?.nivel).toBe("atencao");
  });
  it("filtra avisos por nível, tipo e palavra-chave", async () => {
    const { filtrarAvisos } = await import("@/components/Compat");
    const av = analisarCompat([
      linha(1, { categoria: "Processador", modelo: "Ryzen 7 7700X" }),
      linha(2, { categoria: "Placa-mãe", modelo: "B550M" }),
      linha(3, { categoria: "Fonte", modelo: "Corsair 750W" }),
    ]);
    expect(filtrarAvisos(av, "atencao", "Todos", "").every((a) => a.nivel === "atencao")).toBe(
      true,
    );
    expect(filtrarAvisos(av, "todos", "Fonte", "").every((a) => a.titulo === "Fonte")).toBe(true);
    expect(filtrarAvisos(av, "todos", "Todos", "am5").length).toBeGreaterThan(0);
    expect(filtrarAvisos(av, "todos", "Todos", "xyzxyz")).toEqual([]);
  });
});

describe("Atlas conversando", () => {
  beforeEach(() => limparMemoria());
  it("explica como usar o site por palavras-chave", () => {
    for (const q of ["como usa o site?", "como uso isso", "me ensina", "tutorial"]) {
      expect(responderAtlas(q).texto).toContain("Adicionar Linha");
    }
  });
  it("lembra o nome e cumprimenta", () => {
    expect(responderAtlas("oi, meu nome é ana").texto).toContain("Ana");
    expect(responderAtlas("oi").texto).toContain("Ana");
    expect(responderAtlas("qual é meu nome?").texto).toContain("Ana");
  });
  it("sugere divisão de orçamento e não confunde modelo com valor", () => {
    expect(responderAtlas("quero montar um pc gamer com 5 mil").texto).toContain("R$ 5.000,00");
    expect(responderAtlas("meu pc com rtx 4060 serve?").texto).not.toContain("Sugestão de divisão");
  });
  it("aponta peças essenciais faltando", () => {
    salvar(
      STORAGE_KEYS.linhas,
      JSON.stringify([linha(1, { categoria: "Processador", modelo: "Core i5-12400F" })]),
    );
    const t = responderAtlas("falta alguma peça?").texto;
    expect(t).toContain("Placa-mãe");
    expect(t).toContain("precisa de placa de vídeo");
  });
  it("dá os créditos completos", () => {
    expect(responderAtlas("quem criou o site?").texto).toContain("Pablo Gonçalves Santos");
  });
});

describe("Créditos no PDF/TXT", () => {
  it("TXT termina com o nome do autor", () => {
    const m: Relatorio = {
      titulo: "Minhas notas",
      arquivo: "n",
      ia: false,
      data: new Date(),
      blocos: blocosNota("teste"),
    };
    expect(paraTexto(m)).toContain("Desenvolvido por Pablo Gonçalves Santos");
  });
});

describe("Atlas e prompt para IA", () => {
  it("o aviso de IA no PDF é curto e aponta para o FAQ", () => {
    const blocos = blocosOrcamento(
      [
        linha(1, {
          categoria: "Processador",
          modelo: "Ryzen 5 5600",
          compativel: "Analisar com IA",
        }),
      ],
      3000,
    );
    const txt = paraTexto({ titulo: "T", arquivo: "t", ia: true, data: new Date(), blocos });
    expect(txt).toContain("Mais detalhes: página FAQ");
    expect(txt).not.toContain("O site e o Atlas não analisam");
  });
  it("o pedido manda a IA alertar gargalos mesmo com tudo compatível", () => {
    const r = responderAtlas("me dá um prompt pra IA");
    expect(r.copiar).toContain("Tudo compatível, mas com gargalo");
    expect(r.copiar).toContain("travando");
  });
  beforeEach(() => limparMemoria());
  it("entende pedidos de prompt e monta com as peças", () => {
    salvar(
      STORAGE_KEYS.linhas,
      JSON.stringify([
        linha(1, {
          categoria: "Processador",
          modelo: "Ryzen 5 5600",
          valor: 700,
          selecionado: true,
        }),
      ]),
    );
    for (const q of [
      "como eu peço para a IA?",
      "me dá um prompt",
      "o que escrevo no chatgpt",
      "como uso o gemini pra analisar",
    ]) {
      const r = responderAtlas(q);
      expect(r.copiar).toContain("Ryzen 5 5600");
      expect(r.texto).toContain("Pedido pronto");
    }
  });
  it("não confunde com outras perguntas", () => {
    expect(responderAtlas("você é uma ia?").copiar).toBeUndefined();
    expect(responderAtlas("quanto custa tudo?").copiar).toBeUndefined();
  });
  it("sem peças, deixa um espaço para colar a lista", () => {
    expect(responderAtlas("qual prompt usar?").copiar).toContain("[cole aqui a lista das peças");
  });
});
