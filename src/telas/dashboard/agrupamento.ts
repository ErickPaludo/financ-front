// com extensão: scripts/testa-agrupamento.ts roda este arquivo direto no Node
import dayjs from "dayjs";

import { dataHoraLocal, emCentavos } from "../../utils/formatacao.ts";
import type { Movimentacao } from "../../models/movimentacoes/GetMovimentacoes";

export type PontoGrafico = {
  rotulo: string;
  entradas: number;
  saidas: number;
};

// no automático: até ~2 meses, um ponto por dia; acima disso, por mês (senão as barras viram fios)
const DIAS_MAXIMOS_POR_DIA = 62;

// Escolha do usuário no Dashboard; "auto" decide pelo tamanho do período
export type Agrupamento = "auto" | "dia" | "mes";

// Rótulos do eixo X do período inteiro (dias ou meses) e o rótulo de
// cada data: o eixo mostra o período todo, não só os dias com movimento.
function eixoDoPeriodo(inicio: string, fim: string, agrupamento: Agrupamento) {
  const porDia =
    agrupamento === "auto"
      ? dayjs(fim).diff(dayjs(inicio), "day") < DIAS_MAXIMOS_POR_DIA
      : agrupamento === "dia";
  const unidade: "day" | "month" = porDia ? "day" : "month";
  // dias de mais de um ano precisam do ano, senão 05/03/2024 e 05/03/2025 viram um ponto só
  const formato = !porDia
    ? "MM/YYYY"
    : dayjs(fim).diff(dayjs(inicio), "year") >= 1
      ? "DD/MM/YY"
      : "DD/MM";
  const rotulos: string[] = [];
  for (
    let d = dayjs(inicio).startOf(unidade);
    !d.isAfter(dayjs(fim), unidade);
    d = d.add(1, unidade)
  )
    rotulos.push(d.format(formato));
  const rotuloDe = (data: string) => dayjs(dataHoraLocal(data)).format(formato);
  return { unidade, rotulos, rotuloDe };
}

// Soma entradas e saídas do período em dias (ou meses), incluindo os vazios com zero.
export function agruparPorPeriodo(
  movimentacoes: Pick<
    Movimentacao,
    "tipo" | "valor" | "dthrMovimentacao"
  >[],
  inicio: string, // FORMATO_DATA_HORA
  fim: string,
  agrupamento: Agrupamento = "auto",
): PontoGrafico[] {
  const { rotulos, rotuloDe } = eixoDoPeriodo(inicio, fim, agrupamento);
  const pontos = new Map<string, PontoGrafico>(
    rotulos.map((rotulo) => [
      rotulo,
      { rotulo, entradas: 0, saidas: 0 },
    ]),
  );

  for (const mov of movimentacoes) {
    const ponto = pontos.get(rotuloDe(mov.dthrMovimentacao));
    if (!ponto) continue; // fora do período
    if (mov.tipo === 0) ponto.entradas += mov.valor;
    else ponto.saidas += mov.valor;
  }
  return [...pontos.values()];
}

export type FatiaCategoria = {
  id: number;
  label: string;
  value: number;
  color: string;
};

// Total do tipo (0 entrada, 1 saída) por categoria, da maior para a menor, na cor da categoria.
// Movimentação com várias categorias conta o valor inteiro em cada uma, como o filtro de categoria
// da tela da conta; por isso a soma das fatias pode passar do total do período.
export function agruparPorCategoria(
  movimentacoes: Pick<Movimentacao, "tipo" | "valor" | "categorias">[],
  tipo: number,
  semCategoria: { nome: string; cor: string },
): FatiaCategoria[] {
  const fatias = new Map<number, FatiaCategoria>();
  for (const mov of movimentacoes) {
    if (mov.tipo !== tipo) continue;
    const categorias = mov.categorias.length
      ? mov.categorias
      : [{ idCategoria: 0, nome: semCategoria.nome, cor: semCategoria.cor }];
    for (const c of categorias) {
      const fatia = fatias.get(c.idCategoria) ?? {
        id: c.idCategoria,
        label: c.nome,
        value: 0,
        color: c.cor || semCategoria.cor,
      };
      fatia.value += mov.valor;
      fatias.set(c.idCategoria, fatia);
    }
  }
  // categoria sem valor no período (ex.: só movimentações de R$ 0) não entra: viraria "0%" na legenda
  return [...fatias.values()]
    .filter((f) => f.value > 0)
    .sort((a, b) => b.value - a.value);
}

// A pizza ao longo do tempo: total de cada categoria (as mesmas de agruparPorCategoria) por dia
// ou mês. Cada ponto é { rotulo, "c<idCategoria>": valor }, para uma série por categoria.
export function agruparCategoriasPorPeriodo(
  movimentacoes: Pick<
    Movimentacao,
    "tipo" | "valor" | "categorias" | "dthrMovimentacao"
  >[],
  tipo: number,
  semCategoria: { nome: string; cor: string },
  inicio: string,
  fim: string,
  agrupamento: Agrupamento = "auto",
) {
  const categorias = agruparPorCategoria(movimentacoes, tipo, semCategoria);
  const { rotulos, rotuloDe } = eixoDoPeriodo(inicio, fim, agrupamento);
  const vazio = () =>
    Object.fromEntries(categorias.map((c) => [`c${c.id}`, 0])) as Record<
      string,
      number
    >;
  const pontos = new Map(
    rotulos.map((rotulo) => [rotulo, { rotulo, ...vazio() }]),
  );

  for (const mov of movimentacoes) {
    const ponto = pontos.get(rotuloDe(mov.dthrMovimentacao)) as
      Record<string, number> | undefined;
    if (mov.tipo !== tipo || !ponto) continue;
    const ids = mov.categorias.length
      ? mov.categorias.map((c) => c.idCategoria)
      : [0];
    // como na pizza: o valor inteiro em cada categoria
    for (const id of ids) if (`c${id}` in ponto) ponto[`c${id}`] += mov.valor;
  }
  return { categorias, pontos: [...pontos.values()] };
}

// "Ignorar categorias" do dashboard: tira só as categorias ignoradas de cada movimentação
// (A e B, ignorando B, fica só A). Sai inteira só a que tinha categoria e ficou sem nenhuma;
// a que já não tinha categoria continua ("Sem categoria").
export function semCategoriasIgnoradas<T extends Pick<Movimentacao, "categorias">>(
  movimentacoes: T[],
  ignoradas: number[],
): T[] {
  if (ignoradas.length === 0) return movimentacoes;
  return movimentacoes.flatMap((mov) => {
    const categorias = mov.categorias.filter(
      (c) => !ignoradas.includes(c.idCategoria),
    );
    if (mov.categorias.length > 0 && categorias.length === 0) return [];
    return [{ ...mov, categorias }];
  });
}

// As que "Ignorar categorias" tira inteiras (ficaram sem nenhuma categoria)
export function escondidasPor<T extends Pick<Movimentacao, "categorias">>(
  movimentacoes: T[],
  ignoradas: number[],
) {
  return movimentacoes.filter(
    (mov) =>
      mov.categorias.length > 0 &&
      mov.categorias.every((c) => ignoradas.includes(c.idCategoria)),
  );
}

// Linha de saldo do "Entradas e saídas": início e fim de cada ponto do eixo (o dia, ou o mês),
// cortados no período do filtro. Os fins são FORMATO_DATA_HORA e comparam como texto.
export function limitesDosPontos(
  inicio: string,
  fim: string,
  agrupamento: Agrupamento = "auto",
) {
  const { unidade, rotulos } = eixoDoPeriodo(inicio, fim, agrupamento);
  return {
    porMes: unidade === "month",
    pontos: rotulos.map((_, i) => {
      const base = dayjs(inicio).startOf(unidade).add(i, unidade);
      const comeco = dataHoraLocal(base);
      const final = dataHoraLocal(base.endOf(unidade));
      return {
        inicio: comeco < inicio ? inicio : comeco,
        fim: final > fim ? fim : final,
      };
    }),
  };
}

const comSinal = ({ tipo, valor }: Pick<Movimentacao, "tipo" | "valor">) =>
  tipo === 0 ? valor : -valor;

// Saldo ao fim de cada ponto somando o histórico inteiro (desde INICIO_HISTORICO) até ele.
// Supõe que a conta começa em zero e não tem movimentação antes de 2000.
export function saldosAcumulados(
  fins: string[],
  movimentacoes: Pick<Movimentacao, "tipo" | "valor" | "dthrMovimentacao">[],
) {
  // uma passada só (fins em ordem): por dia em anos longos, são milhares de pontos
  const ordenadas = movimentacoes
    .map((mov) => ({ data: dataHoraLocal(mov.dthrMovimentacao), valor: comSinal(mov) }))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  let i = 0;
  let saldo = 0;
  return fins.map((fimPonto) => {
    while (i < ordenadas.length && ordenadas[i].data <= fimPonto)
      saldo += ordenadas[i++].valor;
    return saldo;
  });
}

// "Ignorar categorias": cada ponto desconta as escondidas que aconteceram até o fim dele.
// Último passo do saldo: arredonda nos centavos, senão um saldo zerado vira -0,0000001 e o
// gráfico monta o eixo em torno desse resíduo em vez do eixo normal.
export function saldosSemEscondidas(
  fins: string[],
  saldos: (number | null)[],
  escondidas: Pick<Movimentacao, "tipo" | "valor" | "dthrMovimentacao">[],
) {
  return saldos.map((saldo, i) =>
    saldo === null
      ? null
      : emCentavos(
          escondidas
            .filter((mov) => dataHoraLocal(mov.dthrMovimentacao) <= fins[i])
            .reduce((s, mov) => s - comSinal(mov), saldo),
        ),
  );
}
