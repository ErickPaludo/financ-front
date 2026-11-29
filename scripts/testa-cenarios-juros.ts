// Rode com: node --experimental-strip-types scripts/testa-cenarios-juros.ts
import assert from "node:assert/strict";
import { comCenario, lerCenarios, semCenario, type Cenario } from "../src/componentes/painel-juros/cenarios.ts";

const base: Cenario = { nome: "Reserva", valorInicial: 1000, aporteMensal: 100, taxa: "1", unidadeTaxa: "mes", periodo: "12", unidadePeriodo: "meses" };

// leitura: vazio, corrompido e itens inválidos ficam de fora
assert.deepEqual(lerCenarios(null), []);
assert.deepEqual(lerCenarios("{quebrado"), []);
assert.deepEqual(lerCenarios('{"nome":"x"}'), []);
assert.deepEqual(lerCenarios(JSON.stringify([{ ...base, idConta: 7 }])), [{ ...base, idConta: 7 }]);
assert.deepEqual(lerCenarios(JSON.stringify([{ ...base, idConta: "7" }])), []);
assert.deepEqual(lerCenarios(JSON.stringify([base, { ...base, unidadeTaxa: "dia" }, { ...base, nome: " " }, null])), [base]);

// salvar: nome novo vai para o fim; mesmo nome (sem acento/maiúscula) substitui no lugar
const lista = comCenario([base], { ...base, nome: "  Aposentadoria " });
assert.deepEqual(lista.map((c) => c.nome), ["Reserva", "Aposentadoria"]);
const trocada = comCenario(lista, { ...base, nome: "RESERVA", taxa: "2" });
assert.deepEqual(trocada.map((c) => [c.nome, c.taxa]), [["RESERVA", "2"], ["Aposentadoria", "1"]]);

// excluir pelo nome
assert.deepEqual(semCenario(trocada, "reserva").map((c) => c.nome), ["Aposentadoria"]);

console.log("ok");
