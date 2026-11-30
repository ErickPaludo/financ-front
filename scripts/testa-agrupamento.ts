// Rode com: node --experimental-strip-types scripts/testa-agrupamento.ts
import assert from "node:assert/strict";
import {
  agruparCategoriasPorPeriodo,
  agruparPorCategoria,
  agruparPorPeriodo,
  limitesDosPontos,
  escondidasPor,
  saldosAcumulados,
  saldosSemEscondidas,
  semCategoriasIgnoradas,
} from "../src/telas/dashboard/agrupamento.ts";

const mov = (tipo: number, valor: number, data: string) => ({
  tipo,
  valor,
  dthrMovimentacao: data,
});

// por dia: período inteiro, dias vazios com zero, entradas e saídas separadas
const dias = agruparPorPeriodo(
  [
    mov(0, 100, "2026-11-02T10:00"),
    mov(1, 30, "2026-11-02T18:00"),
    mov(1, 20, "2026-11-04T09:00"),
    mov(0, 999, "2026-12-01T00:00"),
  ],
  "2026-11-01T00:00",
  "2026-11-05T23:59",
);
assert.deepEqual(
  dias.map((p) => p.rotulo),
  ["01/11", "02/11", "03/11", "04/11", "05/11"],
);
assert.deepEqual(dias[1], { rotulo: "02/11", entradas: 100, saidas: 30 });
assert.deepEqual(dias[3], { rotulo: "04/11", entradas: 0, saidas: 20 });
assert.equal(
  dias.reduce((s, p) => s + p.entradas, 0),
  100,
); // a de dezembro ficou de fora

// período longo: por mês
const meses = agruparPorPeriodo(
  [mov(0, 50, "2026-03-15T12:00")],
  "2026-01-01T00:00",
  "2026-06-30T23:59",
);
assert.equal(meses.length, 6);
assert.deepEqual(meses[2], { rotulo: "03/2026", entradas: 50, saidas: 0 });

// pizza por categoria: só o tipo pedido, valor inteiro em cada categoria, sem categoria à parte
const cat = (idCategoria: number, nome: string) => ({
  idCategoria,
  nome,
  cor: "#123456",
});
const fatias = agruparPorCategoria(
  [
    { tipo: 1, valor: 100, categorias: [cat(1, "Mercado")] },
    { tipo: 1, valor: 60, categorias: [cat(1, "Mercado"), cat(2, "Casa")] },
    { tipo: 1, valor: 10, categorias: [] },
    { tipo: 0, valor: 500, categorias: [cat(3, "Salário")] },
    { tipo: 1, valor: 0, categorias: [cat(4, "Sem uso")] }, // R$ 0: não aparece
  ],
  1,
  { nome: "Sem categoria", cor: "#999999" },
);
assert.deepEqual(
  fatias.map((f) => [f.label, f.value]),
  [
    ["Mercado", 160],
    ["Casa", 60],
    ["Sem categoria", 10],
  ],
);
assert.equal(
  fatias.reduce((s, f) => s + f.value, 0),
  230,
); // passa das saídas (170): a de 60 conta nas duas
assert.equal(fatias[2].color, "#999999");

// categorias ao longo do tempo: uma série por categoria, valor inteiro como na pizza
const noTempo = agruparCategoriasPorPeriodo(
  [
    {
      tipo: 1,
      valor: 60,
      categorias: [cat(1, "Mercado"), cat(2, "Casa")],
      dthrMovimentacao: "2026-11-02T10:00",
    },
    {
      tipo: 1,
      valor: 10,
      categorias: [],
      dthrMovimentacao: "2026-11-03T10:00",
    },
    {
      tipo: 0,
      valor: 500,
      categorias: [cat(3, "Salário")],
      dthrMovimentacao: "2026-11-02T10:00",
    },
  ],
  1,
  { nome: "Sem categoria", cor: "#999999" },
  "2026-11-01T00:00",
  "2026-11-03T23:59",
);
assert.deepEqual(
  noTempo.categorias.map((c) => c.id),
  [1, 2, 0],
);
assert.deepEqual(noTempo.pontos, [
  { rotulo: "01/11", c1: 0, c2: 0, c0: 0 },
  { rotulo: "02/11", c1: 60, c2: 60, c0: 0 },
  { rotulo: "03/11", c1: 0, c2: 0, c0: 10 },
]);

// ignorar categorias: tira só a ignorada; sai a que ficou sem nenhuma; sem categoria continua
const comCats = (id: number, ...ids: number[]) => ({
  id,
  categorias: ids.map((i) => cat(i, "c" + i)),
});
const restantes = semCategoriasIgnoradas(
  [comCats(1, 1, 2), comCats(2, 2), comCats(3)],
  [2],
);
assert.deepEqual(
  restantes.map((m) => [m.id, m.categorias.map((c) => c.idCategoria)]),
  [
    [1, [1]],
    [3, []],
  ],
);
assert.equal(semCategoriasIgnoradas([comCats(1, 2)], []).length, 1); // nada ignorado: tudo igual

// agrupamento escolhido: dias num período longo (com o ano, para não juntar o mesmo dia de anos
// diferentes) e meses num período curto
const diasLongos = agruparPorPeriodo(
  [mov(0, 10, "2024-03-05T10:00"), mov(0, 20, "2025-03-05T10:00")],
  "2024-03-01T00:00",
  "2025-03-31T23:59",
  "dia",
);
assert.equal(diasLongos.length, 396);
assert.deepEqual(diasLongos.find((p) => p.rotulo === "05/03/24")?.entradas, 10);
assert.deepEqual(diasLongos.find((p) => p.rotulo === "05/03/25")?.entradas, 20);
assert.equal(limitesDosPontos("2024-03-01T00:00", "2025-03-31T23:59", "dia").porMes, false);
const mesesCurtos = limitesDosPontos("2026-03-10T00:00", "2026-04-05T23:59", "mes");
assert.equal(mesesCurtos.porMes, true);
assert.deepEqual(mesesCurtos.pontos, [
  { inicio: "2026-03-10T00:00", fim: "2026-03-31T23:59" },
  { inicio: "2026-04-01T00:00", fim: "2026-04-05T23:59" },
]);
assert.deepEqual(
  agruparPorPeriodo([mov(1, 5, "2026-03-20T10:00")], "2026-03-10T00:00", "2026-04-05T23:59", "mes"),
  [{ rotulo: "03/2026", entradas: 0, saidas: 5 }, { rotulo: "04/2026", entradas: 0, saidas: 0 }],
);

// saldo: limites de cada ponto, cortados no período
const ano = limitesDosPontos("2026-01-15T00:00", "2026-12-31T23:59");
assert.equal(ano.porMes, true);
assert.equal(ano.pontos.length, 12);
assert.deepEqual(ano.pontos[0], { inicio: "2026-01-15T00:00", fim: "2026-01-31T23:59" });
assert.deepEqual(ano.pontos[1], { inicio: "2026-02-01T00:00", fim: "2026-02-28T23:59" });
assert.deepEqual(ano.pontos[11].fim, "2026-12-31T23:59");
const semana = limitesDosPontos("2026-03-01T00:00", "2026-03-03T12:00");
assert.equal(semana.porMes, false);
assert.deepEqual(semana.pontos.map((p) => p.fim), ["2026-03-01T23:59", "2026-03-02T23:59", "2026-03-03T12:00"]);

// ignoradas tiradas do histórico inteiro: o saldo de uma data não depende do início do filtro
// (relato: 2024 fechava em 10 mil e 2025 abria em 600 quando só as ignoradas do período saíam)
const comCategoria = (tipo: number, valor: number, data: string, idCategoria: number) => ({
  ...mov(tipo, valor, data),
  categorias: [{ idCategoria }],
});
const historico = [
  comCategoria(0, 10000, "2023-01-05T10:00", 1),
  comCategoria(1, 9400, "2024-06-10T10:00", 2), // categoria 2 ignorada
  comCategoria(1, 100, "2025-01-10T10:00", 1),
];
const fins2025 = ["2025-01-31T23:59"];
assert.deepEqual(escondidasPor(historico, [2]).length, 1);
assert.deepEqual(
  saldosSemEscondidas(fins2025, saldosAcumulados(fins2025, historico), escondidasPor(historico, [2])),
  [9900],
);

// saldo por mês: soma o histórico até o fim de cada mês (mês sem movimento repete o anterior)
assert.deepEqual(
  saldosAcumulados(
    ["2026-01-31T23:59", "2026-02-28T23:59", "2026-03-31T23:59"],
    [mov(0, 1000, "2019-05-01T10:00"), mov(1, 200, "2026-01-10T09:00"), mov(0, 50, "2026-03-31T23:59")],
  ),
  [800, 800, 850],
);

// ignoradas: cada ponto desconta as escondidas até o fim dele
assert.deepEqual(
  saldosSemEscondidas(
    ["2026-01-31T23:59", "2026-02-28T23:59"],
    [500, null],
    [mov(1, 50, "2026-01-10T08:00"), mov(0, 20, "2026-02-10T08:00")],
  ),
  [550, null], // a despesa escondida de janeiro volta ao saldo
);
assert.deepEqual(
  saldosSemEscondidas(["2026-02-28T23:59"], [500], [mov(1, 50, "2026-01-10T08:00"), mov(0, 20, "2026-02-10T08:00")]),
  [530],
);

// saldo zerado por conta com centavos sai 0 exato (não -0,0000001 nem -0)
const zerado = saldosSemEscondidas(["2026-03-01T23:59"], [0.1 + 0.2 - 0.3 - 0.0000000000001], []);
assert.ok(Object.is(zerado[0], 0));
assert.deepEqual(saldosSemEscondidas(["2026-03-01T23:59"], [10.005], []), [10.01]);


console.log("agrupamento: ok");
