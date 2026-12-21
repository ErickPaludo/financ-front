// node --experimental-strip-types scripts/testa-cenarios-dashboard.ts
import assert from "node:assert/strict";
import dayjs from "dayjs";
import {
  cenarioAplicado,
  cenarioDosFiltros,
  filtrosDoCenario,
  lerCenariosDashboard,
} from "../src/telas/dashboard/cenariosDashboard.ts";

const hoje = dayjs("2026-11-29T10:00");
const esteMes = {
  inicio: "2026-11-01T00:00",
  fim: "2026-11-30T23:59",
  categorias: [5, 9],
  status: "pendente" as const,
  tipo: "saida" as const,
};

// período de atalho fica pelo nome e acompanha a data de hoje
const salvo = cenarioDosFiltros("  Mercado ", esteMes, [3], [3], hoje);
assert.deepEqual(salvo.periodo, { atalho: "Este mês" });
assert.equal(salvo.nome, "Mercado");
const emDezembro = filtrosDoCenario(salvo, dayjs("2026-12-10T08:00"));
assert.equal(emDezembro.inicio, "2026-12-01T00:00");
assert.equal(emDezembro.fim, "2026-12-31T23:59");

// período qualquer fica com as datas fixas
const livre = {
  ...esteMes,
  inicio: "2026-03-05T00:00",
  fim: "2026-04-10T23:59",
};
const fixo = cenarioDosFiltros("Viagem", livre, [], [], hoje);
assert.deepEqual(fixo.periodo, { inicio: livre.inicio, fim: livre.fim });
assert.deepEqual(filtrosDoCenario(fixo, hoje), livre);

// aplicado: mesmos filtros e ignoradas, categorias em qualquer ordem
const lista = [salvo, fixo];
assert.equal(
  cenarioAplicado(lista, { ...esteMes, categorias: [9, 5] }, [3], [3], hoje)?.nome,
  "Mercado",
);
assert.equal(cenarioAplicado(lista, esteMes, [], [], hoje), undefined);
// a mesma ignorada sem a opção "inteira" é outro cenário
assert.equal(
  cenarioAplicado(lista, { ...esteMes, categorias: [9, 5] }, [3], [], hoje),
  undefined,
);
// cenário antigo, sem inteiras: vale como nenhuma
const antigo: Partial<typeof salvo> = { ...salvo };
delete antigo.inteiras;
assert.equal(
  cenarioAplicado([antigo], { ...esteMes, categorias: [9, 5] }, [3], [], hoje)
    ?.nome,
  "Mercado",
);
assert.deepEqual(lerCenariosDashboard(JSON.stringify([antigo])), [antigo]);
assert.equal(
  cenarioAplicado(lista, { ...esteMes, tipo: "todas" }, [3], [3], hoje),
  undefined,
);

// leitura do localStorage: só os válidos
assert.deepEqual(lerCenariosDashboard(null), []);
assert.deepEqual(lerCenariosDashboard("{quebrado"), []);
assert.deepEqual(lerCenariosDashboard(JSON.stringify(lista)), lista);
const invalidos = [
  { ...salvo, nome: " " },
  { ...salvo, periodo: { atalho: "Ano que vem" } },
  { ...fixo, periodo: { inicio: "2026-05-01T00:00", fim: "2026-04-01T00:00" } },
  { ...salvo, categorias: ["5"] },
  { ...salvo, tipo: "outro" },
  { ...salvo, ignoradas: undefined },
  { ...salvo, inteiras: ["3"] },
];
assert.deepEqual(lerCenariosDashboard(JSON.stringify([...invalidos, fixo])), [
  fixo,
]);

console.log("cenarios-dashboard: ok");
