/**
 * Small, safe spreadsheet engine for the notes sheet. Formulas start with "="
 * and support + - * /, parentheses, cell references (A1), ranges (A1:B5) and
 * SOMA, MEDIA, MIN, MAX, CONT, ABS, ARRED (English names too). Nothing is
 * evaluated with eval(); unknown input becomes an error value.
 */

export type CellValue = number | string;

export const SHEET_LIMITS = { columns: 30, rows: 500, cell: 2000 };

/** "A" -> 0, "Z" -> 25, "AA" -> 26 */
export function columnIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** 0 -> "A", 26 -> "AA" */
export function columnLetter(index: number): string {
  let s = "";
  let n = index + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Reads numbers typed the Brazilian way ("1.234,56", "12,5", "R$ 10", "-3") or with a dot decimal. */
export function parseNumber(raw: string): number | null {
  let s = raw.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!s) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const ERR = {
  syntax: "#ERRO",
  ref: "#REF!",
  div0: "#DIV/0!",
  cycle: "#CICLO",
  name: "#NOME?",
  value: "#VALOR!",
} as const;

export const isError = (v: CellValue) => typeof v === "string" && v.startsWith("#");

class FormulaError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

type Token = { t: "num"; v: number } | { t: "ref"; col: number; row: number } | { t: "name"; v: string } | { t: "op"; v: string };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const num = src.slice(i).match(/^\d+([.,]\d+)?/);
    if (num) {
      out.push({ t: "num", v: Number(num[0].replace(",", ".")) });
      i += num[0].length;
      continue;
    }
    const ref = src.slice(i).match(/^\$?([A-Za-z]{1,3})\$?(\d{1,4})(?![A-Za-z(])/);
    if (ref) {
      out.push({ t: "ref", col: columnIndex(ref[1]), row: Number(ref[2]) - 1 });
      i += ref[0].length;
      continue;
    }
    const name = src.slice(i).match(/^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*/);
    if (name) {
      out.push({ t: "name", v: name[0].toUpperCase() });
      i += name[0].length;
      continue;
    }
    if ("+-*/():;,".includes(c)) {
      out.push({ t: "op", v: c });
      i++;
      continue;
    }
    throw new FormulaError(ERR.syntax);
  }
  return out;
}

const FUNCTIONS: Record<string, (args: number[][]) => number> = {
  SOMA: (a) => a.flat().reduce((x, y) => x + y, 0),
  MEDIA: (a) => {
    const f = a.flat();
    if (!f.length) throw new FormulaError(ERR.div0);
    return f.reduce((x, y) => x + y, 0) / f.length;
  },
  MIN: (a) => (a.flat().length ? Math.min(...a.flat()) : 0),
  MAX: (a) => (a.flat().length ? Math.max(...a.flat()) : 0),
  CONT: (a) => a.flat().length,
  ABS: (a) => Math.abs(a.flat()[0] ?? 0),
  ARRED: (a) => {
    const [x = 0, d = 0] = a.flat();
    const f = 10 ** Math.max(0, Math.min(10, Math.trunc(d)));
    return Math.round(x * f) / f;
  },
};
const ALIASES: Record<string, string> = { SUM: "SOMA", "MÉDIA": "MEDIA", AVERAGE: "MEDIA", COUNT: "CONT", "CONT.NÚM": "CONT", "CONT.NUM": "CONT", ROUND: "ARRED" };

/** Evaluates every cell; formulas see the evaluated values of the cells they reference. */
export function evaluateSheet(cells: string[][]): CellValue[][] {
  const cache = new Map<string, CellValue>();
  const visiting = new Set<string>();

  const cellValue = (row: number, col: number): CellValue => {
    if (row < 0 || col < 0 || row >= cells.length || col >= (cells[row]?.length ?? 0)) return "";
    const key = `${row}:${col}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    if (visiting.has(key)) throw new FormulaError(ERR.cycle);
    const raw = cells[row][col] ?? "";
    let v: CellValue;
    if (raw.startsWith("=")) {
      visiting.add(key);
      try {
        v = evalFormula(raw.slice(1));
      } catch (e) {
        v = e instanceof FormulaError ? e.code : ERR.syntax;
      } finally {
        visiting.delete(key);
      }
    } else {
      v = parseNumber(raw) ?? raw;
    }
    cache.set(key, v);
    return v;
  };

  const numberAt = (row: number, col: number, strict: boolean): number | null => {
    const v = cellValue(row, col);
    if (typeof v === "number") return v;
    if (isError(v)) throw new FormulaError(v);
    if (strict && v !== "") throw new FormulaError(ERR.value);
    return strict ? 0 : null;
  };

  const evalFormula = (src: string): number => {
    const tokens = tokenize(src);
    let pos = 0;
    const peek = () => tokens[pos];
    const isOp = (v: string) => peek()?.t === "op" && (peek() as { v: string }).v === v;
    const expect = (v: string) => {
      if (!isOp(v)) throw new FormulaError(ERR.syntax);
      pos++;
    };

    const expr = (): number => {
      let v = term();
      while (isOp("+") || isOp("-")) {
        const op = (tokens[pos++] as { v: string }).v;
        const r = term();
        v = op === "+" ? v + r : v - r;
      }
      return v;
    };
    const term = (): number => {
      let v = factor();
      while (isOp("*") || isOp("/")) {
        const op = (tokens[pos++] as { v: string }).v;
        const r = factor();
        if (op === "/" && r === 0) throw new FormulaError(ERR.div0);
        v = op === "*" ? v * r : v / r;
      }
      return v;
    };
    /** A function argument: a range (all numbers in it) or one expression. */
    const arg = (): number[] => {
      const a = tokens[pos];
      const b = tokens[pos + 1];
      const c = tokens[pos + 2];
      if (a?.t === "ref" && b?.t === "op" && b.v === ":" && c?.t === "ref") {
        pos += 3;
        const out: number[] = [];
        for (let r = Math.min(a.row, c.row); r <= Math.max(a.row, c.row); r++) {
          for (let k = Math.min(a.col, c.col); k <= Math.max(a.col, c.col); k++) {
            const n = numberAt(r, k, false);
            if (n !== null) out.push(n);
          }
        }
        return out;
      }
      return [expr()];
    };
    const factor = (): number => {
      const tok = tokens[pos];
      if (!tok) throw new FormulaError(ERR.syntax);
      if (tok.t === "op" && tok.v === "-") {
        pos++;
        return -factor();
      }
      if (tok.t === "op" && tok.v === "+") {
        pos++;
        return factor();
      }
      if (tok.t === "num") {
        pos++;
        return tok.v;
      }
      if (tok.t === "ref") {
        pos++;
        if (tok.row >= cells.length || tok.col >= 26 * 27) throw new FormulaError(ERR.ref);
        return numberAt(tok.row, tok.col, true) ?? 0;
      }
      if (tok.t === "op" && tok.v === "(") {
        pos++;
        const v = expr();
        expect(")");
        return v;
      }
      if (tok.t === "name") {
        pos++;
        const fn = FUNCTIONS[ALIASES[tok.v] ?? tok.v];
        if (!fn) throw new FormulaError(ERR.name);
        expect("(");
        const args: number[][] = [];
        if (!isOp(")")) {
          args.push(arg());
          while (isOp(";") || isOp(",")) {
            pos++;
            args.push(arg());
          }
        }
        expect(")");
        return fn(args);
      }
      throw new FormulaError(ERR.syntax);
    };

    const v = expr();
    if (pos !== tokens.length) throw new FormulaError(ERR.syntax);
    if (!Number.isFinite(v)) throw new FormulaError(ERR.value);
    return v;
  };

  return cells.map((row, r) => row.map((_, c) => cellValue(r, c)));
}

const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });

/** How a computed value is shown in the grid. */
export function displayValue(raw: string, value: CellValue): string {
  if (typeof value === "number") return raw.startsWith("=") ? fmt.format(value) : raw;
  return value;
}

/** Column totals for the footer: sum and average of the numeric cells. */
export function columnStats(values: CellValue[][], col: number): { sum: number; avg: number; count: number } | null {
  const nums = values.map((r) => r[col]).filter((v): v is number => typeof v === "number");
  if (!nums.length) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  return { sum, avg: sum / nums.length, count: nums.length };
}

export interface SheetData {
  columns: string[];
  rows: string[][];
}

export interface SheetSummary {
  id: string;
  name: string;
  updatedAt: string;
}

export interface Sheet extends SheetSummary {
  data: SheetData;
  createdAt: string;
}

export const SHEET_TEMPLATES: { id: string; name: string; description: string; data: () => SheetData }[] = [
  {
    id: "operacoes",
    name: "Anotações de operações",
    description: "Data, ativo, entrada, resultado e motivo, com soma automática.",
    data: () => ({ columns: ["Data", "Ativo", "Direção", "Entrada (R$)", "Resultado (R$)", "Motivo da entrada", "Observação"], rows: Array.from({ length: 12 }, () => Array(7).fill("")) }),
  },
  {
    id: "plano",
    name: "Plano de trading",
    description: "Suas regras escritas: ativos, horários, setups, % da banca e limites.",
    data: () => ({
      columns: ["Item", "Minha regra"],
      rows: [
        ["Ativos que opero", ""],
        ["Horários", ""],
        ["Setups aceitos (lugar + vela + confirmação)", ""],
        ["Entrada (% da banca)", ""],
        ["Stop do dia (% da banca)", ""],
        ["Meta do dia (% da banca)", ""],
        ["Pausa depois de quantas perdas seguidas", ""],
        ["Quando não opero", ""],
        ["O que me tira do plano", ""],
      ],
    }),
  },
  {
    id: "estudo",
    name: "Estudo de ativo",
    description: "Níveis, horários e comportamento do ativo que você acompanha.",
    data: () => ({ columns: ["Data", "Ativo", "Suporte", "Resistência", "Tendência (M15/H1)", "Notícias do dia", "O que aconteceu"], rows: Array.from({ length: 10 }, () => Array(7).fill("")) }),
  },
  {
    id: "branco",
    name: "Em branco",
    description: "Colunas A a F para usar como quiser.",
    data: () => ({ columns: ["A", "B", "C", "D", "E", "F"], rows: Array.from({ length: 20 }, () => Array(6).fill("")) }),
  },
];
