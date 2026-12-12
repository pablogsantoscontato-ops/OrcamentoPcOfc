import { Button } from "@/components/ui/button";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  FileDown,
  FileText,
  Inbox,
  Layers,
  RotateCcw,
  ShieldCheck,
  Square,
  Target,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppShell, PageBanner, useApp } from "@/components/AppShell";
import { ExportBar } from "@/components/ExportPreview";
import { CompatIcone, CompatPainel, useAvisosOcultos } from "@/components/Compat";
import { analisarCompat, avisosPorPeca } from "@/lib/compat";
import { blocosOrcamento, type Relatorio } from "@/lib/relatorio";
import { EVENTO_DADOS_ALTERADOS } from "@/lib/storage";
import {
  calcularTotalLinhas,
  fmt2,
  formatarDataISO,
  urlValida,
  loadOrcamentoAtual,
  saveOrcamentoAtual,
  type ComponenteLinha,
  type OrcamentoSalvo,
} from "@/lib/orcamento";

export const Route = createFileRoute("/detalhes")({
  head: () => ({
    meta: [
      { title: "Orçamento PC · Detalhes" },
      {
        name: "description",
        content:
          "Visualize, gerencie e exporte todos os componentes do seu orçamento em PDF ou TXT.",
      },
      { property: "og:title", content: "Orçamento PC · Detalhes" },
      {
        property: "og:description",
        content:
          "Visualize, gerencie e exporte todos os componentes do seu orçamento em PDF ou TXT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DetalhesPage,
});

function DetalhesPage() {
  const navigate = useNavigate();
  const { showToast } = useApp();
  const [dados, setDados] = useState<OrcamentoSalvo | null>(null);

  useEffect(() => {
    setDados(loadOrcamentoAtual());
    const recarregar = () => setDados(loadOrcamentoAtual());
    window.addEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, recarregar);
  }, []);

  const linhas = useMemo(() => dados?.linhas ?? [], [dados]);
  const selecionadosCount = linhas.filter((l) => l.selecionado).length;
  const allSelected = linhas.length > 0 && linhas.every((l) => l.selecionado);

  const atualizarLinhas = (novas: ComponenteLinha[]) => {
    if (!dados) return;
    const atualizado: OrcamentoSalvo = {
      ...dados,
      linhas: novas,
      total: calcularTotalLinhas(novas),
    };
    setDados(atualizado);
    saveOrcamentoAtual(atualizado);
  };

  const alternarTodos = () => {
    if (linhas.length === 0) {
      showToast("⚠️", "Nenhum item para marcar!");
      return;
    }
    const next = !allSelected;
    atualizarLinhas(linhas.map((l) => ({ ...l, selecionado: next })));
    showToast(next ? "☑️" : "⬜", next ? "Todos marcados!" : "Todos desmarcados!");
  };

  const excluirLinha = (id: number) => {
    if (!window.confirm("Excluir esta linha?")) return;
    atualizarLinhas(linhas.filter((l) => l.id !== id));
    showToast("🗑️", "Linha excluída!");
  };

  const excluirSelecionados = () => {
    if (selecionadosCount === 0) {
      showToast("⚠️", "Nenhuma linha selecionada!");
      return;
    }
    if (!window.confirm(`Excluir ${selecionadosCount} linha(s) selecionada(s)?`)) return;
    atualizarLinhas(linhas.filter((l) => !l.selecionado));
    showToast("🗑️", `${selecionadosCount} linha(s) excluída(s)!`);
  };

  const limparTabela = () => {
    if (linhas.length === 0) {
      showToast("⚠️", "Tabela já está vazia!");
      return;
    }
    if (!window.confirm("Limpar TODAS as linhas? Esta ação não pode ser desfeita!")) return;
    atualizarLinhas([]);
    showToast("🧹", "Tabela limpa!");
  };

  const avisos = useMemo(() => analisarCompat(linhas), [linhas]);
  const iconesCompat = useMemo(() => avisosPorPeca(avisos), [avisos]);
  const [avisosOcultos] = useAvisosOcultos();

  const montarRelatorio = (): Relatorio | null => {
    if (!dados || linhas.length === 0) {
      showToast("⚠️", "Nenhum dado para exportar!");
      return null;
    }
    const selecionados = linhas.filter((l) => l.selecionado);
    if (selecionados.length === 0) {
      showToast("⚠️", "Selecione pelo menos um item para exportar!");
      return null;
    }
    return {
      titulo: "Orçamento para PC",
      arquivo: "orcamento-pc",
      ia: true,
      data: new Date(),
      blocos: blocosOrcamento(selecionados, dados.orcamentoMaximo || 0),
    };
  };

  // Total = só os itens marcados (R$ 0,00 quando nada está marcado)
  const total = calcularTotalLinhas(linhas.filter((l) => l.selecionado));
  const orcamento = dados?.orcamentoMaximo || 0;
  const sobrou = orcamento - total;
  const passou = total - orcamento;
  const dataLabel = dados?.data ? new Date(dados.data).toLocaleString("pt-BR") : "Sem dados";

  return (
    <AppShell>
      <PageBanner
        eyebrow="Especificação Consolidada"
        title="Detalhes do Orçamento"
        description="Revise cada componente confirmado, valide valores e exporte relatórios profissionais em PDF ou TXT."
        badges={[
          { icon: <BarChart3 className="h-3.5 w-3.5" />, label: "Análise completa" },
          { icon: <FileDown className="h-3.5 w-3.5" />, label: "Exportação PDF e TXT" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Salva com login" },
        ]}
      />

      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <FileText className="h-5 w-5 text-[var(--accent-brand)]" />
            Componentes Confirmados
          </h2>
          <div>
            <span className="pc-badge">{dataLabel}</span>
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
              className="pc-btn pc-btn-outline"
              onClick={() => void navigate({ to: "/" })}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar
            </Button>
          </div>
        </div>

        {!dados || linhas.length === 0 ? (
          <div className="empty-state">
            <Inbox className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
            <h3>Nenhum orçamento encontrado</h3>
            <p>Volte ao início e crie um orçamento primeiro.</p>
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
          <>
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
                    <th>Categoria</th>
                    <th>Marca</th>
                    <th>Modelo/Nome</th>
                    <th>Compatibilidade</th>
                    <th>Garantia</th>
                    <th>Loja</th>
                    <th>Link</th>
                    <th>RGB</th>
                    <th>Cor</th>
                    <th>Qtd</th>
                    <th>Valor R$</th>
                    <th>Prioridade</th>
                    <th>Status</th>
                    <th>Data Compra</th>
                    <th>Compatível?</th>
                    <th>Observações</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l, idx) => (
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
                            atualizarLinhas(
                              linhas.map((r) =>
                                r.id === l.id ? { ...r, selecionado: !r.selecionado } : r,
                              ),
                            )
                          }
                        />
                      </td>
                      <td data-label="Categoria">
                        <div className="campo-detalhe">{l.categoria || "-"}</div>
                      </td>
                      <td data-label="Marca">
                        <div className="campo-detalhe">{l.marca || "-"}</div>
                      </td>
                      <td data-label="Modelo / Nome" data-full="true">
                        <div className="campo-detalhe">{l.modelo || "-"}</div>
                      </td>
                      <td data-label="Compatibilidade">
                        <div className="campo-detalhe">{l.compatibilidade || "-"}</div>
                      </td>
                      <td data-label="Garantia">
                        <div className="campo-detalhe">{l.garantia || "-"}</div>
                      </td>
                      <td data-label="Loja">
                        <div className="campo-detalhe">{l.loja || "-"}</div>
                      </td>
                      <td data-label="Link" data-full="true">
                        {urlValida(l.link) ? (
                          <div className="campo-detalhe campo-detalhe-link">
                            <a
                              href={urlValida(l.link) ?? undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {l.link}
                            </a>
                          </div>
                        ) : (
                          <div className="campo-detalhe">—</div>
                        )}
                      </td>
                      <td data-label="RGB">
                        <div className="campo-detalhe">{l.rgb || "-"}</div>
                      </td>
                      <td data-label="Cor">
                        <div className="campo-detalhe">{l.cor || "-"}</div>
                      </td>
                      <td data-label="Qtd">
                        <div className="campo-detalhe">{l.quantidade || 1}</div>
                      </td>
                      <td data-label="Valor (R$)">
                        <div className="campo-detalhe">R$ {fmt2(Number(l.valor) || 0)}</div>
                      </td>
                      <td data-label="Prioridade">
                        <div className="campo-detalhe">{l.prioridade || "-"}</div>
                      </td>
                      <td data-label="Status">
                        <div className="campo-detalhe">{l.status || "-"}</div>
                      </td>
                      <td data-label="Data da compra">
                        <div className="campo-detalhe">{formatarDataISO(l.dataCompra) || "-"}</div>
                      </td>
                      <td data-label="Compatível?">
                        <div className="campo-detalhe">{l.compativel || "-"}</div>
                      </td>
                      <td data-label="Observações" data-full="true">
                        <div className="campo-detalhe">{l.observacoes || "-"}</div>
                      </td>
                      <td data-label="Ações" data-full="true">
                        <div className="row-actions">
                          <Button
                            variant="ghost"
                            type="button"
                            className="pc-btn pc-btn-danger pc-btn-sm"
                            onClick={() => excluirLinha(l.id)}
                            aria-label="Excluir item"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 border-t border-border pt-5">
              <div className="resumo-grid">
                <div className="resumo-item">
                  <div className="label">
                    <Layers className="h-3.5 w-3.5" /> Componentes
                  </div>
                  <div className="valor">{linhas.length}</div>
                </div>
                <div className="resumo-item">
                  <div className="label">
                    <Target className="h-3.5 w-3.5" /> Orçamento Máximo
                  </div>
                  <div className="valor">
                    {orcamento > 0 ? `R$ ${fmt2(orcamento)}` : "Não definido"}
                  </div>
                </div>
                <div className="resumo-item">
                  <div className="label">
                    <Wallet className="h-3.5 w-3.5" />{" "}
                    {selecionadosCount > 0
                      ? `Total · ${selecionadosCount} selecionado${selecionadosCount > 1 ? "s" : ""}`
                      : "Total · nada selecionado"}
                  </div>
                  <div
                    className={`valor ${orcamento === 0 ? "neutro" : total > orcamento ? "negativo" : total <= orcamento * 0.8 ? "positivo" : "neutro"}`}
                  >
                    R$ {fmt2(total)}
                  </div>
                </div>
                <div className="resumo-item">
                  <div className="label">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Saldo Disponível
                  </div>
                  <div
                    className={`valor ${orcamento === 0 ? "neutro" : sobrou >= 0 ? "positivo" : "negativo"}`}
                  >
                    {orcamento === 0 ? "—" : `R$ ${sobrou >= 0 ? fmt2(sobrou) : "0,00"}`}
                  </div>
                </div>
                <div className="resumo-item">
                  <div className="label">
                    <AlertTriangle className="h-3.5 w-3.5" /> Excedente
                  </div>
                  <div
                    className={`valor ${orcamento === 0 ? "neutro" : passou > 0 ? "negativo" : "positivo"}`}
                  >
                    {orcamento === 0 ? "—" : `R$ ${passou > 0 ? fmt2(passou) : "0,00"}`}
                  </div>
                </div>
              </div>
            </div>

            <CompatPainel avisos={avisos} />

            <div className="mt-5">
              <p className="export-ajuda">
                Exportar os itens marcados: escolha PDF ou TXT, visualize ou baixe.
              </p>
              <ExportBar montar={montarRelatorio} semCopiar />
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}
