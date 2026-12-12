import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckSquare,
  Clock,
  Eye,
  FileDown,
  History,
  Inbox,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell, PageBanner, useApp } from "@/components/AppShell";
import { ExportBar, Modal, RelatorioPreview } from "@/components/ExportPreview";
import { blocosOrcamento, fmtDataHora, type Bloco, type Relatorio } from "@/lib/relatorio";
import { EVENTO_DADOS_ALTERADOS } from "@/lib/storage";
import { PedirLogin, useConta } from "@/components/Conta";
import {
  calcularTotalLinhas,
  fmt2,
  loadHistorico,
  recuperarNoInicio,
  saveHistorico,
  type OrcamentoSalvo,
} from "@/lib/orcamento";

export const Route = createFileRoute("/historico")({
  head: () => ({
    meta: [
      { title: "Orçamento PC · Histórico" },
      {
        name: "description",
        content: "Visualize, recupere e exporte todos os orçamentos de PC salvos na sua conta.",
      },
      { property: "og:title", content: "Orçamento PC · Histórico" },
      {
        property: "og:description",
        content: "Visualize, recupere e exporte todos os orçamentos de PC salvos na sua conta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoricoPage,
});

function HistoricoPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [historico, setHistorico] = useState<OrcamentoSalvo[]>([]);
  const [modalItem, setModalItem] = useState<OrcamentoSalvo | null>(null);
  const { usuario } = useConta();

  useEffect(() => {
    setHistorico(loadHistorico());
    const recarregar = () => setHistorico(loadHistorico());
    window.addEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
  }, []);

  const selecionadosCount = historico.filter((h) => h.selecionado).length;
  const allSelected = historico.length > 0 && historico.every((h) => h.selecionado);

  const atualizar = (next: OrcamentoSalvo[]) => {
    setHistorico(next);
    saveHistorico(next);
  };

  const alternarTodos = () => {
    if (historico.length === 0) {
      showToast("⚠️", "Nenhum orçamento para marcar!");
      return;
    }
    const next = !allSelected;
    atualizar(historico.map((h) => ({ ...h, selecionado: next })));
    showToast(next ? "☑️" : "⬜", next ? "Todos marcados!" : "Todos desmarcados!");
  };

  const recuperarOrcamento = (item: OrcamentoSalvo) => {
    if (!item.linhas?.length) {
      showToast("⚠️", "Este orçamento não possui componentes para recuperar!");
      return;
    }
    const dataStr = new Date(item.data || item.timestamp || Date.now()).toLocaleString("pt-BR");
    if (
      !window.confirm(
        `Deseja recuperar o orçamento de ${dataStr} com ${item.linhas.length} componentes?\n\nIsso substituirá os dados atuais no início.`,
      )
    ) {
      return;
    }
    recuperarNoInicio(item);
    showToast("✅", "Orçamento recuperado! Redirecionando para o Início...");
    setTimeout(() => void navigate({ to: "/" }), 600);
  };

  const recuperarSelecionado = () => {
    const sel = historico.filter((h) => h.selecionado);
    if (sel.length === 0) {
      showToast("⚠️", "Selecione um orçamento para recuperar!");
      return;
    }
    if (sel.length > 1) {
      showToast("⚠️", "Selecione apenas um orçamento por vez!");
      return;
    }
    if (sel[0]) recuperarOrcamento(sel[0]);
  };

  const excluirOrcamento = (id?: number) => {
    if (!window.confirm("Excluir este orçamento do histórico?")) return;
    atualizar(historico.filter((h) => h.id !== id));
    showToast("🗑️", "Orçamento excluído!");
  };

  const excluirSelecionados = () => {
    if (selecionadosCount === 0) {
      showToast("⚠️", "Nenhum orçamento selecionado!");
      return;
    }
    if (!window.confirm(`Excluir ${selecionadosCount} orçamento(s) selecionado(s)?`)) return;
    atualizar(historico.filter((h) => !h.selecionado));
    showToast("🗑️", `${selecionadosCount} orçamento(s) excluído(s)!`);
  };

  const limparHistorico = () => {
    if (historico.length === 0) {
      showToast("⚠️", "Histórico já está vazio!");
      return;
    }
    if (!window.confirm("Limpar TODO o histórico? Esta ação não pode ser desfeita!")) return;
    atualizar([]);
    showToast("🧹", "Histórico limpo!");
  };

  const montarRelatorio = (): Relatorio | null => {
    const sel = historico.filter((h) => h.selecionado);
    if (sel.length === 0) {
      showToast("⚠️", "Selecione pelo menos um orçamento para exportar!");
      return null;
    }
    const blocos: Bloco[] = [];
    sel.forEach((item, i) => {
      blocos.push({
        t: "secao",
        texto: `Orçamento ${i + 1} — ${fmtDataHora(item.data || item.timestamp || Date.now())}`,
      });
      blocos.push(
        ...blocosOrcamento(item.linhas || [], item.orcamentoMaximo || 0, {
          rotuloTotal: "Total do orçamento",
          textoVazio: "Este orçamento não tem componentes.",
        }),
      );
    });
    return {
      titulo: sel.length > 1 ? "Histórico de orçamentos" : "Orçamento para PC",
      arquivo: "historico-orcamentos",
      ia: true,
      data: new Date(),
      blocos,
    };
  };

  const relatorioDoItem = (item: OrcamentoSalvo): Relatorio => ({
    titulo: "Orçamento para PC",
    arquivo: "orcamento-pc",
    ia: true,
    data: new Date(item.data || item.timestamp || Date.now()),
    blocos: blocosOrcamento(item.linhas || [], item.orcamentoMaximo || 0, {
      rotuloTotal: "Total do orçamento",
      textoVazio: "Este orçamento não tem componentes.",
    }),
  });

  return (
    <AppShell>
      <PageBanner
        eyebrow="Registro de Propostas"
        title="Histórico de Orçamentos"
        description="Consulte versões anteriores, compare custos e restaure qualquer configuração diretamente para o editor."
        badges={[
          { icon: <Clock className="h-3.5 w-3.5" />, label: "Registro automático" },
          { icon: <RefreshCw className="h-3.5 w-3.5" />, label: "Recuperação imediata" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Salva com login" },
        ]}
      />

      {!usuario ? (
        <PedirLogin titulo="Entre para ver seu histórico">
          O histórico guarda cada orçamento que você confirma, na sua conta, para recuperar e
          exportar depois em qualquer aparelho.
        </PedirLogin>
      ) : (
        <>
          <section className="pc-card">
            <div className="pc-card-header">
              <h2>
                <History className="h-5 w-5 text-[var(--accent-brand)]" />
                Orçamentos Salvos
              </h2>
              <div>
                <span className="pc-badge">
                  {historico.length} orçamento{historico.length === 1 ? "" : "s"}
                </span>
                <span className="badge-selecionados">{selecionadosCount} selecionados</span>
              </div>
            </div>

            <div className="barra-acoes">
              <div className="btn-group">
                <Button
                  variant="ghost"
                  type="button"
                  className={`btn-toggle ${allSelected ? "marcado" : ""}`}
                  onClick={alternarTodos}
                >
                  {allSelected ? (
                    <Square className="h-4 w-4" />
                  ) : (
                    <CheckSquare className="h-4 w-4" />
                  )}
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
                  onClick={limparHistorico}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Limpar Tudo
                </Button>
              </div>
              <div className="btn-group">
                <Button
                  variant="ghost"
                  type="button"
                  className="pc-btn pc-btn-recuperar"
                  onClick={recuperarSelecionado}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Recuperar
                </Button>
              </div>
            </div>

            {historico.length === 0 ? (
              <div className="empty-state">
                <Inbox className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
                <h3>Nenhum orçamento salvo</h3>
                <p>Volte ao início e crie seu primeiro orçamento.</p>
                <div className="mt-5">
                  <Button
                    variant="ghost"
                    type="button"
                    className="pc-btn pc-btn-primary"
                    onClick={() => void navigate({ to: "/" })}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Ir para o Início
                  </Button>
                </div>
              </div>
            ) : (
              <div className="table-wrapper table-wrapper--cards">
                <table className="pc-table">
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
                      <th>Data</th>
                      <th>Componentes</th>
                      <th>Total</th>
                      <th>Orçamento Máx</th>
                      <th>Situação</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historico.map((item, idx) => {
                      const total = calcularTotalLinhas(item.linhas || []);
                      const orcamento = item.orcamentoMaximo || 0;
                      const dentro = orcamento - total >= 0;
                      const dataStr = new Date(
                        item.data || item.timestamp || Date.now(),
                      ).toLocaleString("pt-BR");
                      return (
                        <tr key={item.id ?? idx} className={item.selecionado ? "selecionado" : ""}>
                          <td
                            data-label="Item"
                            className="text-center font-semibold text-muted-foreground"
                          >
                            {idx + 1}
                          </td>
                          <td className="text-center">
                            <input
                              type="checkbox"
                              className="pc-checkbox"
                              checked={Boolean(item.selecionado)}
                              onChange={() =>
                                atualizar(
                                  historico.map((h) =>
                                    h.id === item.id ? { ...h, selecionado: !h.selecionado } : h,
                                  ),
                                )
                              }
                            />
                          </td>
                          <td data-label="Data">{dataStr}</td>
                          <td data-label="Componentes">{item.linhas?.length || 0} itens</td>
                          <td data-label="Total">R$ {fmt2(total)}</td>
                          <td data-label="Orçamento Máx">
                            {orcamento > 0 ? `R$ ${fmt2(orcamento)}` : "Não definido"}
                          </td>
                          <td
                            data-label="Situação"
                            className={
                              orcamento === 0
                                ? "font-semibold text-muted-foreground"
                                : dentro
                                  ? "font-semibold text-[var(--green)]"
                                  : "font-semibold text-[var(--danger)]"
                            }
                          >
                            {orcamento === 0 ? "— Sem teto" : dentro ? "Dentro do teto" : "Excedeu"}
                          </td>
                          <td data-label="Ações" data-full="true">
                            <div className="row-actions">
                              <Button
                                variant="ghost"
                                type="button"
                                className="pc-btn pc-btn-primary pc-btn-sm"
                                onClick={() => setModalItem(item)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Ver
                              </Button>
                              <Button
                                variant="ghost"
                                type="button"
                                className="pc-btn pc-btn-recuperar pc-btn-sm"
                                onClick={() => recuperarOrcamento(item)}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                Recuperar
                              </Button>
                              <Button
                                variant="ghost"
                                type="button"
                                className="pc-btn pc-btn-danger pc-btn-sm"
                                onClick={() => excluirOrcamento(item.id)}
                                aria-label="Excluir orçamento"
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {historico.length > 0 && (
            <section className="pc-card">
              <p className="export-ajuda">
                Marque um ou mais orçamentos, escolha PDF ou TXT e visualize ou baixe.
              </p>
              <ExportBar montar={montarRelatorio} semCopiar />
            </section>
          )}
        </>
      )}

      {modalItem && (
        <Modal
          titulo={`Orçamento — ${fmtDataHora(modalItem.data || modalItem.timestamp || Date.now())}`}
          onClose={() => setModalItem(null)}
          largo
          rodape={<ExportBar montar={() => relatorioDoItem(modalItem)} semCopiar />}
        >
          <RelatorioPreview relatorio={relatorioDoItem(modalItem)} />
        </Modal>
      )}
    </AppShell>
  );
}
