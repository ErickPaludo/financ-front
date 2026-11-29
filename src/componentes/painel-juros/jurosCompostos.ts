export type UnidadeTaxa = "mes" | "ano";
export type UnidadePeriodo = "dias" | "meses" | "anos";

export type Simulacao = {
  valorInicial: number;
  aporteMensal: number;
  taxa: number; // em %, ex.: 1 = 1%
  unidadeTaxa: UnidadeTaxa;
  periodo: number;
  unidadePeriodo: UnidadePeriodo;
};

export type ResultadoJuros = { investido: number; juros: number; montante: number };

// Mês comercial de 30 dias (convenção das calculadoras de banco).
const MESES: Record<UnidadePeriodo, number> = { dias: 1 / 30, meses: 1, anos: 12 };

// Juros compostos com aporte no fim de cada mês completo; taxa anual vira a mensal equivalente.
export const calcularJuros = (s: Simulacao): ResultadoJuros => {
  const taxa = s.taxa / 100;
  const i = s.unidadeTaxa === "ano" ? (1 + taxa) ** (1 / 12) - 1 : taxa;
  const n = s.periodo * MESES[s.unidadePeriodo];
  const aportes = Math.floor(n + 1e-9); // 1e-9: 360 dias = 12 meses, sem perder o último por arredondamento
  const fator = (1 + i) ** n;
  // cada aporte rende do mês em que entra até o fim do período
  const somaAportes =
    i === 0 ? aportes : (1 + i) ** (n - aportes) * (((1 + i) ** aportes - 1) / i);
  const montante = s.valorInicial * fator + s.aporteMensal * somaAportes;
  const investido = s.valorInicial + s.aporteMensal * aportes;
  return { investido, juros: montante - investido, montante };
};

export type LinhaEvolucao = ResultadoJuros & {
  numero: number; // 1º, 2º... dia/mês/ano do período
  jurosNoPeriodo: number;
};

// shortcut: período maior que isso mostra só as primeiras linhas; agrupar (ex.: dias por mês) se pedirem mais
export const LIMITE_LINHAS = 1200;

// Uma linha por unidade do período (dia, mês ou ano), com o acumulado até o fim dela.
export const evolucaoJuros = (s: Simulacao): LinhaEvolucao[] => {
  const total = Math.min(Math.ceil(s.periodo), LIMITE_LINHAS);
  const linhas: LinhaEvolucao[] = [];
  for (let numero = 1; numero <= total; numero++) {
    // a última linha de um período quebrado (ex.: 2,5 meses) termina no fim dele
    const r = calcularJuros({ ...s, periodo: Math.min(numero, s.periodo) });
    const jurosAntes = linhas.at(-1)?.juros ?? 0;
    linhas.push({ ...r, numero, jurosNoPeriodo: r.juros - jurosAntes });
  }
  return linhas;
};
