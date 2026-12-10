import { describe, expect, it } from "vitest";
import { CHAT_KEY, clearChat, readChat, saveChat } from "@/lib/chat-storage";
import { filterHelp, HELP_QUESTIONS, HELP_TOPICS, supportSuggestions } from "@/lib/support-content";
import { findSupportArticle, localSupportReply, resolveSupportQuery } from "@/lib/local-support";
import { needsExternalReview } from "@/lib/relatorio";
describe("Ajuda e conversa local", () => {
  it("sinaliza revisão externa somente para componentes marcados Analisar com IA", () => {
    expect(needsExternalReview([{ compativel: "Analisar com IA" }])).toBe(true);
    expect(needsExternalReview([{ compativel: "Sim" }, { compativel: "Não" }])).toBe(false);
    expect(needsExternalReview([])).toBe(false);
  });
  it("usa o artigo de revisão externa mesmo quando a pergunta também menciona PDF", () => {
    expect(findSupportArticle("Como usar analisar com IA no PDF?", "Tudo")).toBe(HELP_QUESTIONS[5]);
  });
  it("troca de assunto sem deixar a pergunta anterior dominar a resposta", () => {
    const history = [{ role: "user", content: "Como usar analisar com IA no PDF?" }];
    expect(findSupportArticle(resolveSupportQuery("Como escolher a fonte?", history))).toBe(
      HELP_QUESTIONS[9],
    );
    expect(findSupportArticle(resolveSupportQuery("E como faço isso?", history))).toBe(
      HELP_QUESTIONS[5],
    );
  });
  it.each([
    ["Como escolher uma fonte de 650 watts?", 9],
    ["DDR5 serve na minha placa?", 10],
    ["SSD NVMe ou SATA?", 11],
    ["Como conferir a BIOS do processador?", 12],
    ["Como escolher uma GPU RTX?", 13],
    ["Qual gabinete ATX?", 14],
    ["Qual monitor de 144 Hz?", 15],
    ["Como transferir para outro aparelho?", 20],
    ["Meus dados sumiram no modo anônimo", 21],
    ["Meu computador não liga", 24],
  ])("encontra orientação cadastrada para %s", (query, index) => {
    expect(findSupportArticle(query)).toBe(HELP_QUESTIONS[index]);
  });
  it("oferece sugestões dos assuntos escolhidos, sem inventar respostas", () => {
    for (const topic of HELP_TOPICS.filter((item) => item !== "Tudo")) {
      const suggestions = supportSuggestions(topic);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(
        suggestions.every((q) =>
          HELP_QUESTIONS.some((item) => item.topic === topic && item.q === q),
        ),
      ).toBe(true);
    }
    expect(findSupportArticle("Qual a capital da Austrália?")).toBeUndefined();
  });
  it("responde sobre PDF sem chamar serviços externos", () => {
    expect(localSupportReply("Como exportar meu PDF?", "Tudo")).toContain("Baixar PDF");
    expect(localSupportReply("Como escolher memória DDR5?", "Tudo")).toContain(
      "DDR4 e DDR5 não são intercambiáveis",
    );
  });
  it("explica honestamente perguntas fora da biblioteca local", () => {
    expect(localSupportReply("Qual a capital da Austrália?", "Tudo")).toContain(
      "Ainda não tenho uma resposta cadastrada",
    );
  });
  it("filtra perguntas por texto e assunto", () => {
    const result = filterHelp("PDF", "Exportação");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((q) => q.topic === "Exportação")).toBe(true);
    const montagem = filterHelp("PDF", "Montagem");
    expect(montagem[0]).toBe(HELP_QUESTIONS[5]);
    expect(montagem.every((q) => q.topic === "Montagem")).toBe(true);
  });
  it("restaura uma conversa neste navegador", () => {
    saveChat(localStorage, [
      { id: "user-1", role: "user", parts: [{ type: "text", text: "Como gerar PDF?" }] },
    ]);
    expect(readChat(localStorage)[0]?.parts).toEqual([{ type: "text", text: "Como gerar PDF?" }]);
  });
  it("limpar remove toda a conversa sem apagar orçamentos", () => {
    localStorage.setItem("orcamento_pc_historico", "existing");
    localStorage.setItem(CHAT_KEY, "[]");
    clearChat(localStorage);
    expect(localStorage.getItem(CHAT_KEY)).toBeNull();
    expect(localStorage.getItem("orcamento_pc_historico")).toBe("existing");
  });
});
