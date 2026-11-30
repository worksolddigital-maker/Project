"use client";

import {
  Columns3,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Rows3,
  Sigma,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DataGate, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { EmptyState, Panel } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { ApiClientError, downloadFile } from "@/lib/api/client";
import {
  useCreateSheet,
  useDeleteSheet,
  useSheet,
  useSheets,
  useUpdateSheet,
} from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import {
  columnLetter,
  columnStats,
  displayValue,
  evaluateSheet,
  isError,
  SHEET_LIMITS,
  SHEET_TEMPLATES,
  type Sheet,
  type SheetData,
} from "@/lib/sheets/formula";

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

function TemplatePicker({
  open,
  onClose,
  onPick,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (id: string) => void;
  busy: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nova planilha"
      description="Comece com um modelo ou em branco. Tudo pode ser editado depois."
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {SHEET_TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={busy}
            onClick={() => onPick(t.id)}
            className="focus-ring rounded-xl border border-line bg-white/[0.02] p-3.5 text-left transition-colors hover:border-line-strong hover:bg-white/[0.04]"
            data-testid={`template-${t.id}`}
          >
            <p className="text-sm font-semibold text-fg">{t.name}</p>
            <p className="mt-1 text-xs text-muted">{t.description}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}

function Editor({ sheet }: { sheet: Sheet }) {
  const { mutate } = useUpdateSheet();
  const del = useDeleteSheet();
  const toast = useToast();
  const [name, setName] = useState(sheet.name);
  const [data, setData] = useState<SheetData>(sheet.data);
  const [focused, setFocused] = useState<{ r: number; c: number } | null>(null);
  const [sel, setSel] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [status, setStatus] = useState<
    "saved" | "pending" | "saving" | "error"
  >("saved");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const values = useMemo(() => evaluateSheet(data.rows), [data.rows]);

  // Autosave 0,7 s after the last change; a pending change is sent when leaving the sheet.
  const pending = useRef<{ name: string; data: SheetData } | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    pending.current = { name: name.trim() || "Sem nome", data };
    const t = window.setTimeout(() => {
      const payload = pending.current;
      if (!payload) return;
      pending.current = null;
      setStatus("saving");
      mutate(
        { id: sheet.id, ...payload },
        {
          onSuccess: () => setStatus("saved"),
          onError: () => setStatus("error"),
        },
      );
    }, 700);
    return () => window.clearTimeout(t);
  }, [data, name, mutate, sheet.id]);
  useEffect(
    () => () => {
      if (pending.current) mutate({ id: sheet.id, ...pending.current });
    },
    [mutate, sheet.id],
  );

  const change = (fn: (d: SheetData) => SheetData) => {
    setData((d) => fn(d));
    setStatus("pending");
  };
  const setCell = (r: number, c: number, v: string) =>
    change((d) => ({
      ...d,
      rows: d.rows.map((row, i) =>
        i === r ? row.map((x, j) => (j === c ? v : x)) : row,
      ),
    }));
  const focusCell = (r: number, c: number) =>
    document
      .querySelector<HTMLInputElement>(`[data-cell="${r}-${c}"]`)
      ?.focus();

  const addRow = () =>
    data.rows.length < SHEET_LIMITS.rows &&
    change((d) => ({
      ...d,
      rows: [...d.rows, Array(d.columns.length).fill("")],
    }));
  const addColumn = () =>
    data.columns.length < SHEET_LIMITS.columns &&
    change((d) => ({
      columns: [...d.columns, columnLetter(d.columns.length)],
      rows: d.rows.map((r) => [...r, ""]),
    }));
  const removeRow = (r: number) =>
    data.rows.length > 1 &&
    change((d) => ({ ...d, rows: d.rows.filter((_, i) => i !== r) }));
  const removeColumn = (c: number) =>
    data.columns.length > 1 &&
    change((d) => ({
      columns: d.columns.filter((_, i) => i !== c),
      rows: d.rows.map((row) => row.filter((_, j) => j !== c)),
    }));

  const exportAs = async (format: "csv" | "xlsx") => {
    try {
      await downloadFile(
        `/api/sheets/${sheet.id}/export?format=${format}`,
        `planilha.${format}`,
      );
    } catch (err) {
      toast.error(
        "Não foi possível exportar",
        err instanceof ApiClientError ? err.message : undefined,
      );
    }
  };

  const selRaw = data.rows[sel.r]?.[sel.c] ?? "";
  const statusText = {
    saved: "Salvo",
    pending: "Alterações não salvas…",
    saving: "Salvando…",
    error: "Erro ao salvar",
  }[status];

  return (
    <div className="glass min-w-0 rounded-2xl" data-testid="sheet-editor">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:p-4">
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setStatus("pending");
          }}
          maxLength={60}
          aria-label="Nome da planilha"
          className="h-9 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-base font-semibold text-fg outline-none hover:border-line focus:border-white/25"
          data-testid="sheet-name"
        />
        <span
          className={cn(
            "text-xs",
            status === "error"
              ? "text-neg"
              : status === "saved"
                ? "text-subtle"
                : "text-warn",
          )}
          data-testid="sheet-status"
        >
          {statusText}
        </span>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            icon={<Rows3 className="size-4" />}
            onClick={addRow}
            data-testid="sheet-add-row"
          >
            Linha
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Columns3 className="size-4" />}
            onClick={addColumn}
            data-testid="sheet-add-col"
          >
            Coluna
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Download className="size-4" />}
            onClick={() => exportAs("xlsx")}
          >
            Excel
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Download className="size-4" />}
            onClick={() => exportAs("csv")}
          >
            CSV
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<Trash2 className="size-4" />}
            onClick={() => setConfirmDelete(true)}
            aria-label="Excluir planilha"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-line px-3 py-2 sm:px-4">
        <span
          className="mono w-14 shrink-0 rounded bg-white/[0.06] px-1.5 py-1 text-center text-xs text-muted"
          data-testid="sheet-address"
        >
          {columnLetter(sel.c)}
          {sel.r + 1}
        </span>
        <span className="text-xs text-subtle italic">fx</span>
        <input
          value={selRaw}
          onChange={(e) => setCell(sel.r, sel.c, e.target.value)}
          placeholder="Texto, número ou fórmula: =SOMA(D1:D10)"
          aria-label="Conteúdo da célula selecionada"
          className="h-8 min-w-0 flex-1 rounded-md border border-line bg-white/[0.03] px-2 font-mono text-xs text-fg outline-none focus:border-white/25"
          data-testid="formula-bar"
        />
      </div>

      <div className="max-h-[62vh] overflow-auto" data-lenis-prevent>
        <table
          className="w-max min-w-full border-collapse text-[13px]"
          data-testid="sheet-grid"
        >
          <thead className="sticky top-0 z-10 bg-[#0d1015]">
            <tr>
              <th className="w-10 border-r border-b border-line" />
              {data.columns.map((col, c) => (
                <th
                  key={c}
                  className={cn(
                    "group min-w-[140px] border-r border-b border-line p-0 text-left font-normal",
                    sel.c === c && "bg-white/[0.04]",
                  )}
                >
                  <div className="flex items-center justify-between px-2 pt-1 text-[10px] text-subtle">
                    <span className="mono">{columnLetter(c)}</span>
                    {data.columns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeColumn(c)}
                        className="opacity-0 transition-opacity group-hover:opacity-100 hover:text-neg"
                        aria-label={`Excluir coluna ${columnLetter(c)}`}
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                  <input
                    value={col}
                    onChange={(e) =>
                      change((d) => ({
                        ...d,
                        columns: d.columns.map((x, j) =>
                          j === c ? e.target.value : x,
                        ),
                      }))
                    }
                    aria-label={`Nome da coluna ${columnLetter(c)}`}
                    maxLength={60}
                    className="w-full bg-transparent px-2 pb-1.5 text-xs font-semibold text-fg outline-none"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, r) => (
              <tr key={r} className="group/row">
                <td
                  className={cn(
                    "relative border-r border-b border-line text-center text-[11px] text-subtle",
                    sel.r === r && "bg-white/[0.04] text-muted",
                  )}
                >
                  <span className="group-hover/row:opacity-0">{r + 1}</span>
                  {data.rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(r)}
                      className="absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover/row:opacity-100 hover:text-neg"
                      aria-label={`Excluir linha ${r + 1}`}
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </td>
                {row.map((raw, c) => {
                  const v = values[r]?.[c] ?? "";
                  const isFocused = focused?.r === r && focused?.c === c;
                  return (
                    <td
                      key={c}
                      className={cn(
                        "border-r border-b border-line p-0",
                        sel.r === r &&
                          sel.c === c &&
                          "outline outline-1 -outline-offset-1 outline-pos/60",
                      )}
                    >
                      <input
                        data-cell={`${r}-${c}`}
                        value={isFocused ? raw : displayValue(raw, v)}
                        onFocus={() => {
                          setFocused({ r, c });
                          setSel({ r, c });
                        }}
                        onBlur={() => setFocused(null)}
                        onChange={(e) => setCell(r, c, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === "ArrowDown") {
                            e.preventDefault();
                            if (r + 1 >= data.rows.length && e.key === "Enter")
                              addRow();
                            window.setTimeout(() => focusCell(r + 1, c));
                          } else if (e.key === "ArrowUp" && r > 0) {
                            e.preventDefault();
                            focusCell(r - 1, c);
                          }
                        }}
                        aria-label={`Célula ${columnLetter(c)}${r + 1}`}
                        className={cn(
                          "h-8 w-full min-w-[140px] bg-transparent px-2 outline-none focus:bg-white/[0.05]",
                          typeof v === "number" &&
                            !isFocused &&
                            "num text-right",
                          isError(v) && !isFocused && "text-neg",
                          raw.startsWith("=") &&
                            !isFocused &&
                            !isError(v) &&
                            "text-info",
                        )}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-[#0d1015]">
            <tr>
              <td className="border-r border-t border-line text-center text-subtle">
                <Sigma className="mx-auto size-3.5" />
              </td>
              {data.columns.map((_, c) => {
                const st = columnStats(values, c);
                return (
                  <td
                    key={c}
                    className="num border-r border-t border-line px-2 py-1.5 text-right text-[11px] text-muted"
                    data-testid={`sheet-total-${c}`}
                  >
                    {st ? (
                      <>
                        <span className="font-semibold text-fg">
                          {nf.format(st.sum)}
                        </span>
                        <span className="block text-subtle">
                          média {nf.format(st.avg)}
                        </span>
                      </>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="border-t border-line px-4 py-2.5 text-[11px] text-subtle">
        Fórmulas começam com =. Exemplos:{" "}
        <span className="mono text-muted">=SOMA(D1:D10)</span>,{" "}
        <span className="mono text-muted">=MEDIA(E1:E5)</span>,{" "}
        <span className="mono text-muted">=D1*2</span>,{" "}
        <span className="mono text-muted">=MAX(A1;B1)</span>. A linha Σ soma as
        colunas com números. Enter desce uma linha.
      </p>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir esta planilha?"
        confirmLabel="Excluir"
        description={`"${name}" e todas as anotações dela serão apagadas.`}
        loading={del.isPending}
        onConfirm={async () => {
          pending.current = null;
          await del.mutateAsync(sheet.id);
          setConfirmDelete(false);
          toast.success("Planilha excluída");
        }}
      />
    </div>
  );
}

function SheetEditor({ id }: { id: string }) {
  const q = useSheet(id);
  if (q.isPending) return <div className="skeleton h-96 rounded-2xl" />;
  if (!q.data)
    return (
      <EmptyState
        icon={<FileSpreadsheet className="size-5" />}
        title="Planilha não encontrada"
      />
    );
  return <Editor key={q.data.id} sheet={q.data} />;
}

function SheetsContent() {
  const list = useSheets();
  const create = useCreateSheet();
  const toast = useToast();
  const [picker, setPicker] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const sheets = list.data ?? [];
  const activeId =
    selected && sheets.some((s) => s.id === selected)
      ? selected
      : (sheets[0]?.id ?? null);

  const createFrom = async (templateId: string) => {
    const t = SHEET_TEMPLATES.find((x) => x.id === templateId)!;
    try {
      const sheet = await create.mutateAsync({ name: t.name, data: t.data() });
      setSelected(sheet.id);
      setPicker(false);
    } catch (err) {
      toast.error(
        "Não foi possível criar a planilha",
        err instanceof ApiClientError ? err.message : undefined,
      );
    }
  };

  return (
    <>
      <PageHeader
        title="Planilha de anotações"
        description="Anote operações, monte seu plano e estude ativos numa planilha com fórmulas, totais automáticos e exportação para Excel. Salva sozinha."
        actions={
          <Button
            variant="primary"
            icon={<FilePlus2 className="size-4" />}
            onClick={() => setPicker(true)}
            data-testid="sheet-new"
          >
            Nova planilha
          </Button>
        }
      />
      {list.isPending ? (
        <div className="skeleton h-96 rounded-2xl" />
      ) : sheets.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<FileSpreadsheet className="size-5" />}
            title="Nenhuma planilha ainda"
            description="Escolha um modelo para começar: anotações de operações, plano de trading, estudo de ativo ou em branco."
            action={
              <Button variant="primary" onClick={() => setPicker(true)}>
                Criar planilha
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_1fr]">
          <nav
            className="flex gap-1.5 overflow-x-auto lg:flex-col"
            aria-label="Planilhas"
            data-lenis-prevent
          >
            {sheets.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelected(s.id)}
                aria-current={activeId === s.id ? "page" : undefined}
                className={cn(
                  "focus-ring flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  activeId === s.id
                    ? "border-white/20 bg-white/[0.07] text-fg"
                    : "border-line text-muted hover:text-fg",
                )}
              >
                <FileSpreadsheet className="size-4 shrink-0 text-pos" />
                <span className="truncate">{s.name}</span>
              </button>
            ))}
          </nav>
          {activeId && <SheetEditor key={activeId} id={activeId} />}
        </div>
      )}
      <TemplatePicker
        open={picker}
        onClose={() => setPicker(false)}
        onPick={createFrom}
        busy={create.isPending}
      />
    </>
  );
}

export function SheetView() {
  return (
    <DataGate>
      <SheetsContent />
    </DataGate>
  );
}
