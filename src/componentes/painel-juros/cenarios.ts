import { normalizarNome } from "../../utils/formatacao.ts";
import type { UnidadePeriodo, UnidadeTaxa } from "./jurosCompostos.ts";

// Campos como estão no painel (taxa e período em texto, como o usuário digitou).
export type Cenario = {
  nome: string;
  valorInicial: number;
  aporteMensal: number;
  taxa: string;
  unidadeTaxa: UnidadeTaxa;
  periodo: string;
  unidadePeriodo: UnidadePeriodo;
  // conta cujo saldo atual vira o valor inicial ao abrir; valorInicial fica de reserva se ela sumir
  idConta?: number | null;
};

export const CHAVE_CENARIOS = "cenariosJuros";

const ehCenario = (c: unknown): c is Cenario => {
  const x = c as Record<string, unknown>;
  return (
    !!x &&
    typeof x.nome === "string" &&
    x.nome.trim() !== "" &&
    typeof x.valorInicial === "number" &&
    typeof x.aporteMensal === "number" &&
    typeof x.taxa === "string" &&
    typeof x.periodo === "string" &&
    (x.unidadeTaxa === "mes" || x.unidadeTaxa === "ano") &&
    ["dias", "meses", "anos"].includes(x.unidadePeriodo as string) &&
    (x.idConta == null || typeof x.idConta === "number")
  );
};

// JSON do localStorage (pode vir editado ou corrompido): só os cenários válidos.
// Genérica: também lê os cenários de filtros do Dashboard.
export const lerLista = <T>(
  bruto: string | null,
  valido: (x: unknown) => x is T,
): T[] => {
  try {
    const lista: unknown = JSON.parse(bruto ?? "[]");
    return Array.isArray(lista) ? lista.filter(valido) : [];
  } catch {
    return [];
  }
};

export const lerCenarios = (bruto: string | null) => lerLista(bruto, ehCenario);

const mesmoNome = (a: string, b: string) =>
  normalizarNome(a) === normalizarNome(b);

// Mesmo nome (sem acento/maiúscula) substitui o antigo no lugar dele; nome novo vai para o fim.
// Genéricas: também servem aos cenários de filtros do Dashboard.
export const comCenario = <T extends { nome: string }>(
  lista: T[],
  cenario: T,
): T[] => {
  const novo = { ...cenario, nome: cenario.nome.trim() };
  return lista.some((c) => mesmoNome(c.nome, novo.nome))
    ? lista.map((c) => (mesmoNome(c.nome, novo.nome) ? novo : c))
    : [...lista, novo];
};

export const semCenario = <T extends { nome: string }>(
  lista: T[],
  nome: string,
) => lista.filter((c) => !mesmoNome(c.nome, nome));
