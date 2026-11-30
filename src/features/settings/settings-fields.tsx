"use client";

import { Save } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useReadyData } from "@/hooks/app-data";
import { ApiClientError } from "@/lib/api/client";
import { useUpdateSettings } from "@/lib/api/hooks";
import { cn } from "@/lib/cn";
import {
  centsToInput,
  currencySymbol,
  formatMoney,
  parseMoneyToCents,
  parsePercent,
} from "@/lib/domain/money";
import type { UserSettings } from "@/lib/domain/types";
import { fieldErrors, settingsUpdateSchema } from "@/lib/validation/schemas";

type Kind = "money" | "pct" | "int";

export type SettingKey =
  | "initialCapitalCents"
  | "defaultPayoutPct"
  | "maxStakeCents"
  | "riskPerTradePct"
  | "dailyLossLimitCents"
  | "dailyProfitGoalCents"
  | "weeklyProfitGoalCents"
  | "monthlyProfitGoalCents"
  | "maxTradesPerDay"
  | "maxConsecutiveLosses"
  | "maxDrawdownPct"
  | "maxDailyExposurePct";

const DEFS: Record<
  SettingKey,
  {
    label: string;
    kind: Kind;
    required?: boolean;
    hint?: string;
    placeholder?: string;
  }
> = {
  initialCapitalCents: {
    label: "Capital inicial",
    kind: "money",
    required: true,
    hint: "Valor com que a conta começou.",
  },
  defaultPayoutPct: {
    label: "Payout padrão",
    kind: "pct",
    required: true,
    hint: "Sugerido ao registrar novas operações.",
  },
  maxStakeCents: {
    label: "Valor máximo por operação",
    kind: "money",
    hint: "Alerta quando uma operação exceder.",
  },
  riskPerTradePct: {
    label: "Risco por operação",
    kind: "pct",
    hint: "Percentual máximo do saldo por operação.",
  },
  dailyLossLimitCents: {
    label: "Limite diário de perda",
    kind: "money",
    hint: "Alerta ao atingir 80% e 100%.",
  },
  dailyProfitGoalCents: { label: "Meta diária de lucro", kind: "money" },
  weeklyProfitGoalCents: { label: "Meta semanal de lucro", kind: "money" },
  monthlyProfitGoalCents: { label: "Meta mensal de lucro", kind: "money" },
  maxTradesPerDay: { label: "Máximo de operações por dia", kind: "int" },
  maxConsecutiveLosses: {
    label: "Máximo de perdas consecutivas",
    kind: "int",
    hint: "Contadas dentro do mesmo dia.",
  },
  maxDrawdownPct: {
    label: "Drawdown máximo tolerado",
    kind: "pct",
    hint: "Queda a partir do pico de resultado.",
  },
  maxDailyExposurePct: {
    label: "Exposição diária máxima",
    kind: "pct",
    hint: "Total investido no dia ÷ saldo inicial do dia.",
  },
};

/** Limits that can also be set as a percentage of the balance at the start of the day. */
const PERCENT_OF: Partial<
  Record<SettingKey, "dailyLossLimitPct" | "dailyProfitGoalPct">
> = {
  dailyLossLimitCents: "dailyLossLimitPct",
  dailyProfitGoalCents: "dailyProfitGoalPct",
};
type Unit = "money" | "pct";

function toInput(kind: Kind, v: number | null): string {
  if (v === null || v === undefined) return "";
  if (kind === "money") return centsToInput(v);
  return String(v).replace(".", ",");
}

function fromInput(
  kind: Kind,
  raw: string,
): { value: number | null; error?: string } {
  const s = raw.trim();
  if (!s) return { value: null };
  if (kind === "money") {
    const c = parseMoneyToCents(s);
    return c === null
      ? { value: null, error: "Valor inválido." }
      : { value: c };
  }
  const n = parsePercent(s);
  if (n === null) return { value: null, error: "Número inválido." };
  if (kind === "int" && !Number.isInteger(n))
    return { value: null, error: "Use um número inteiro." };
  return { value: n };
}

export function SettingsFieldsForm({
  keys,
  columns = 2,
  submitLabel = "Salvar parâmetros",
  testId,
}: {
  keys: SettingKey[];
  columns?: 1 | 2 | 3;
  submitLabel?: string;
  testId?: string;
}) {
  // The raw settings: limits saved as % stay in %, not converted to money.
  const { rawSettings: settings, portfolio } = useReadyData();
  const update = useUpdateSettings();
  const toast = useToast();
  const keysKey = keys.join("|");
  const initialUnits = useMemo(
    () =>
      Object.fromEntries(
        keys.map((k) => [
          k,
          PERCENT_OF[k] && settings[PERCENT_OF[k]] !== null ? "pct" : "money",
        ]),
      ) as Record<string, Unit>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keysKey, settings],
  );
  const initial = useMemo(
    () =>
      Object.fromEntries(
        keys.map((k) => {
          const pk = PERCENT_OF[k];
          return [
            k,
            pk && initialUnits[k] === "pct"
              ? toInput("pct", settings[pk])
              : toInput(DEFS[k].kind, settings[k] as number | null),
          ];
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [keysKey, settings, initialUnits],
  );
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [units, setUnits] = useState<Record<string, Unit>>(initialUnits);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [prevInitial, setPrevInitial] = useState(initial);
  if (prevInitial !== initial) {
    // Saved settings changed (here or on another page): reflect them in the form.
    setPrevInitial(initial);
    setValues(initial);
    setUnits(initialUnits);
  }

  const dirty = keys.some(
    (k) => values[k] !== initial[k] || units[k] !== initialUnits[k],
  );
  const base = Math.max(0, portfolio.todayStartBalanceCents);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const patch: Partial<UserSettings> = {};
    const errs: Record<string, string> = {};
    for (const k of keys) {
      const def = DEFS[k];
      const pk = PERCENT_OF[k];
      const asPct = !!pk && units[k] === "pct";
      const { value, error } = fromInput(
        asPct ? "pct" : def.kind,
        values[k] ?? "",
      );
      if (error) errs[k] = error;
      else if (value === null && def.required) errs[k] = "Campo obrigatório.";
      else if (pk) {
        // Only one of the two is kept: the money value or the percentage.
        (patch as Record<string, number | null>)[k] = asPct ? null : value;
        (patch as Record<string, number | null>)[pk] = asPct ? value : null;
      } else (patch as Record<string, number | null>)[k] = value;
    }
    if (Object.keys(errs).length) return setErrors(errs);
    const parsed = settingsUpdateSchema.safeParse(patch);
    if (!parsed.success) {
      const fe = fieldErrors(parsed.error);
      for (const k of keys) {
        const pk = PERCENT_OF[k];
        if (pk && fe[pk]) fe[k] = fe[pk];
      }
      return setErrors(fe);
    }
    setErrors({});
    try {
      await update.mutateAsync(parsed.data);
      toast.success(
        "Parâmetros salvos",
        "Indicadores e alertas foram recalculados.",
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message);
        setErrors(err.fields);
      } else setFormError("Não foi possível salvar.");
    }
  };

  const sym = currencySymbol(settings.currency);

  return (
    <form onSubmit={submit} noValidate data-testid={testId}>
      <FormError message={formError} />
      <div
        className={cn(
          "grid gap-4",
          columns === 2 && "sm:grid-cols-2",
          columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {keys.map((k) => {
          const def = DEFS[k];
          const pk = PERCENT_OF[k];
          const asPct = !!pk && units[k] === "pct";
          const kind: Kind = asPct ? "pct" : def.kind;
          let hint = def.hint;
          if (asPct) {
            const pct = parsePercent(values[k] ?? "");
            hint =
              pct && base > 0
                ? `= ${formatMoney(Math.round((base * pct) / 100), settings.currency)} hoje (${pct.toString().replace(".", ",")}% de ${formatMoney(base, settings.currency)}, saldo no início do dia)`
                : "Percentual do saldo no início de cada dia.";
          }
          return (
            <Field
              key={k}
              label={def.label}
              error={errors[k]}
              hint={hint}
              optional={!def.required}
            >
              {(id, d) => (
                <div className="flex gap-1.5">
                  <div className="min-w-0 flex-1">
                    <Input
                      id={id}
                      aria-describedby={d}
                      name={k}
                      inputMode={kind === "int" ? "numeric" : "decimal"}
                      prefix={kind === "money" ? sym : undefined}
                      suffix={kind === "pct" ? "%" : undefined}
                      value={values[k] ?? ""}
                      placeholder={def.required ? "0" : "Sem limite"}
                      onChange={(e) => {
                        setValues((v) => ({ ...v, [k]: e.target.value }));
                        if (errors[k]) setErrors((x) => ({ ...x, [k]: "" }));
                      }}
                      invalid={!!errors[k]}
                    />
                  </div>
                  {pk && (
                    <div
                      className="flex shrink-0 rounded-lg border border-line p-0.5"
                      role="group"
                      aria-label={`${def.label}: unidade`}
                    >
                      {(["money", "pct"] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          aria-pressed={units[k] === u}
                          data-testid={`${k}-unit-${u}`}
                          onClick={() => {
                            if (units[k] === u) return;
                            setUnits((x) => ({ ...x, [k]: u }));
                            setValues((v) => ({ ...v, [k]: "" }));
                          }}
                          className={cn(
                            "focus-ring rounded-md px-2 text-xs font-medium transition-colors",
                            units[k] === u
                              ? "bg-white/[0.1] text-fg"
                              : "text-subtle hover:text-fg",
                          )}
                        >
                          {u === "money" ? sym : "%"}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Field>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-end gap-3">
        {dirty && (
          <span className="text-xs text-warn">Alterações não salvas</span>
        )}
        <Button
          type="submit"
          variant="primary"
          loading={update.isPending}
          disabled={!dirty}
          icon={<Save className="size-4" />}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
