"use client";

import { Percent, Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Panel, Segmented } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { useReadyData } from "@/hooks/app-data";
import { ApiClientError } from "@/lib/api/client";
import { useUpdateSettings } from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import { formatMoney, formatPct, parsePercent } from "@/lib/domain/money";
import {
  ALL_PCTS,
  drawdownAfterLosses,
  STAKE_PCT_PRESETS,
  stakeFromPct,
} from "@/lib/domain/percent";
import type { StakeMode } from "@/lib/domain/types";

/** Working with percentages of the bankroll: default stake mode and a reference table. */
export function PercentPanel({
  className,
  ...rest
}: { className?: string } & Record<
  `data-${string}`,
  string | boolean | undefined
>) {
  const { rawSettings: s, portfolio: p } = useReadyData();
  const update = useUpdateSettings();
  const toast = useToast();
  const cur = s.currency;
  const balance = p.balanceCents;
  const [mode, setMode] = useState<StakeMode>(s.stakeMode);
  const [pctText, setPctText] = useState(
    s.stakePct ? String(s.stakePct).replace(".", ",") : "1",
  );
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? ALL_PCTS : [...STAKE_PCT_PRESETS];
  const pct = parsePercent(pctText);
  const dirty =
    mode !== s.stakeMode || (mode === "percentual" && pct !== s.stakePct);

  const save = async () => {
    setError(null);
    if (mode === "percentual" && !(pct && pct > 0 && pct <= 100))
      return setError("Informe uma porcentagem entre 0,1% e 100%.");
    try {
      await update.mutateAsync(
        mode === "percentual"
          ? { stakeMode: mode, stakePct: pct }
          : { stakeMode: mode },
      );
      toast.success(
        "Gestão salva",
        mode === "percentual"
          ? `Novas operações começam com ${formatPct(pct, { digits: 2 })} da banca.`
          : "Novas operações começam com o valor da última.",
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Não foi possível salvar.",
      );
    }
  };

  return (
    <Panel
      className={className}
      title={
        <span className="inline-flex items-center gap-2">
          <Percent className="size-4 text-subtle" /> Gestão por porcentagem
        </span>
      }
      subtitle={`Valores calculados com o saldo atual de ${formatMoney(balance, cur)}`}
      data-testid="percent-panel"
      {...rest}
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-xs font-medium text-muted">
            Valor sugerido em cada nova operação
          </p>
          <Segmented<StakeMode>
            ariaLabel="Modo da entrada"
            className="mt-2 w-full"
            value={mode}
            onChange={setMode}
            options={[
              { value: "fixo", label: "Valor da última" },
              { value: "percentual", label: "% da banca" },
            ]}
          />
          {mode === "percentual" && (
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {STAKE_PCT_PRESETS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={pct === v}
                    onClick={() => setPctText(String(v))}
                    data-testid={`default-pct-${v}`}
                    className={cn(
                      "focus-ring h-8 rounded-lg border px-2.5 text-xs font-semibold",
                      pct === v
                        ? "border-white/25 bg-white/[0.1] text-fg"
                        : "border-line text-muted hover:text-fg",
                    )}
                  >
                    {v}%
                  </button>
                ))}
                <select
                  aria-label="Escolher de 1% a 100%"
                  value={
                    pct && Number.isInteger(pct) && pct <= 100
                      ? String(pct)
                      : ""
                  }
                  onChange={(e) => e.target.value && setPctText(e.target.value)}
                  data-testid="default-pct-select"
                  className="focus-ring h-8 rounded-lg border border-line bg-[#0b0e13] px-2 text-xs text-muted hover:text-fg"
                >
                  <option value="">1% a 100%…</option>
                  {ALL_PCTS.map((n) => (
                    <option key={n} value={n}>
                      {n}%
                    </option>
                  ))}
                </select>
                <div className="w-24">
                  <Input
                    aria-label="Porcentagem da entrada"
                    inputMode="decimal"
                    suffix="%"
                    value={pctText}
                    onChange={(e) => setPctText(e.target.value)}
                    data-testid="default-pct-input"
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">
                {pct && pct > 0 ? (
                  <>
                    Hoje:{" "}
                    <span className="num font-semibold text-fg">
                      {formatMoney(stakeFromPct(balance, pct), cur)}
                    </span>{" "}
                    por operação. O valor acompanha o saldo: sobe quando a banca
                    cresce e diminui depois das perdas.
                  </>
                ) : (
                  "Informe a porcentagem."
                )}
              </p>
              {pct !== null && pct > 5 && (
                <p className="mt-1 text-xs text-warn">
                  Acima de 5% por operação, poucas perdas seguidas já levam uma
                  parte grande da banca.
                </p>
              )}
            </div>
          )}
          {error && (
            <p className="mt-2 text-xs text-neg" role="alert">
              {error}
            </p>
          )}
          <Button
            className="mt-4"
            variant="primary"
            size="sm"
            icon={<Save className="size-4" />}
            disabled={!dirty}
            loading={update.isPending}
            onClick={save}
            data-testid="percent-save"
          >
            Salvar gestão
          </Button>
          <p className="mt-3 text-[11px] leading-relaxed text-subtle">
            A meta e o limite de perda do dia também podem ser em %: use o botão{" "}
            <strong className="text-muted">%</strong> ao lado deles em
            Parâmetros da banca. A base é o saldo no início de cada dia.
          </p>
        </div>

        <div
          className={cn(
            "overflow-x-auto",
            showAll && "max-h-[420px] overflow-y-auto",
          )}
          data-lenis-prevent
        >
          <table
            className="w-full min-w-[340px] text-sm"
            data-testid="percent-table"
          >
            <thead className="text-[11px] tracking-wider text-subtle uppercase">
              <tr className="border-b border-line">
                <th className="py-2 text-left font-medium">% da banca</th>
                <th className="py-2 text-right font-medium">Entrada</th>
                <th className="py-2 text-right font-medium">
                  Após 5 perdas seguidas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((v) => {
                const dd = drawdownAfterLosses(v, 5);
                return (
                  <tr
                    key={v}
                    className={cn(
                      mode === "percentual" && pct === v && "bg-white/[0.04]",
                    )}
                  >
                    <td className="num py-2.5 font-semibold text-fg">{v}%</td>
                    <td className="num py-2.5 text-right text-fg">
                      {formatMoney(stakeFromPct(balance, v), cur)}
                    </td>
                    <td
                      className={cn(
                        "num py-2.5 text-right",
                        dd >= 25
                          ? "text-neg"
                          : dd >= 10
                            ? "text-warn"
                            : "text-muted",
                      )}
                    >
                      −{formatPct(dd)} da banca
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <button
            type="button"
            onClick={() => setShowAll((x) => !x)}
            className="mt-2 text-xs text-info hover:underline"
            data-testid="percent-show-all"
          >
            {showAll ? "Mostrar só as principais" : "Ver todas, de 1% a 100%"}
          </button>
          <p className="mt-2 text-[11px] text-subtle">
            Perdas seguidas acontecem com qualquer estratégia. A coluna mostra
            quanto da banca elas levariam com cada porcentagem.
          </p>
        </div>
      </div>
    </Panel>
  );
}
