import { Button } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { Info, NotebookPen, Save, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppShell, PageBanner, useApp } from "@/components/AppShell";
import { ExportBar } from "@/components/ExportPreview";
import { PedirLogin, useConta } from "@/components/Conta";
import { LIMITE_NOTAS } from "@/lib/orcamento";
import { blocosNota, type Relatorio } from "@/lib/relatorio";
import { EVENTO_DADOS_ALTERADOS, STORAGE_KEYS, ler, remover, salvar } from "@/lib/storage";

export const Route = createFileRoute("/notas")({
  head: () => ({
    meta: [
      { title: "Orçamento PC · Notas" },
      {
        name: "description",
        content:
          "Bloco de notas com salvamento automático para especificações técnicas e ideias da sua build.",
      },
      { property: "og:title", content: "Orçamento PC · Notas" },
      {
        property: "og:description",
        content:
          "Bloco de notas com salvamento automático para especificações técnicas e ideias da sua build.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotasPage,
});

function NotasPage() {
  const { showToast } = useApp();
  const { usuario } = useConta();
  const [texto, setTexto] = useState("");
  const [status, setStatus] = useState("Salvo");
  const [aviso, setAviso] = useState("");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const avisoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const carregar = () => {
      const saved = ler(STORAGE_KEYS.notas);
      setTexto(saved !== null ? saved.slice(0, LIMITE_NOTAS) : "");
    };
    carregar();
    setStatus("Carregado");
    const t = setTimeout(() => setStatus("Salvo"), 900);
    window.addEventListener(EVENTO_DADOS_ALTERADOS, carregar);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EVENTO_DADOS_ALTERADOS, carregar);
    };
  }, []);

  const mostrarAviso = (msg: string) => {
    setAviso(msg);
    if (avisoTimerRef.current) clearTimeout(avisoTimerRef.current);
    avisoTimerRef.current = setTimeout(() => setAviso(""), 3500);
  };

  const gravar = (val: string) => {
    setTexto(val);
    setStatus("Salvando...");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const ok =
        salvar(STORAGE_KEYS.notas, val) && salvar(STORAGE_KEYS.notasData, new Date().toISOString());
      setStatus(ok ? "Salvo" : "Não salvo");
    }, 400);
  };

  const handleChange = (val: string) => {
    if (val.length > LIMITE_NOTAS) {
      gravar(val.slice(0, LIMITE_NOTAS));
      mostrarAviso(`Limite de ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres atingido.`);
      return;
    }
    gravar(val);
  };

  // Ao colar, entra só o que cabe no limite (o resto é descartado com aviso)
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const colado = e.clipboardData.getData("text");
    const inicio = el.selectionStart;
    const fim = el.selectionEnd;
    const livre = LIMITE_NOTAS - (texto.length - (fim - inicio));
    if (colado.length <= livre) return; // cabe: deixa o navegador colar normalmente
    e.preventDefault();
    const parte = colado.slice(0, Math.max(0, livre));
    const novo = texto.slice(0, inicio) + parte + texto.slice(fim);
    gravar(novo);
    requestAnimationFrame(() => {
      const pos = inicio + parte.length;
      areaRef.current?.setSelectionRange(pos, pos);
    });
    mostrarAviso(
      parte.length > 0
        ? `Só ${parte.length.toLocaleString("pt-BR")} caracteres couberam. O restante do texto colado não entrou (limite de ${LIMITE_NOTAS.toLocaleString("pt-BR")}).`
        : `A nota já está no limite de ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres.`,
    );
  };

  const handleBeforeInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const nativo = e.nativeEvent as InputEvent;
    if (
      texto.length >= LIMITE_NOTAS &&
      el.selectionStart === el.selectionEnd &&
      nativo.inputType?.startsWith("insert")
    ) {
      e.preventDefault();
      mostrarAviso(`Limite de ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres atingido.`);
    }
  };

  const montarRelatorio = (): Relatorio | null => {
    if (!texto.trim()) {
      showToast("⚠️", "Não há conteúdo para exportar!");
      return null;
    }
    return {
      titulo: "Minhas notas",
      arquivo: "notas-pc",
      ia: false,
      data: new Date(),
      blocos: blocosNota(texto, ler(STORAGE_KEYS.notasData)),
    };
  };

  const handleExcluir = () => {
    if (!texto.trim()) {
      showToast("⚠️", "A nota já está vazia!");
      return;
    }
    if (
      !window.confirm(
        "Tem certeza que deseja excluir toda a nota?\n\nEsta ação não pode ser desfeita!",
      )
    )
      return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setTexto("");
    remover(STORAGE_KEYS.notas);
    remover(STORAGE_KEYS.notasData);
    setStatus("Excluída");
    showToast("🗑️", "Nota excluída com sucesso!");
  };

  const pct = texto.length / LIMITE_NOTAS;
  const classeContador = texto.length >= LIMITE_NOTAS ? "limite" : pct > 0.9 ? "alerta" : "";

  return (
    <AppShell narrow>
      <PageBanner
        eyebrow="Documentação Técnica"
        title="Bloco de Notas"
        description="Registre especificações, observações de fornecedores e requisitos técnicos com salvamento automático."
        badges={[
          {
            icon: <NotebookPen className="h-3.5 w-3.5" />,
            label: `Até ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres`,
          },
          { icon: <Save className="h-3.5 w-3.5" />, label: "Salvamento automático" },
          { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Salva com login" },
        ]}
      />

      {!usuario ? (
        <PedirLogin titulo="Entre para usar as notas">
          As notas ficam salvas na sua conta, com salvamento automático, e aparecem em qualquer
          aparelho em que você entrar.
        </PedirLogin>
      ) : (
        <>
          <section className="pc-card">
            <div className="nota-header">
              <div className="info">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <NotebookPen className="h-3.5 w-3.5 text-[var(--accent-brand)]" />
                  Notas
                </span>
                <span className={`contador ${classeContador}`} aria-live="polite">
                  {texto.length}/{LIMITE_NOTAS}
                </span>
                <span>{status}</span>
              </div>
              <div className="btn-group-acoes">
                <Button
                  variant="ghost"
                  type="button"
                  className="pc-btn pc-btn-outline-light pc-btn-sm"
                  onClick={handleExcluir}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir
                </Button>
              </div>
            </div>

            <div className="textarea-wrapper">
              <textarea
                ref={areaRef}
                value={texto}
                onChange={(e) => handleChange(e.target.value)}
                onPaste={handlePaste}
                onBeforeInput={handleBeforeInput}
                placeholder={`Digite suas anotações aqui... (máximo ${LIMITE_NOTAS.toLocaleString("pt-BR")} caracteres)`}
                maxLength={LIMITE_NOTAS}
                spellCheck
                aria-label="Suas notas"
                aria-describedby="nota-limite"
                className="pc-textarea"
              />
            </div>
            <p id="nota-limite" className="nota-limite-msg" role="status" aria-live="polite">
              {aviso}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary px-4 py-2.5 text-xs text-muted-foreground">
              <span>Use a barra de rolagem para navegar por textos longos</span>
              <span>Salvo automaticamente na sua conta</span>
            </div>
          </section>

          <section className="pc-card">
            <h2 className="export-titulo">Exportar notas</h2>
            <p className="export-ajuda">
              <Info className="h-3.5 w-3.5" /> O mesmo PDF bonito serve para o orçamento e para as
              notas: aqui ele sai com o título &ldquo;Minhas notas&rdquo;, data e o seu texto
              completo, sem cortes. Escolha PDF ou TXT e visualize ou baixe.
            </p>
            <ExportBar montar={montarRelatorio} />
          </section>
        </>
      )}
    </AppShell>
  );
}
