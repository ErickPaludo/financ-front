// Contas por trás das respostas do Wall. Lógica pura, com extensão: scripts/testa-respostas-wall.ts roda direto no Node.
import dayjs, { type Dayjs } from "dayjs";

import type { Movimentacao } from "../../models/movimentacoes/GetMovimentacoes.ts";
import type { FiltrosMovimentacao } from "../../telas/movimentacoes/filtrosUrl.ts";
import {
  agruparPorCategoria,
  agruparPorPeriodo,
} from "../../telas/dashboard/agrupamento.ts";
import {
  dataHoraLocal,
  emCentavos,
  normalizarNome,
} from "../../utils/formatacao.ts";

// pesquisa de perguntas: todas as palavras, em qualquer ordem, sem acento nem maiúscula
export const combinaBusca = (texto: string, busca: string) =>
  normalizarNome(busca)
    .split(/\s+/)
    .every((palavra) => normalizarNome(texto).includes(palavra));

export type Mov = Pick<
  Movimentacao,
  | "id"
  | "tipo"
  | "valor"
  | "categorias"
  | "concluido"
  | "titulo"
  | "dthrMovimentacao"
>;
export type Periodo = Pick<FiltrosMovimentacao, "inicio" | "fim">;

const SEM_CATEGORIA = { nome: "Sem categoria", cor: "" };
const dataDe = (m: Pick<Mov, "dthrMovimentacao">) => dayjs(m.dthrMovimentacao);
const soma = (movs: Mov[], tipo: number) =>
  emCentavos(movs.reduce((s, m) => s + (m.tipo === tipo ? m.valor : 0), 0));

export const periodo = (inicio: Dayjs, fim: Dayjs): Periodo => ({
  inicio: dataHoraLocal(inicio),
  fim: dataHoraLocal(fim),
});

// os `meses` meses completos antes do atual (mês passado = 1); `pular` meses antes disso ficam de fora
export const mesesAnteriores = (
  meses: number,
  hoje: Dayjs = dayjs(),
  pular = 0,
): Periodo =>
  periodo(
    hoje.subtract(meses + pular, "month").startOf("month"),
    hoje.subtract(1 + pular, "month").endOf("month"),
  );

export const totais = (movs: Mov[]) => {
  const entradas = soma(movs, 0);
  const saidas = soma(movs, 1);
  return { entradas, saidas, sobra: emCentavos(entradas - saidas) };
};

// mesma conta das roscas do Dashboard: valor inteiro em cada categoria, % sobre o total real das saídas
// `tipo`: 1 saídas (padrão), 0 entradas ("Quanto entrou no mês?")
export function gastosPorCategoria(movs: Mov[], tipo = 1) {
  const total = soma(movs, tipo);
  return {
    total,
    categorias: agruparPorCategoria(movs, tipo, SEM_CATEGORIA).map((f) => ({
      id: f.id,
      nome: f.label,
      cor: f.color,
      valor: emCentavos(f.value),
      porcentagem: total ? Math.round((f.value / total) * 100) : 0,
    })),
  };
}

// total do tipo (1 saída, 0 entrada) dividido pelo número de meses (mês sem movimento conta como zero)
export function mediaMensal(movs: Mov[], meses: number, tipo = 1) {
  const total = soma(movs, tipo);
  return { total, media: emCentavos(total / meses) };
}

// gasto do mês atual até hoje contra a média dos meses anteriores até o mesmo dia do mês
export function ritmoDoMes(
  mesAtual: Mov[],
  anteriores: Mov[],
  meses: number,
  hoje: Dayjs = dayjs(),
) {
  const gasto = soma(mesAtual, 1);
  const media = emCentavos(
    soma(
      anteriores.filter((m) => dataDe(m).date() <= hoje.date()),
      1,
    ) / meses,
  );
  return {
    gasto,
    media,
    diferenca: media ? Math.round((gasto / media - 1) * 100) : null,
  };
}

// cada categoria no mês passado contra a média mensal dela nos `meses` anteriores; maior alta primeiro
export function variacaoCategorias(
  mesPassado: Mov[],
  anteriores: Mov[],
  meses: number,
) {
  const atual = new Map(
    agruparPorCategoria(mesPassado, 1, SEM_CATEGORIA).map((f) => [f.id, f]),
  );
  const antes = new Map(
    agruparPorCategoria(anteriores, 1, SEM_CATEGORIA).map((f) => [f.id, f]),
  );
  return [...new Set([...atual.keys(), ...antes.keys()])]
    .map((id) => {
      const valor = atual.get(id)?.value ?? 0;
      const media = (antes.get(id)?.value ?? 0) / meses;
      const fatia = (atual.get(id) ?? antes.get(id))!;
      return {
        id,
        nome: fatia.label,
        cor: fatia.color,
        atual: emCentavos(valor),
        media: emCentavos(media),
        diferenca: emCentavos(valor - media),
      };
    })
    .sort((a, b) => b.diferenca - a.diferenca);
}

export const maioresGastos = (movs: Mov[], quantos = 5) =>
  movs
    .filter((m) => m.tipo === 1)
    .sort((a, b) => b.valor - a.valor)
    .slice(0, quantos);

const porData = (a: Mov, b: Mov) => dataDe(a).valueOf() - dataDe(b).valueOf();

// pendentes em ordem de data, com o saldo depois de cada uma
export function proximosVencimentos(pendentes: Mov[], saldoAtual: number) {
  let saldo = saldoAtual;
  const itens = [...pendentes].sort(porData).map((mov) => {
    saldo = emCentavos(saldo + (mov.tipo === 0 ? mov.valor : -mov.valor));
    return { mov, saldoDepois: saldo };
  });
  return { itens, primeiroNegativo: itens.find((i) => i.saldoDepois < 0) };
}

export const atrasadas = (pendentes: Mov[], agora: Dayjs = dayjs()) =>
  pendentes.filter((m) => dataDe(m).isBefore(agora)).sort(porData);

export function sobraPorMes(movs: Mov[], p: Periodo) {
  const meses = agruparPorPeriodo(movs, p.inicio, p.fim, "mes").map((m) => ({
    rotulo: m.rotulo,
    sobra: emCentavos(m.entradas - m.saidas),
  }));
  const ordenados = [...meses].sort((a, b) => b.sobra - a.sobra);
  return {
    meses,
    melhor: ordenados[0],
    pior: ordenados[ordenados.length - 1],
    media: emCentavos(
      meses.reduce((s, m) => s + m.sobra, 0) / (meses.length || 1),
    ),
  };
}

// saldo previsto para o fim do mês dividido pelos dias que faltam, hoje incluído
export function gastoPorDia(saldoFimDoMes: number, hoje: Dayjs = dayjs()) {
  const dias = hoje.daysInMonth() - hoje.date() + 1;
  return { dias, valor: emCentavos(Math.max(0, saldoFimDoMes) / dias) };
}

// total, quantidade e primeira data das saídas; com `titulo`, só as que o contêm (sem acento e maiúscula), como a busca da tela
export function totalGuardado(movs: Mov[], titulo?: string) {
  const saidas = movs.filter(
    (m) =>
      m.tipo === 1 &&
      (titulo === undefined ||
        normalizarNome(m.titulo).includes(normalizarNome(titulo))),
  );
  return {
    total: soma(saidas, 1),
    quantidade: saidas.length,
    desde: saidas.length ? dataDe([...saidas].sort(porData)[0]) : null,
  };
}

// saídas com o mesmo título (sem acento, maiúscula e espaços) em pelo menos `minimo` meses diferentes
export function gastosRecorrentes(movs: Mov[], minimo = 3) {
  const grupos = new Map<string, Mov[]>();
  for (const m of movs.filter((m) => m.tipo === 1)) {
    const chave = normalizarNome(m.titulo);
    grupos.set(chave, [...(grupos.get(chave) ?? []), m]);
  }
  return [...grupos.values()]
    .map((lista) => ({
      titulo: lista[0].titulo,
      meses: new Set(lista.map((m) => dataDe(m).format("YYYY-MM"))).size,
      media: emCentavos(lista.reduce((s, m) => s + m.valor, 0) / lista.length),
    }))
    .filter((r) => r.meses >= minimo)
    .sort((a, b) => b.media - a.media);
}

// mesmo tipo, valor e título, com até `dias` dias de diferença: provável lançamento repetido
export function possiveisDuplicadas(movs: Mov[], dias = 3) {
  const ordenadas = [...movs].sort(porData);
  const pares: [Mov, Mov][] = [];
  ordenadas.forEach((a, i) => {
    for (const b of ordenadas.slice(i + 1)) {
      if (dataDe(b).diff(dataDe(a), "day", true) > dias) break;
      if (
        a.tipo === b.tipo &&
        emCentavos(a.valor) === emCentavos(b.valor) &&
        normalizarNome(a.titulo) === normalizarNome(b.titulo)
      )
        pares.push([a, b]);
    }
  });
  return pares;
}

export function resumoPendentes(movs: Mov[], saldoAtual: number) {
  const pendentes = movs.filter((m) => !m.concluido);
  const { entradas, saidas } = totais(pendentes);
  return {
    quantidade: pendentes.length,
    qtdEntradas: pendentes.filter((m) => m.tipo === 0).length,
    qtdSaidas: pendentes.filter((m) => m.tipo === 1).length,
    entradas,
    saidas,
    saldoPrevisto: emCentavos(saldoAtual + entradas - saidas),
  };
}

// Todas as contas ativas, inclusive as que não somam no saldo da tela inicial (pedido do usuário)
export function somaDasContas(
  contas: {
    status: number;
    saldoAtual: number;
    saldoProjetado: number;
    entradaPendente: number;
    saidaPendente: number;
  }[],
) {
  const ativas = contas.filter((c) => c.status === 0);
  const somar = (
    campo:
      "saldoAtual" | "saldoProjetado" | "entradaPendente" | "saidaPendente",
  ) => emCentavos(ativas.reduce((s, c) => s + c[campo], 0));
  return {
    quantidade: ativas.length,
    saldo: somar("saldoAtual"),
    projetado: somar("saldoProjetado"),
    aReceber: somar("entradaPendente"),
    aPagar: somar("saidaPendente"),
  };
}

// saídas de cada mês do período (meses sem gasto = 0), o maior e o menor
export function gastoPorMes(movs: Mov[], p: Periodo) {
  const meses = agruparPorPeriodo(movs, p.inicio, p.fim, "mes").map((m) => ({
    rotulo: m.rotulo,
    valor: emCentavos(m.saidas),
  }));
  const ordenados = [...meses].sort((a, b) => b.valor - a.valor);
  return { meses, maior: ordenados[0], menor: ordenados[ordenados.length - 1] };
}

const DIAS_DA_SEMANA = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

// saídas somadas por dia da semana, de domingo a sábado
export function gastoPorDiaDaSemana(movs: Mov[]) {
  const somas = DIAS_DA_SEMANA.map(() => 0);
  for (const m of movs) if (m.tipo === 1) somas[dataDe(m).day()] += m.valor;
  return DIAS_DA_SEMANA.map((nome, i) => ({
    nome,
    valor: emCentavos(somas[i]),
  }));
}

// quanto o saldo dura gastando `mediaMensal` por mês, sem entradas (mês de 30 dias); null = não acaba ou já acabou
export function duracaoSaldo(saldo: number, mediaMensal: number) {
  if (saldo <= 0 || mediaMensal <= 0) return null;
  const meses = saldo / mediaMensal;
  return { meses: Math.floor(meses), dias: Math.floor(meses * 30) };
}

// saídas recentes com valor de pelo menos `fator` vezes a média do mesmo título (sem acento e
// maiúscula) nas `anteriores`, exigindo `minimo` gastos anteriores com o título para ter base
export function gastosForaDoComum(
  recentes: Mov[],
  anteriores: Mov[],
  fator = 1.5,
  minimo = 2,
) {
  const historico = new Map<string, number[]>();
  for (const m of anteriores.filter((m) => m.tipo === 1)) {
    const chave = normalizarNome(m.titulo);
    historico.set(chave, [...(historico.get(chave) ?? []), m.valor]);
  }
  return recentes
    .filter((m) => m.tipo === 1)
    .flatMap((mov) => {
      const valores = historico.get(normalizarNome(mov.titulo)) ?? [];
      if (valores.length < minimo) return [];
      const media = emCentavos(
        valores.reduce((s, v) => s + v, 0) / valores.length,
      );
      return mov.valor >= media * fator ? [{ mov, media }] : [];
    })
    .sort((a, b) => b.mov.valor / b.media - a.mov.valor / a.media);
}

// saldo no fim de cada mês: o atual menos as concluídas (com sinal) depois do fim dele
export function saldoNoFimDosMeses(
  concluidas: Mov[],
  saldoAtual: number,
  meses: Dayjs[],
) {
  return meses.map((mes) => {
    const fim = mes.endOf("month");
    const depois = concluidas.filter((m) => dataDe(m).isAfter(fim));
    const { entradas, saidas } = totais(depois);
    return {
      rotulo: mes.format("MM/YYYY"),
      saldo: emCentavos(saldoAtual - entradas + saidas),
    };
  });
}

// Futuro do Wall: entradas, saídas e sobra lançadas em cada mês (pendentes, agendadas e, nos meses
// que já começaram, as concluídas) e o saldo no fim dele: o atual mais as pendentes até lá
// (`pendentes`, atrasadas incluídas).
export function previsaoDosMeses(
  doPeriodo: Mov[],
  pendentes: Mov[],
  meses: Dayjs[],
  saldoAtual: number,
) {
  return meses.map((mes) => {
    const fim = mes.endOf("month");
    const ate = totais(pendentes.filter((m) => !dataDe(m).isAfter(fim)));
    return {
      mes,
      ...totais(doPeriodo.filter((m) => dataDe(m).isSame(mes, "month"))),
      saldo: emCentavos(saldoAtual + ate.entradas - ate.saidas),
    };
  });
}
