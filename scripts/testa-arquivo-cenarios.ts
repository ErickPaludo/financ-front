// node --experimental-strip-types scripts/testa-arquivo-cenarios.ts
import assert from "node:assert/strict";
import {
  gravacoesDaImportacao,
  lerArquivo,
  montarArquivo,
  quantidadeCenarios,
} from "../src/componentes/painel-usuario/arquivoCenarios.ts";

const juros = {
  nome: "Reserva",
  valorInicial: 1000,
  aporteMensal: 200,
  taxa: "1",
  unidadeTaxa: "mes",
  periodo: "12",
  unidadePeriodo: "meses",
};
const dash = {
  nome: "Mercado",
  periodo: { atalho: "Este mês" },
  categorias: [5],
  status: "todas",
  tipo: "saida",
  ignoradas: [],
};

// exportar: só as chaves de cenário, só os válidos, conta sem cenário fica de fora
const salvos = {
  cenariosJuros: JSON.stringify([juros, { nome: "quebrado" }]),
  "cenariosDashboard:7": JSON.stringify([dash]),
  "cenariosDashboard:8": "[]",
  modoCor: "escuro",
};
const arquivo = montarArquivo(salvos);
assert.deepEqual(arquivo.juros, [juros]);
assert.deepEqual(Object.keys(arquivo.dashboard), ["7"]);
assert.equal(quantidadeCenarios(arquivo), 2);
assert.equal(quantidadeCenarios(montarArquivo({})), 0);

// importar: volta igual; arquivo errado dá mensagem
assert.deepEqual(lerArquivo(JSON.stringify(arquivo)), arquivo);
assert.equal(typeof lerArquivo("{quebrado"), "string");
assert.equal(typeof lerArquivo(JSON.stringify({ tipo: "outro" })), "string");
assert.equal(
  typeof lerArquivo(JSON.stringify({ ...arquivo, versao: 2 })),
  "string",
);
// cenário inválido e conta com id estranho ficam de fora sem barrar o resto
const editado = lerArquivo(
  JSON.stringify({
    ...arquivo,
    juros: [juros, { nome: "" }],
    dashboard: { "7": [dash, { nome: "x" }], abc: [dash] },
  }),
);
assert.ok(typeof editado !== "string");
assert.equal(quantidadeCenarios(editado), 2);

// gravar: junta aos já salvos; mesmo nome (sem acento/maiúscula) substitui
const atuais = {
  cenariosJuros: JSON.stringify([
    { ...juros, nome: "reserva", taxa: "9" },
    { ...juros, nome: "Casa" },
  ]),
};
const gravacoes = Object.fromEntries(gravacoesDaImportacao(arquivo, atuais));
const jurosFinal = JSON.parse(gravacoes.cenariosJuros);
assert.deepEqual(
  jurosFinal.map((c: { nome: string }) => c.nome),
  ["Reserva", "Casa"],
);
assert.equal(jurosFinal[0].taxa, "1");
assert.deepEqual(JSON.parse(gravacoes["cenariosDashboard:7"]), [dash]);
// arquivo sem cenários de juros não mexe nos salvos
assert.equal(
  gravacoesDaImportacao({ ...arquivo, juros: [] }, atuais).some(
    ([c]) => c === "cenariosJuros",
  ),
  false,
);

console.log("arquivo-cenarios: ok");
