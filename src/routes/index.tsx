import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Copy,
  Layers,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell, PageBanner, useApp } from "@/components/AppShell";
import { ExportBar } from "@/components/ExportPreview";
import { CompatIcone, useAvisosOcultos } from "@/components/Compat";
import { analisarCompat, avisosPorPeca } from "@/lib/compat";
import { blocosOrcamento, type Relatorio } from "@/lib/relatorio";
import { EVENTO_DADOS_ALTERADOS, lerConfig, logado, salvarConfig } from "@/lib/storage";
import {
  CATEGORIAS,
  COMPATIBILIDADES,
  COMPATIVEL_OPCOES,
  CORES,
  LIMITES_TEXTO,
  LOJAS,
  MARCAS,
  MAX_ORCAMENTO,
  MAX_PRECO,
  MAX_QUANTIDADE,
  PRIORIDADES,
  RGB_OPCOES,
  STATUS_OPCOES,
  calcularResumo,
  calcularTotalLinhas,
  centavos,
  criarLinha,
  formatarMoedaBRL,
  getCamposInvalidos,
  loadHistorico,
  loadLinhasInicial,
  mascararMoeda,
  parseMoedaBRL,
  saveHistorico,
  saveLinhas,
  saveOrcamentoAtual,
  type ComponenteLinha,
} from "@/lib/orcamento";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Orçamento PC · Início" },
      {
        name: "description",
        content:
          "Adicione componentes, defina orçamento máximo e organize sua build de PC em tempo real.",
      },
      { property: "og:title", content: "Orçamento PC · Início" },
      {
        property: "og:description",
        content:
          "Adicione componentes, defina orçamento máximo e organize sua build de PC em tempo real.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IndexPage,
});

function IndexPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [linhas, setLinhas] = useState<ComponenteLinha[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [orcamentoTexto, setOrcamentoTexto] = useState("");
  const [valoresTexto, setValoresTexto] = useState<Record<number, string>>({});
  const [camposInvalidos, setCamposInvalidos] = useState<Record<number, Record<string, boolean>>>(
    {},
  );

  useEffect(() => {
    const iniciais = loadLinhasInicial();
    setLinhas(iniciais);
    const textos: Record<number, string> = {};
    iniciais.forEach((l) => {
      textos[l.id] = l.valor > 0 ? formatarMoedaBRL(l.valor) : "";
    });
    setValoresTexto(textos);
    const { orcamentoMaximo } = lerConfig();
    setOrcamentoTexto(orcamentoMaximo > 0 ? formatarMoedaBRL(orcamentoMaximo) : "");
    setHydrated(true);
  }, []);

  // Recarrega se os dados mudarem em outra aba
  useEffect(() => {
    const recarregar = () => {
      const iniciais = loadLinhasInicial();
      setLinhas(iniciais);
      const textos: Record<number, string> = {};
      iniciais.forEach((l) => {
        textos[l.id] = l.valor > 0 ? formatarMoedaBRL(l.valor) : "";
      });
      setValoresTexto(textos);
      const { orcamentoMaximo } = lerConfig();
      setOrcamentoTexto(orcamentoMaximo > 0 ? formatarMoedaBRL(orcamentoMaximo) : "");
    };
    window.addEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
  }, []);

  useEffect(() => {
    if (hydrated) saveLinhas(linhas);
  }, [linhas, hydrated]);

  const orcamentoNumero = useMemo(() => centavos(parseMoedaBRL(orcamentoTexto)), [orcamentoTexto]);

  // O orçamento máximo também fica salvo (antes ele sumia ao recarregar a página)
  useEffect(() => {
    if (hydrated) salvarConfig({ orcamentoMaximo: orcamentoNumero });
  }, [orcamentoNumero, hydrated]);

  const [avisosOcultos] = useAvisosOcultos();
  const iconesCompat = useMemo(() => avisosPorPeca(analisarCompat(linhas)), [linhas]);

  // Exportar ou enviar para Detalhes exige orçamento máximo e ao menos uma peça marcada
  const refOrcamento = useRef<HTMLInputElement>(null);
  const [orcamentoInvalido, setOrcamentoInvalido] = useState(false);
  const pendencia = (acao: string): boolean => {
    if (!(orcamentoNumero > 0)) {
      setOrcamentoInvalido(true);
      showToast("⚠️", `Defina o Orçamento Máximo para ${acao}.`);
      refOrcamento.current?.focus();
      refOrcamento.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      return true;
    }
    if (!linhas.some((l) => l.selecionado)) {
      showToast("⚠️", `Marque pelo menos uma peça para ${acao}.`);
      return true;
    }
    return false;
  };
  useEffect(() => {
    if (orcamentoNumero > 0) setOrcamentoInvalido(false);
  }, [orcamentoNumero]);

  const montarRelatorio = (): Relatorio | null => {
    if (pendencia("exportar")) return null;
    const selecionados = linhas.filter((l) => l.selecionado);
    return {
      titulo: "Orçamento para PC",
      arquivo: "orcamento-pc",
      ia: true,
      data: new Date(),
      blocos: blocosOrcamento(selecionados, orcamentoNumero),
    };
  };
  const resumo = useMemo(() => calcularResumo(linhas, orcamentoNumero), [linhas, orcamentoNumero]);
  const allSelected = linhas.length > 0 && linhas.every((l) => l.selecionado);

  const nextId = () => linhas.reduce((max, l) => Math.max(max, l.id), 0) + 1;

  const limparErro = (id: number, campo: string) => {
    setCamposInvalidos((prev) => {
      const rowErr = prev[id];
      if (!rowErr || !rowErr[campo]) return prev;
      const nextRow = { ...rowErr };
      delete nextRow[campo];
      const next = { ...prev };
      if (Object.keys(nextRow).length === 0) delete next[id];
      else next[id] = nextRow;
      return next;
    });
  };

  const atualizarCampo = (id: number, campo: keyof ComponenteLinha, valor: string) => {
    setLinhas((prev) => prev.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)));
    limparErro(id, campo);
  };

  const atualizarQuantidade = (id: number, bruto: string) => {
    let num = parseInt(bruto, 10);
    if (Number.isNaN(num) || num < 1) num = 1;
    if (num > MAX_QUANTIDADE) {
      num = MAX_QUANTIDADE;
      showToast("⚠️", `Quantidade máxima permitida: ${MAX_QUANTIDADE}`);
    }
    setLinhas((prev) => prev.map((l) => (l.id === id ? { ...l, quantidade: num } : l)));
    limparErro(id, "quantidade");
  };

  const atualizarValor = (id: number, bruto: string) => {
    const res = mascararMoeda(bruto, MAX_PRECO);
    if (res.excedeu) {
      showToast("⚠️", `Valor máximo permitido: ${formatarMoedaBRL(MAX_PRECO)}`);
      return;
    }
    setValoresTexto((prev) => ({ ...prev, [id]: res.formatado }));
    setLinhas((prev) => prev.map((l) => (l.id === id ? { ...l, valor: res.numero } : l)));
    if (res.numero > 0) limparErro(id, "valor");
  };

  const finalizarValor = (id: number) => {
    const raw = valoresTexto[id] ?? "";
    const val = centavos(parseMoedaBRL(raw));
    setValoresTexto((prev) => ({ ...prev, [id]: raw.trim() === "" ? "" : formatarMoedaBRL(val) }));
    setLinhas((prev) => prev.map((l) => (l.id === id ? { ...l, valor: val } : l)));
  };

  const atualizarOrcamento = (bruto: string) => {
    const res = mascararMoeda(bruto, MAX_ORCAMENTO);
    if (res.excedeu) {
      showToast("⚠️", `Valor máximo permitido: ${formatarMoedaBRL(MAX_ORCAMENTO)}`);
      return;
    }
    setOrcamentoTexto(res.formatado);
  };

  const finalizarOrcamento = () => {
    if (orcamentoTexto.trim() === "") return;
    setOrcamentoTexto(formatarMoedaBRL(centavos(parseMoedaBRL(orcamentoTexto))));
  };

  const adicionarLinha = () => {
    const id = nextId();
    setLinhas((prev) => [...prev, criarLinha(id)]);
    setValoresTexto((prev) => ({ ...prev, [id]: "" }));
    showToast("➕", "Nova linha adicionada!");
  };

  const duplicarLinha = (id: number) => {
    const idx = linhas.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const orig = linhas[idx];
    if (!orig) return;
    const novoId = nextId();
    const nova: ComponenteLinha = { ...orig, id: novoId, selecionado: false };
    const next = [...linhas];
    next.splice(idx + 1, 0, nova);
    setLinhas(next);
    setValoresTexto((prev) => ({
      ...prev,
      [novoId]: nova.valor > 0 ? formatarMoedaBRL(nova.valor) : "",
    }));
    showToast("📋", "Linha duplicada!");
  };

  const excluirLinha = (id: number) => {
    if (!window.confirm("Excluir esta linha?")) return;
    setLinhas((prev) => prev.filter((l) => l.id !== id));
    showToast("🗑️", "Linha excluída!");
  };

  const excluirSelecionados = () => {
    const count = linhas.filter((l) => l.selecionado).length;
    if (count === 0) {
      showToast("⚠️", "Nenhuma linha selecionada!");
      return;
    }
    if (!window.confirm(`Excluir ${count} linha(s) selecionada(s)?`)) return;
    setLinhas((prev) => prev.filter((l) => !l.selecionado));
    showToast("🗑️", `${count} linha(s) excluída(s)!`);
  };

  const limparTabela = () => {
    if (linhas.length === 0) {
      showToast("⚠️", "Tabela já está vazia!");
      return;
    }
    if (!window.confirm("Limpar TODAS as linhas? Esta ação não pode ser desfeita!")) return;
    setLinhas([]);
    setCamposInvalidos({});
    showToast("🧹", "Tabela limpa!");
  };

  const alternarTodos = () => {
    if (linhas.length === 0) {
      showToast("⚠️", "Nenhum item para marcar!");
      return;
    }
    const nextState = !allSelected;
    setLinhas((prev) => prev.map((l) => ({ ...l, selecionado: nextState })));
    showToast(nextState ? "☑️" : "⬜", nextState ? "Todos marcados!" : "Todos desmarcados!");
  };

  const confirmarEnviar = () => {
    const selecionados = linhas.filter((l) => l.selecionado);
    const naoSelecionados = linhas.filter((l) => !l.selecionado);

    if (pendencia("enviar para Detalhes")) return;
    if (
      naoSelecionados.length > 0 &&
      !window.confirm(
        `Ainda existem ${naoSelecionados.length} item(ns) não selecionados.\n\nDeseja prosseguir apenas com os ${selecionados.length} selecionado(s)?`,
      )
    ) {
      return;
    }

    const novosInvalidos: Record<number, Record<string, boolean>> = {};
    const erros: string[] = [];
    const nomes: Record<string, string> = {
      categoria: "Categoria",
      marca: "Marca",
      modelo: "Modelo/Nome",
      compatibilidade: "Compatibilidade",
      loja: "Loja",
      quantidade: "Quantidade",
    };

    selecionados.forEach((l, idx) => {
      const inv = getCamposInvalidos(l);
      if (Object.keys(inv).length > 0) {
        novosInvalidos[l.id] = inv;
        Object.keys(inv).forEach((campo) =>
          erros.push(`Linha ${idx + 1}: ${nomes[campo] || campo}`),
        );
      }
    });

    if (erros.length > 0) {
      setCamposInvalidos(novosInvalidos);
      window.alert(
        `Os seguintes campos obrigatórios estão vazios ou inválidos:\n\n${erros.join("\n")}`,
      );
      return;
    }

    const agora = new Date().toISOString();
    const id = Date.now();
    const dados = {
      id,
      linhas: selecionados.map((l) => ({ ...l, valor: Number(l.valor) || 0 })),
      orcamentoMaximo: orcamentoNumero,
      total: calcularTotalLinhas(selecionados),
      data: agora,
    };

    saveOrcamentoAtual(dados);
    const hist = loadHistorico();
    saveHistorico([dados, ...hist]);
    showToast(
      "✅",
      logado()
        ? `${selecionados.length} item(ns) enviado(s) para Detalhes e salvos no histórico!`
        : `${selecionados.length} item(ns) enviado(s) para Detalhes! Entre na conta para guardar no histórico.`,
    );
    setTimeout(() => void navigate({ to: "/detalhes" }), 500);
  };

  const totalClasse =
    resumo.orcamento === 0
      ? "neutro"
      : resumo.total > resumo.orcamento
        ? "negativo"
        : resumo.total <= resumo.orcamento * 0.8
          ? "positivo"
          : "neutro";

  const utilizacaoPct =
    resumo.orcamento > 0 ? Math.min(100, Math.round((resumo.total / resumo.orcamento) * 100)) : 0;
  const progressClass =
    resumo.orcamento > 0 && resumo.total > resumo.orcamento
      ? "over"
      : resumo.orcamento > 0 && resumo.total > resumo.orcamento * 0.85
        ? "warn"
        : "";

  return (
    <AppShell>
      <datalist id="dl-categorias">
        {CATEGORIAS.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-marcas">
        {MARCAS.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-compat">
        {COMPATIBILIDADES.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-lojas">
        {LOJAS.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-rgb">
        {RGB_OPCOES.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-cores">
        {CORES.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-prioridades">
        {PRIORIDADES.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
      <datalist id="dl-status">
        {STATUS_OPCOES.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>

      <PageBanner
        eyebrow="Hardware Specifications Environment"
        title="Planejamento técnico e financeiro de workstations"
        description="Cadastre componentes, defina o teto de investimento e gere orçamentos corporativos prontos para exportação."
        badges={[
          { icon: <Layers className="h-3.5 w-3.5" />, label: "20+ categorias" },
          { icon: <TrendingUp className="h-3.5 w-3.5" />, label: "Precisão em centavos" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Salva com login" },
        ]}
      />

      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <SlidersHorizontal className="h-5 w-5 text-[var(--accent-brand)]" />
            Componentes da Build
          </h2>
          <div>
            <span className="pc-badge">{linhas.length} componentes</span>
            <span className="badge-selecionados">{resumo.selecionadasCount} selecionados</span>
            <span className="pc-badge pc-badge-danger">* Obrigatório</span>
          </div>
        </div>

        <div className="barra-acoes">
          <div className="btn-group">
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-success"
              onClick={adicionarLinha}
            >
              <Plus className="h-4 w-4" />
              Adicionar Linha
            </Button>
            <Button
              variant="ghost"
              type="button"
              className={`btn-toggle ${allSelected ? "marcado" : ""}`}
              onClick={alternarTodos}
            >
              {allSelected ? <Square className="h-4 w-4" /> : <CheckSquare className="h-4 w-4" />}
              <span>{allSelected ? "Desmarcar Todos" : "Marcar Todos"}</span>
            </Button>
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-danger"
              onClick={excluirSelecionados}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir Selecionados
            </Button>
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-warning"
              onClick={limparTabela}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar Tudo
            </Button>
          </div>
          <div className="btn-group">
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-primary"
              onClick={confirmarEnviar}
            >
              <span>Confirmar e enviar para Detalhes</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="table-wrapper table-wrapper--cards">
          <table className="pc-table pc-table--wide">
            <thead>
              <tr>
                <th>#</th>
                <th>
                  <input
                    type="checkbox"
                    className="pc-checkbox"
                    checked={allSelected}
                    onChange={alternarTodos}
                    aria-label="Selecionar todos"
                  />
                </th>
                <th>
                  Categoria <span className="obrigatorio">*</span>
                </th>
                <th>
                  Marca <span className="obrigatorio">*</span>
                </th>
                <th>
                  Modelo/Nome <span className="obrigatorio">*</span>
                </th>
                <th>
                  Compatibilidade <span className="obrigatorio">*</span>
                </th>
                <th>Garantia</th>
                <th>
                  Loja <span className="obrigatorio">*</span>
                </th>
                <th>Link</th>
                <th>RGB</th>
                <th>Cor</th>
                <th>
                  Qtd <span className="obrigatorio">*</span>
                </th>
                <th>Valor R$</th>
                <th>Prioridade</th>
                <th>Status</th>
                <th>Data Compra</th>
                <th>Observações</th>
                <th>Compatível?</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {linhas.length === 0 ? (
                <tr>
                  <td
                    colSpan={19}
                    data-full="true"
                    className="py-10 text-center text-muted-foreground"
                  >
                    Nenhum componente adicionado. Clique em &ldquo;Adicionar Linha&rdquo; para
                    começar.
                  </td>
                </tr>
              ) : (
                linhas.map((l, idx) => {
                  const inv = camposInvalidos[l.id] || {};
                  return (
                    <tr key={l.id} className={l.selecionado ? "selecionado" : ""}>
                      <td
                        data-label="Item"
                        className="text-center font-semibold text-muted-foreground"
                      >
                        <span className="item-num">
                          {idx + 1}
                          <CompatIcone info={iconesCompat[l.id]} ocultos={avisosOcultos} />
                        </span>
                      </td>
                      <td className="text-center">
                        <input
                          type="checkbox"
                          className="pc-checkbox"
                          checked={l.selecionado}
                          onChange={() =>
                            setLinhas((prev) =>
                              prev.map((r) =>
                                r.id === l.id ? { ...r, selecionado: !r.selecionado } : r,
                              ),
                            )
                          }
                          aria-label={`Selecionar item ${idx + 1}`}
                        />
                      </td>
                      <td data-label="Categoria">
                        <input
                          type="text"
                          list="dl-categorias"
                          value={l.categoria}
                          onChange={(e) => atualizarCampo(l.id, "categoria", e.target.value)}
                          placeholder="Digite ou selecione..."
                          className={`pc-input ${inv["categoria"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Marca">
                        <input
                          type="text"
                          list="dl-marcas"
                          value={l.marca}
                          onChange={(e) => atualizarCampo(l.id, "marca", e.target.value)}
                          placeholder="Digite ou selecione..."
                          className={`pc-input ${inv["marca"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Modelo / Nome" data-full="true" className="col-wide">
                        <input
                          type="text"
                          value={l.modelo}
                          maxLength={LIMITES_TEXTO["modelo"]}
                          onChange={(e) => atualizarCampo(l.id, "modelo", e.target.value)}
                          placeholder="Ex: Ryzen 5 5600"
                          className={`pc-input ${inv["modelo"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Compatibilidade">
                        <input
                          type="text"
                          list="dl-compat"
                          value={l.compatibilidade}
                          onChange={(e) => atualizarCampo(l.id, "compatibilidade", e.target.value)}
                          placeholder="Digite ou selecione..."
                          className={`pc-input ${inv["compatibilidade"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Garantia">
                        <input
                          type="text"
                          value={l.garantia}
                          maxLength={LIMITES_TEXTO["garantia"]}
                          onChange={(e) => atualizarCampo(l.id, "garantia", e.target.value)}
                          placeholder="Ex: 12 meses"
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Loja">
                        <input
                          type="text"
                          list="dl-lojas"
                          value={l.loja}
                          onChange={(e) => atualizarCampo(l.id, "loja", e.target.value)}
                          placeholder="Digite ou selecione..."
                          className={`pc-input ${inv["loja"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Link" data-full="true" className="col-wide">
                        <input
                          type="text"
                          value={l.link}
                          maxLength={LIMITES_TEXTO["link"]}
                          onChange={(e) => atualizarCampo(l.id, "link", e.target.value)}
                          placeholder="https://..."
                          className="pc-input"
                        />
                      </td>
                      <td data-label="RGB">
                        <input
                          type="text"
                          list="dl-rgb"
                          value={l.rgb}
                          maxLength={LIMITES_TEXTO["rgb"]}
                          onChange={(e) => atualizarCampo(l.id, "rgb", e.target.value)}
                          placeholder="Selecione..."
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Cor">
                        <input
                          type="text"
                          list="dl-cores"
                          value={l.cor}
                          maxLength={LIMITES_TEXTO["cor"]}
                          onChange={(e) => atualizarCampo(l.id, "cor", e.target.value)}
                          placeholder="Digite ou selecione..."
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Qtd">
                        <input
                          type="number"
                          min={1}
                          max={MAX_QUANTIDADE}
                          value={l.quantidade}
                          onChange={(e) => atualizarQuantidade(l.id, e.target.value)}
                          className={`pc-input ${inv["quantidade"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Valor (R$)">
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={
                            valoresTexto[l.id] ?? (l.valor > 0 ? formatarMoedaBRL(l.valor) : "")
                          }
                          onChange={(e) => atualizarValor(l.id, e.target.value)}
                          onBlur={() => finalizarValor(l.id)}
                          placeholder="R$ 0,00"
                          className={`pc-input input-money ${inv["valor"] ? "invalido" : ""}`}
                        />
                      </td>
                      <td data-label="Prioridade">
                        <input
                          type="text"
                          list="dl-prioridades"
                          value={l.prioridade}
                          onChange={(e) => atualizarCampo(l.id, "prioridade", e.target.value)}
                          placeholder="Selecione..."
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Status">
                        <input
                          type="text"
                          list="dl-status"
                          value={l.status}
                          maxLength={LIMITES_TEXTO["status"]}
                          onChange={(e) => atualizarCampo(l.id, "status", e.target.value)}
                          placeholder="Selecione..."
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Data da compra">
                        <input
                          type="date"
                          value={l.dataCompra}
                          onChange={(e) => atualizarCampo(l.id, "dataCompra", e.target.value)}
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Observações" data-full="true" className="col-wide">
                        <input
                          type="text"
                          value={l.observacoes}
                          maxLength={LIMITES_TEXTO["observacoes"]}
                          onChange={(e) => atualizarCampo(l.id, "observacoes", e.target.value)}
                          placeholder="Obs..."
                          className="pc-input"
                        />
                      </td>
                      <td data-label="Compatível?">
                        <select
                          aria-label={`Compatível? Item ${idx + 1}`}
                          title="Analisar com IA marca o PDF para revisão em uma IA fora deste site; não verifica compatibilidade automaticamente."
                          value={l.compativel}
                          onChange={(e) => atualizarCampo(l.id, "compativel", e.target.value)}
                          className="pc-select"
                        >
                          <option value="">Selecione...</option>
                          {COMPATIVEL_OPCOES.map((op) => (
                            <option key={op} value={op}>
                              {op}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td data-label="Ações" data-full="true">
                        <div className="row-actions">
                          <Button
                            variant="ghost"
                            type="button"
                            className="pc-btn pc-btn-primary pc-btn-sm"
                            onClick={() => duplicarLinha(l.id)}
                            aria-label="Duplicar linha"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            type="button"
                            className="pc-btn pc-btn-danger pc-btn-sm"
                            onClick={() => excluirLinha(l.id)}
                            aria-label="Excluir linha"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-5 border-t-2 border-border pt-5">
          <div className="orcamento-container">
            <label>
              <Target className="h-4 w-4 text-[var(--accent-brand)]" />
              <span>
                Orçamento Máximo<span className="obrigatorio">*</span>:
              </span>
              <input
                ref={refOrcamento}
                aria-required="true"
                aria-invalid={orcamentoInvalido}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={orcamentoTexto}
                onChange={(e) => atualizarOrcamento(e.target.value)}
                onBlur={finalizarOrcamento}
                placeholder="Ex: R$ 3.000,00"
                className={`pc-input input-money ${orcamentoInvalido ? "invalido" : ""}`}
              />
            </label>
            <Button
              variant="ghost"
              type="button"
              className="pc-btn pc-btn-primary"
              onClick={confirmarEnviar}
            >
              <span>Confirmar e enviar para Detalhes</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="resumo-grid">
            <div className="resumo-item">
              <div className="label">
                <Wallet className="h-3.5 w-3.5" />
                {resumo.selecionadasCount > 0
                  ? `Total Atual · ${resumo.selecionadasCount} selecionado${resumo.selecionadasCount > 1 ? "s" : ""}`
                  : "Total Atual · nada selecionado"}
              </div>
              <div className={`valor ${totalClasse}`}>{formatarMoedaBRL(resumo.total)}</div>
            </div>
            <div className="resumo-item">
              <div className="label">
                <Target className="h-3.5 w-3.5" />
                Orçamento Máximo
              </div>
              <div className="valor">{formatarMoedaBRL(resumo.orcamento)}</div>
            </div>
            <div className="resumo-item">
              <div className="label">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saldo Disponível
              </div>
              <div
                className={`valor ${resumo.orcamento === 0 ? "neutro" : resumo.sobrou >= 0 ? (resumo.sobrou <= resumo.orcamento * 0.1 ? "neutro" : "positivo") : "negativo"}`}
              >
                {resumo.orcamento === 0
                  ? "R$ 0,00"
                  : resumo.sobrou >= 0
                    ? formatarMoedaBRL(resumo.sobrou)
                    : "R$ 0,00"}
              </div>
            </div>
            <div className="resumo-item">
              <div className="label">
                <AlertTriangle className="h-3.5 w-3.5" />
                Excedente
              </div>
              <div
                className={`valor ${resumo.orcamento === 0 ? "neutro" : resumo.passou > 0 ? "negativo" : "positivo"}`}
              >
                {resumo.orcamento === 0
                  ? "R$ 0,00"
                  : resumo.passou > 0
                    ? formatarMoedaBRL(resumo.passou)
                    : "R$ 0,00"}
              </div>
            </div>
          </div>

          <div className="mt-5">
            <p className="export-ajuda">
              Exportar as peças marcadas: escolha PDF ou TXT, visualize ou baixe.
            </p>
            {(!(orcamentoNumero > 0) || resumo.selecionadasCount === 0) && (
              <p className="export-requisito" role="status">
                Para exportar ou enviar para Detalhes:{" "}
                {!(orcamentoNumero > 0) && <strong>defina o Orçamento Máximo</strong>}
                {!(orcamentoNumero > 0) && resumo.selecionadasCount === 0 && " e "}
                {resumo.selecionadasCount === 0 && <strong>marque pelo menos uma peça</strong>}.
              </p>
            )}
            <ExportBar montar={montarRelatorio} semCopiar />
          </div>

          {resumo.orcamento > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Utilização do orçamento</span>
                <span className="font-mono">
                  {Math.round((resumo.total / resumo.orcamento) * 100)}%
                </span>
              </div>
              <div className="budget-progress-track">
                <div
                  className={`budget-progress-fill ${progressClass}`}
                  style={{ width: `${utilizacaoPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}
