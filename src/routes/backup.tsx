import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Clock,
  DatabaseBackup,
  FileJson,
  FileSpreadsheet,
  History,
  Layers,
  NotebookPen,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell, PageBanner, useApp } from "@/components/AppShell";
import { ExportBar, Modal } from "@/components/ExportPreview";
import { Button } from "@/components/ui/button";
import {
  TAMANHO_MAX,
  apagarTudo,
  coletar,
  gerarCSV,
  gravarTudo,
  mesclar,
  montarBackup,
  registrarBackupFeito,
  relatorioBackup,
  validarBackup,
  type BackupValidado,
} from "@/lib/backup";
import { baixarArquivo, dataArquivo, fmtDataHora } from "@/lib/relatorio";
import { EVENTO_DADOS_ALTERADOS, STORAGE_KEYS, ler, storageDisponivel } from "@/lib/storage";

export const Route = createFileRoute("/backup")({
  head: () => ({
    meta: [
      { title: "PC Orçamento · Backup" },
      {
        name: "description",
        content:
          "Exporte, importe e apague seus dados do PC Orçamento. Tudo fica no seu navegador.",
      },
      { property: "og:title", content: "PC Orçamento · Backup" },
    ],
  }),
  component: BackupPage,
});

interface Resumo {
  pecas: number;
  notas: number;
  historico: number;
  ultimo: string | null;
}

function lerResumo(): Resumo {
  const d = coletar();
  return {
    pecas: d.linhas.length,
    notas: d.notas.length,
    historico: d.historico.length,
    ultimo: ler(STORAGE_KEYS.ultimoBackup),
  };
}

function BackupPage() {
  const { showToast } = useApp();
  const [resumo, setResumo] = useState<Resumo>({ pecas: 0, notas: 0, historico: 0, ultimo: null });
  const [storageOk, setStorageOk] = useState(true);
  const [importado, setImportado] = useState<(BackupValidado & { nome: string }) | null>(null);
  const [erroImport, setErroImport] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const [confirmar, setConfirmar] = useState<null | "substituir" | "apagar1" | "apagar2">(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const atualizar = useCallback(() => {
    setResumo(lerResumo());
    setStorageOk(storageDisponivel());
  }, []);

  useEffect(() => {
    atualizar();
    window.addEventListener(EVENTO_DADOS_ALTERADOS, atualizar);
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, atualizar);
  }, [atualizar]);

  const exportarJSON = () => {
    const nome = `pc-orcamento-backup-${dataArquivo()}.json`;
    if (
      baixarArquivo(nome, JSON.stringify(montarBackup(), null, 2), "application/json;charset=utf-8")
    ) {
      registrarBackupFeito();
      atualizar();
      showToast("📦", "Backup completo baixado!");
    } else showToast("❌", "O navegador bloqueou o download.");
  };

  const exportarCSV = () => {
    const d = coletar();
    if (!d.linhas.length) {
      showToast("⚠️", "Não há peças para exportar em CSV.");
      return;
    }
    if (
      baixarArquivo(
        `pc-orcamento-pecas-${dataArquivo()}.csv`,
        gerarCSV(d.linhas),
        "text/csv;charset=utf-8",
        true,
      )
    )
      showToast("📊", "CSV baixado!");
  };

  const lerArquivo = (arquivo: File | undefined) => {
    setErroImport("");
    setImportado(null);
    if (!arquivo) return;
    if (arquivo.size > TAMANHO_MAX) {
      setErroImport("O arquivo é grande demais (máximo de 5 MB).");
      return;
    }
    if (!/\.json$/i.test(arquivo.name) && arquivo.type && !arquivo.type.includes("json")) {
      setErroImport("Escolha o arquivo .json gerado em Exportar JSON.");
      return;
    }
    const leitor = new FileReader();
    leitor.onerror = () => setErroImport("Não foi possível ler o arquivo.");
    leitor.onload = () => {
      try {
        const v = validarBackup(String(leitor.result ?? ""));
        setImportado({ ...v, nome: arquivo.name });
      } catch (e) {
        setErroImport(e instanceof Error ? e.message : "Arquivo inválido.");
      }
    };
    leitor.readAsText(arquivo, "utf-8");
  };

  const aplicarSubstituir = () => {
    if (!importado) return;
    const ok = gravarTudo(importado.dados);
    setConfirmar(null);
    setImportado(null);
    atualizar();
    showToast(
      ok ? "✅" : "⚠️",
      ok
        ? "Dados substituídos pelo backup!"
        : "Parte dos dados não pôde ser salva (armazenamento cheio?).",
    );
  };

  const aplicarMesclar = () => {
    if (!importado) return;
    const r = mesclar(coletar(), importado.dados);
    const ok = gravarTudo(r.dados);
    setImportado(null);
    atualizar();
    const partes = [
      `${r.addPecas} peça(s)`,
      `${r.addHist} orçamento(s) no histórico`,
      r.notaMudou ? "nota juntada" : "nota sem mudança",
    ];
    showToast(
      ok ? "✅" : "⚠️",
      `Mesclado: ${partes.join(", ")}.${r.avisos.length ? ` ${r.avisos.join(" ")}` : ""}`,
    );
  };

  const apagar = () => {
    apagarTudo();
    setConfirmar(null);
    atualizar();
    showToast("🗑️", "Todos os dados deste navegador foram apagados.");
  };

  const semDados = resumo.pecas === 0 && resumo.notas === 0 && resumo.historico === 0;
  const d = importado?.dados;

  return (
    <AppShell narrow>
      <PageBanner
        eyebrow="Seus dados"
        title="Backup"
        description="Guarde uma cópia, leve para outro aparelho ou recomece do zero. Nada sai do seu navegador sem você baixar."
        badges={[
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "100% local" },
          { icon: <FileJson className="h-3.5 w-3.5" />, label: "JSON, PDF, TXT e CSV" },
        ]}
      />

      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <DatabaseBackup className="h-5 w-5 text-[var(--accent-brand)]" />
            Resumo
          </h2>
        </div>
        <div className="resumo-grid bk-resumo">
          <div className="resumo-item">
            <div className="label">
              <Layers className="h-3.5 w-3.5" /> Peças no orçamento
            </div>
            <div className="valor">{resumo.pecas}</div>
          </div>
          <div className="resumo-item">
            <div className="label">
              <NotebookPen className="h-3.5 w-3.5" /> Notas
            </div>
            <div className="valor bk-pequeno">
              {resumo.notas > 0 ? `1 (${resumo.notas} caracteres)` : "0"}
            </div>
          </div>
          <div className="resumo-item">
            <div className="label">
              <History className="h-3.5 w-3.5" /> Itens no histórico
            </div>
            <div className="valor">{resumo.historico}</div>
          </div>
          <div className="resumo-item">
            <div className="label">
              <Clock className="h-3.5 w-3.5" /> Último backup
            </div>
            <div className="valor bk-pequeno">
              {resumo.ultimo ? fmtDataHora(resumo.ultimo) : "Nunca"}
            </div>
          </div>
        </div>
        {!storageOk ? (
          <p className="bk-msg erro" role="alert">
            <AlertTriangle className="h-4 w-4" /> O armazenamento local está bloqueado ou cheio
            neste navegador. Os dados podem não ser salvos. Verifique se não está em modo privado.
          </p>
        ) : semDados ? (
          <p className="bk-msg ok">
            Ainda não há dados salvos. Quando você cadastrar peças, notas ou orçamentos, eles
            aparecem aqui.
          </p>
        ) : null}
      </section>

      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <FileJson className="h-5 w-5 text-[var(--accent-brand)]" />
            Exportar
          </h2>
        </div>
        <p className="mb-3 text-sm leading-relaxed text-muted-foreground">
          <strong>JSON</strong> é o backup completo (peças, histórico, notas, configurações e
          conversa do Atlas) e pode ser importado depois. <strong>PDF</strong> e{" "}
          <strong>TXT</strong> são para ler ou imprimir. <strong>CSV</strong> abre no Excel ou no
          Google Planilhas.
        </p>
        <div className="bk-botoes">
          <Button
            variant="ghost"
            type="button"
            className="pc-btn pc-btn-success"
            onClick={exportarJSON}
          >
            <FileJson className="h-3.5 w-3.5" />
            Exportar JSON (completo)
          </Button>
          <Button
            variant="ghost"
            type="button"
            className="pc-btn pc-btn-outline"
            onClick={exportarCSV}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Exportar CSV (peças)
          </Button>
        </div>
        <ExportBar montar={relatorioBackup} className="mt-3" />
      </section>

      <section className="pc-card">
        <div className="pc-card-header">
          <h2>
            <Upload className="h-5 w-5 text-[var(--accent-brand)]" />
            Importar backup
          </h2>
        </div>
        <div
          className={`bk-drop ${arrastando ? "ativo" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            lerArquivo(e.dataTransfer.files[0]);
          }}
        >
          <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p>Arraste o arquivo .json aqui ou</p>
          <Button
            variant="ghost"
            type="button"
            className="pc-btn pc-btn-primary"
            onClick={() => inputRef.current?.click()}
          >
            Escolher arquivo
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Escolher arquivo de backup"
            onChange={(e) => {
              lerArquivo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        {erroImport && (
          <p className="bk-msg erro" role="alert">
            <AlertTriangle className="h-4 w-4" /> {erroImport}
          </p>
        )}

        {importado && d && (
          <div className="bk-previa" aria-live="polite">
            <h3>Prévia do arquivo</h3>
            <ul>
              <li>
                <strong>Arquivo:</strong> {importado.nome}
              </li>
              <li>
                <strong>Gerado em:</strong>{" "}
                {importado.exportadoEm ? fmtDataHora(importado.exportadoEm) : "data desconhecida"}
              </li>
              <li>
                <strong>Peças:</strong> {d.linhas.length}
              </li>
              <li>
                <strong>Histórico:</strong> {d.historico.length} orçamento(s)
              </li>
              <li>
                <strong>Notas:</strong> {d.notas ? `${d.notas.length} caracteres` : "nenhuma"}
              </li>
              <li>
                <strong>Orçamento máximo:</strong>{" "}
                {d.config.orcamentoMaximo > 0
                  ? d.config.orcamentoMaximo.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })
                  : "não definido"}
              </li>
            </ul>
            {d.linhas.length > 0 && (
              <p className="bk-amostra">
                Primeiras peças:{" "}
                {d.linhas
                  .slice(0, 5)
                  .map((l) => [l.categoria, l.modelo].filter(Boolean).join(" — ") || "sem nome")
                  .join(" · ")}
              </p>
            )}
            {importado.avisos.map((a) => (
              <p className="bk-msg aviso" key={a}>
                {a}
              </p>
            ))}
            <div className="bk-botoes">
              <Button
                variant="ghost"
                type="button"
                className="pc-btn pc-btn-warning"
                onClick={() => setConfirmar("substituir")}
              >
                Substituir tudo
              </Button>
              <Button
                variant="ghost"
                type="button"
                className="pc-btn pc-btn-success"
                onClick={aplicarMesclar}
              >
                Mesclar (sem duplicar)
              </Button>
              <Button
                variant="ghost"
                type="button"
                className="pc-btn pc-btn-outline"
                onClick={() => setImportado(null)}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </section>

      <section className="pc-card bk-perigo">
        <div className="pc-card-header">
          <h2>
            <Trash2 className="h-5 w-5 text-[var(--danger)]" />
            Apagar todos os dados
          </h2>
        </div>
        <p className="export-ajuda">
          Remove peças, histórico, notas, configurações e a conversa do Atlas deste navegador. Não
          dá para desfazer: exporte um backup antes, se quiser guardar.
        </p>
        <Button
          variant="ghost"
          type="button"
          className="pc-btn pc-btn-danger"
          onClick={() => setConfirmar("apagar1")}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Apagar todos os dados
        </Button>
      </section>

      {confirmar === "substituir" && (
        <Modal
          titulo="Substituir todos os dados?"
          onClose={() => setConfirmar(null)}
          rodape={
            <>
              <Button
                variant="ghost"
                className="pc-btn pc-btn-outline"
                onClick={() => setConfirmar(null)}
              >
                Cancelar
              </Button>
              <Button variant="ghost" className="pc-btn pc-btn-warning" onClick={aplicarSubstituir}>
                Sim, substituir
              </Button>
            </>
          }
        >
          <p>
            As peças, o histórico, as notas e as configurações atuais serão trocados pelos do
            arquivo. Essa ação não pode ser desfeita.
          </p>
        </Modal>
      )}
      {confirmar === "apagar1" && (
        <Modal
          titulo="Apagar todos os dados?"
          onClose={() => setConfirmar(null)}
          rodape={
            <>
              <Button
                variant="ghost"
                className="pc-btn pc-btn-outline"
                onClick={() => setConfirmar(null)}
              >
                Cancelar
              </Button>
              <Button
                variant="ghost"
                className="pc-btn pc-btn-danger"
                onClick={() => setConfirmar("apagar2")}
              >
                Continuar
              </Button>
            </>
          }
        >
          <p>
            Isso remove tudo o que o PC Orçamento guardou neste navegador: {resumo.pecas} peça(s),{" "}
            {resumo.historico} orçamento(s) no histórico e as notas.
          </p>
        </Modal>
      )}
      {confirmar === "apagar2" && (
        <Modal
          titulo="Tem certeza absoluta?"
          onClose={() => setConfirmar(null)}
          rodape={
            <>
              <Button
                variant="ghost"
                className="pc-btn pc-btn-outline"
                onClick={() => setConfirmar(null)}
              >
                Não, manter meus dados
              </Button>
              <Button variant="ghost" className="pc-btn pc-btn-danger" onClick={apagar}>
                <Trash2 className="h-3.5 w-3.5" />
                Sim, apagar tudo
              </Button>
            </>
          }
        >
          <p>Última confirmação: depois de apagar não há como recuperar sem um backup.</p>
        </Modal>
      )}
    </AppShell>
  );
}
