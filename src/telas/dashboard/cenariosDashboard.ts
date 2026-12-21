import dayjs from "dayjs";
import {
  atalhosPeriodo,
  mesmoPeriodo,
} from "../movimentacoes/filtro-periodo/periodo.ts";
import {
  STATUS,
  TIPOS,
  type FiltrosMovimentacao,
} from "../movimentacoes/filtrosUrl.ts";
import { lerLista } from "../../componentes/painel-juros/cenarios.ts";

// Filtros do Dashboard salvos com um nome (pedido do usuário), por conta: as categorias são da conta.
// Período de atalho ("Este mês") fica pelo nome do atalho, para acompanhar a data de hoje;
// qualquer outro fica com as datas fixas.
export type CenarioDashboard = {
  nome: string;
  periodo: { atalho: string } | { inicio: string; fim: string };
  categorias: number[];
  status: FiltrosMovimentacao["status"];
  tipo: FiltrosMovimentacao["tipo"];
  ignoradas: number[];
  inteiras?: number[]; // ignoradas que escondem a movimentação toda (cenários antigos não têm)
};

export const chaveCenariosDashboard = (idConta: number) =>
  `cenariosDashboard:${idConta}`;

const DATA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const ehIds = (x: unknown) => Array.isArray(x) && x.every(Number.isInteger);

const ehPeriodo = (p: unknown) => {
  const x = p as Record<string, unknown> | null;
  if (!x) return false;
  if (typeof x.atalho === "string")
    return atalhosPeriodo().some((a) => a.rotulo === x.atalho);
  return (
    typeof x.inicio === "string" &&
    typeof x.fim === "string" &&
    DATA.test(x.inicio) &&
    DATA.test(x.fim) &&
    x.inicio <= x.fim
  );
};

const ehCenario = (c: unknown): c is CenarioDashboard => {
  const x = c as Record<string, unknown> | null;
  return (
    !!x &&
    typeof x.nome === "string" &&
    x.nome.trim() !== "" &&
    ehPeriodo(x.periodo) &&
    ehIds(x.categorias) &&
    ehIds(x.ignoradas) &&
    (x.inteiras === undefined || ehIds(x.inteiras)) &&
    (STATUS as readonly unknown[]).includes(x.status) &&
    (TIPOS as readonly unknown[]).includes(x.tipo)
  );
};

// JSON do localStorage (pode vir editado ou corrompido): só os cenários válidos.
export const lerCenariosDashboard = (bruto: string | null) =>
  lerLista(bruto, ehCenario);

export const cenarioDosFiltros = (
  nome: string,
  filtros: FiltrosMovimentacao,
  ignoradas: number[],
  inteiras: number[] = [],
  hoje = dayjs(),
): CenarioDashboard => {
  const atalho = atalhosPeriodo(hoje).find((a) =>
    mesmoPeriodo(a.periodo, filtros),
  );
  return {
    nome: nome.trim(),
    periodo: atalho
      ? { atalho: atalho.rotulo }
      : { inicio: filtros.inicio, fim: filtros.fim },
    categorias: filtros.categorias,
    status: filtros.status,
    tipo: filtros.tipo,
    ignoradas,
    inteiras,
  };
};

export const filtrosDoCenario = (
  c: CenarioDashboard,
  hoje = dayjs(),
): FiltrosMovimentacao => {
  const periodo =
    "atalho" in c.periodo
      ? atalhosPeriodo(hoje).find(
          (a) => a.rotulo === (c.periodo as { atalho: string }).atalho,
        )!.periodo
      : c.periodo;
  return {
    inicio: periodo.inicio,
    fim: periodo.fim,
    categorias: c.categorias,
    status: c.status,
    tipo: c.tipo,
  };
};

const mesmosIds = (a: number[], b: number[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

// o cenário que está aplicado agora (derivado: mexer em qualquer filtro tira a seleção)
export const cenarioAplicado = (
  lista: CenarioDashboard[],
  filtros: FiltrosMovimentacao,
  ignoradas: number[],
  inteiras: number[] = [],
  hoje = dayjs(),
) =>
  lista.find((c) => {
    const f = filtrosDoCenario(c, hoje);
    return (
      mesmoPeriodo(f, filtros) &&
      f.status === filtros.status &&
      f.tipo === filtros.tipo &&
      mesmosIds(f.categorias, filtros.categorias) &&
      mesmosIds(c.ignoradas, ignoradas) &&
      mesmosIds(c.inteiras ?? [], inteiras)
    );
  });
