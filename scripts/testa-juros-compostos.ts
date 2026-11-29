// Rode com: node --experimental-strip-types scripts/testa-juros-compostos.ts
import assert from "node:assert/strict";
import { calcularJuros, evolucaoJuros, LIMITE_LINHAS } from "../src/componentes/painel-juros/jurosCompostos.ts";

const perto = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} ≠ ${b}`);
const base = { valorInicial: 0, aporteMensal: 0, taxa: 1, unidadeTaxa: "mes", periodo: 12, unidadePeriodo: "meses" } as const;

// só valor inicial: 1000 a 1% a.m. por 12 meses
perto(calcularJuros({ ...base, valorInicial: 1000 }).montante, 1126.83);
// só aportes: 100/mês a 1% a.m. por 12 meses (fim do mês)
const r = calcularJuros({ ...base, aporteMensal: 100 });
perto(r.montante, 1268.25);
perto(r.investido, 1200);
perto(r.juros, 68.25);
// 1 ano = 12 meses; taxa anual de 12,6825% = 1% a.m.
perto(calcularJuros({ ...base, valorInicial: 1000, periodo: 1, unidadePeriodo: "anos", taxa: 12.682503, unidadeTaxa: "ano" }).montante, 1126.83);
// 360 dias = 12 aportes
perto(calcularJuros({ ...base, aporteMensal: 100, periodo: 360, unidadePeriodo: "dias" }).montante, 1268.25);
// 15 dias: nenhum aporte, só rende o inicial
const d = calcularJuros({ ...base, valorInicial: 1000, aporteMensal: 100, periodo: 15, unidadePeriodo: "dias" });
perto(d.investido, 1000);
perto(d.montante, 1000 * 1.01 ** 0.5);
// taxa zero
perto(calcularJuros({ ...base, valorInicial: 500, aporteMensal: 100, taxa: 0 }).montante, 1700);

// evolução: uma linha por mês, a última igual ao cálculo direto
const ev = evolucaoJuros({ ...base, valorInicial: 1000, aporteMensal: 100 });
assert.equal(ev.length, 12);
perto(ev[0].montante, 1110); // 1000 × 1,01 + 100
perto(ev[0].jurosNoPeriodo, 10);
perto(ev[11].montante, calcularJuros({ ...base, valorInicial: 1000, aporteMensal: 100 }).montante);
perto(ev.reduce((soma, l) => soma + l.jurosNoPeriodo, 0), ev[11].juros);
// período quebrado: 2,5 meses = 3 linhas, a última no fim do período
const quebrado = evolucaoJuros({ ...base, valorInicial: 1000, periodo: 2.5 });
assert.equal(quebrado.length, 3);
perto(quebrado[2].montante, 1000 * 1.01 ** 2.5);
// limite de linhas e período vazio
assert.equal(evolucaoJuros({ ...base, periodo: 5000, unidadePeriodo: "dias" }).length, LIMITE_LINHAS);
assert.equal(evolucaoJuros({ ...base, periodo: 0 }).length, 0);

console.log("ok");
