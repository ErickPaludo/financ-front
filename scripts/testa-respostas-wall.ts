// Rode com: node --experimental-strip-types scripts/testa-respostas-wall.ts
import assert from "node:assert/strict";
import dayjs from "dayjs";
import {
  atrasadas,
  combinaBusca,
  duracaoSaldo,
  gastoPorDia,
  gastoPorDiaDaSemana,
  gastoPorMes,
  gastosForaDoComum,
  gastosPorCategoria,
  gastosRecorrentes,
  maioresGastos,
  mediaMensal,
  mesesAnteriores,
  possiveisDuplicadas,
  previsaoDosMeses,
  proximosVencimentos,
  resumoPendentes,
  ritmoDoMes,
  saldoNoFimDosMeses,
  sobraPorMes,
  somaDasContas,
  totais,
  totalGuardado,
  variacaoCategorias,
  type Mov,
} from "../src/componentes/assistente-wall/respostasWall.ts";

const cat = (idCategoria: number, nome: string) => ({
  idCategoria,
  nome,
  cor: "#000",
});
let id = 0;
const mov = (
  tipo: number,
  valor: number,
  data: string,
  extra: Partial<Mov> = {},
): Mov => ({
  id: ++id,
  tipo,
  valor,
  concluido: false,
  titulo: "Gasto",
  categorias: [],
  dthrMovimentacao: dayjs(data).toISOString(),
  ...extra,
});

const movs = [
  mov(1, 60, "2026-02-03T10:00", {
    concluido: true,
    categorias: [cat(1, "Mercado")],
  }),
  mov(1, 40, "2026-02-10T10:00"),
  mov(0, 500, "2026-02-05T10:00", { categorias: [cat(1, "Mercado")] }),
  mov(1, 10.1, "2026-02-20T10:00", { categorias: [cat(2, "Lazer")] }),
];

// períodos
assert.deepEqual(mesesAnteriores(1, dayjs("2026-03-15T10:00")), {
  inicio: "2026-02-01T00:00",
  fim: "2026-02-28T23:59",
});
assert.deepEqual(mesesAnteriores(12, dayjs("2026-01-05T10:00")), {
  inicio: "2025-01-01T00:00",
  fim: "2025-12-31T23:59",
});
// 3 meses antes do mês passado: dez, jan, fev (mês passado = mar)
assert.deepEqual(mesesAnteriores(3, dayjs("2026-04-10T10:00"), 1), {
  inicio: "2025-12-01T00:00",
  fim: "2026-02-28T23:59",
});

// categorias, médias, totais
const g = gastosPorCategoria(movs);
assert.equal(g.total, 110.1);
assert.deepEqual(
  g.categorias.map((c) => [c.nome, c.porcentagem]),
  [
    ["Mercado", 54],
    ["Sem categoria", 36],
    ["Lazer", 9],
  ],
);
assert.deepEqual(gastosPorCategoria([]), { total: 0, categorias: [] });
assert.deepEqual(mediaMensal(movs, 3), { total: 110.1, media: 36.7 });
assert.deepEqual(mediaMensal(movs, 2, 0), { total: 500, media: 250 });
assert.deepEqual(totais(movs), { entradas: 500, saidas: 110.1, sobra: 389.9 });

// pendentes
assert.deepEqual(resumoPendentes(movs, 1000), {
  quantidade: 3,
  qtdEntradas: 1,
  qtdSaidas: 2,
  entradas: 500,
  saidas: 50.1,
  saldoPrevisto: 1449.9,
});

// ritmo: dia 10; dos meses anteriores só conta até o dia 10 (60 + 40 = 100 em 2 meses = 50)
const r = ritmoDoMes(
  [mov(1, 75, "2026-03-05T10:00")],
  movs,
  2,
  dayjs("2026-03-10T12:00"),
);
assert.deepEqual(r, { gasto: 75, media: 50, diferenca: 50 });
assert.equal(ritmoDoMes([], [], 3).diferenca, null);

// variação: Mercado 90 agora contra média 60/3 = 20 → +70; Lazer 0 contra 10,1/3 → queda
const v = variacaoCategorias(
  [mov(1, 90, "2026-03-03T10:00", { categorias: [cat(1, "Mercado")] })],
  movs,
  3,
);
assert.equal(v[0].nome, "Mercado");
assert.equal(v[0].diferenca, 70);
assert.equal(v[v.length - 1].nome, "Sem categoria");

assert.deepEqual(
  maioresGastos(movs, 2).map((m) => m.valor),
  [60, 40],
);

// próximos: saldo 30, despesa de 40 primeiro deixa negativo
const p = proximosVencimentos(
  [mov(0, 100, "2026-03-12T10:00"), mov(1, 40, "2026-03-11T10:00")],
  30,
);
assert.deepEqual(
  p.itens.map((i) => i.saldoDepois),
  [-10, 90],
);
assert.equal(p.primeiroNegativo?.saldoDepois, -10);

const agora = dayjs("2026-03-10T12:00");
const pend = [
  mov(1, 1, "2026-03-09T10:00"),
  mov(1, 1, "2026-03-11T22:00"),
  mov(1, 1, "2026-03-12T01:00"),
];
assert.equal(atrasadas(pend, agora).length, 1);

// sobra por mês: jan vazio (0), fev 389,9
const s = sobraPorMes(movs, {
  inicio: "2026-01-01T00:00",
  fim: "2026-02-28T23:59",
});
assert.deepEqual(
  s.meses.map((m) => m.sobra),
  [0, 389.9],
);
assert.equal(s.melhor.sobra, 389.9);
assert.equal(s.pior.sobra, 0);
assert.equal(s.media, 194.95);

// por dia: 31 de março, dia 22 → 10 dias
assert.deepEqual(gastoPorDia(1000, dayjs("2026-03-22T10:00")), {
  dias: 10,
  valor: 100,
});
assert.equal(gastoPorDia(-50, dayjs("2026-03-22T10:00")).valor, 0);

// recorrentes: "Netflix" em 3 meses (com acento e maiúscula diferentes)
const rec = gastosRecorrentes([
  mov(1, 40, "2026-01-05T10:00", { titulo: "Netflix" }),
  mov(1, 40, "2026-02-05T10:00", { titulo: " netflix" }),
  mov(1, 46, "2026-03-05T10:00", { titulo: "NETFLÍX" }),
  mov(1, 99, "2026-03-06T10:00", { titulo: "Sapato" }),
]);
assert.deepEqual(rec, [{ titulo: "Netflix", meses: 3, media: 42 }]);

// duplicadas: mesmo título e valor a 2 dias; a de 5 dias depois não
const d = possiveisDuplicadas([
  mov(1, 30, "2026-03-01T10:00", { titulo: "Uber" }),
  mov(1, 30, "2026-03-03T10:00", { titulo: "uber" }),
  mov(1, 30, "2026-03-08T10:00", { titulo: "Uber" }),
  mov(1, 31, "2026-03-03T11:00", { titulo: "Uber" }),
]);
assert.equal(d.length, 1);
assert.deepEqual(
  d[0].map((m) => m.dthrMovimentacao.slice(0, 10)),
  ["2026-03-01", "2026-03-03"],
);

// soma das contas: inativa fica de fora; a que não soma no saldo entra
const conta = (status: number, saldoAtual: number) => ({
  status,
  saldoAtual,
  saldoProjetado: saldoAtual + 1,
  entradaPendente: 2,
  saidaPendente: 0.1,
});
assert.deepEqual(
  somaDasContas([conta(0, 100.1), conta(0, -50), conta(1, 999)]),
  {
    quantidade: 2,
    saldo: 50.1,
    projetado: 52.1,
    aReceber: 4,
    aPagar: 0.2,
  },
);

// guardado: só saídas; título contém o texto, sem acento e maiúscula; desde = a mais antiga
const guardado = [
  mov(1, 100, "2026-03-10T10:00", { titulo: "Poupança" }),
  mov(1, 50.1, "2026-01-10T10:00", { titulo: "poupanca " }),
  mov(0, 999, "2026-02-10T10:00", { titulo: "Poupança" }),
  mov(1, 10, "2026-02-10T10:00", { titulo: "Mercado" }),
];
const gp = totalGuardado(guardado, "POUPANÇA");
assert.equal(totalGuardado(guardado, "oupan").total, 150.1);
assert.equal(gp.total, 150.1);
assert.equal(gp.quantidade, 2);
assert.equal(gp.desde?.format("YYYY-MM-DD"), "2026-01-10");
assert.equal(totalGuardado(guardado).total, 160.1);
assert.equal(totalGuardado([], "x").desde, null);

// gasto por mês: meses vazios zerados; maior e menor
const pm = mesesAnteriores(3, dayjs("2026-04-15T10:00"));
const gm = gastoPorMes(
  [
    mov(1, 100, "2026-01-10T10:00"),
    mov(1, 30, "2026-03-10T10:00"),
    mov(0, 999, "2026-02-10T10:00"),
  ],
  pm,
);
assert.deepEqual(
  gm.meses.map((m) => m.valor),
  [100, 0, 30],
);
assert.equal(gm.maior.valor, 100);
assert.equal(gm.menor.valor, 0);

// dia da semana: 2026-12-20 é domingo, 2026-12-21 segunda; entradas fora
const ds = gastoPorDiaDaSemana([
  mov(1, 10, "2026-12-20T10:00"),
  mov(1, 5.1, "2026-12-27T10:00"),
  mov(1, 7, "2026-12-21T10:00"),
  mov(0, 99, "2026-12-21T10:00"),
]);
assert.equal(ds[0].nome, "Domingo");
assert.equal(ds[0].valor, 15.1);
assert.equal(ds[1].valor, 7);
assert.equal(ds.length, 7);

// duração do saldo
assert.deepEqual(duracaoSaldo(3000, 1000), { meses: 3, dias: 90 });
assert.deepEqual(duracaoSaldo(500, 1000), { meses: 0, dias: 15 });
assert.equal(duracaoSaldo(0, 1000), null);
assert.equal(duracaoSaldo(100, 0), null);

// fora do comum: 1,5× a média do título, com 2 anteriores
const antes = [
  mov(1, 100, "2026-01-10T10:00", { titulo: "Mercado" }),
  mov(1, 100, "2026-02-10T10:00", { titulo: "mercado " }),
  mov(1, 50, "2026-02-10T10:00", { titulo: "Uber" }),
];
const fora = gastosForaDoComum(
  [
    mov(1, 150, "2026-03-10T10:00", { titulo: "Mercado" }),
    mov(1, 149, "2026-03-11T10:00", { titulo: "Mercado" }),
    mov(1, 500, "2026-03-10T10:00", { titulo: "Uber" }),
  ],
  antes,
);
assert.equal(fora.length, 1);
assert.equal(fora[0].mov.valor, 150);
assert.equal(fora[0].media, 100);

// saldo no fim dos meses: atual menos as concluídas depois de cada mês
const sm = saldoNoFimDosMeses(
  [mov(0, 100, "2026-11-10T10:00"), mov(1, 30, "2026-12-10T10:00")],
  1000,
  [dayjs("2026-10-15"), dayjs("2026-11-15"), dayjs("2026-12-15")],
);
assert.deepEqual(
  sm.map((s) => s.saldo),
  [930, 1030, 1000],
);
assert.equal(sm[0].rotulo, "10/2026");

// previsão: o lançado de cada mês e o saldo no fim, com as pendentes até lá (atrasadas incluídas)
const pendFuturo = [
  mov(1, 50, "2026-11-20T10:00"), // atrasada
  mov(1, 60, "2027-01-05T10:00"),
  mov(0, 200, "2027-02-05T10:00"),
];
const prev = previsaoDosMeses(
  pendFuturo.slice(1),
  pendFuturo,
  [dayjs("2027-01-01"), dayjs("2027-02-01")],
  500,
);
assert.deepEqual(
  prev.map(({ entradas, saidas, sobra, saldo }) => ({
    entradas,
    saidas,
    sobra,
    saldo,
  })),
  [
    { entradas: 0, saidas: 60, sobra: -60, saldo: 390 },
    { entradas: 200, saidas: 0, sobra: 200, saldo: 590 },
  ],
);

// pesquisa de perguntas: todas as palavras, em qualquer ordem, sem acento nem maiúscula
assert.equal(combinaBusca("Quanto gastei no mês passado?", "MES gastei"), true);
assert.equal(combinaBusca("Quanto gastei no mês passado?", "gastei ano"), false);
assert.equal(combinaBusca("Qualquer pergunta", "  "), true);

console.log("respostasWall ok");
