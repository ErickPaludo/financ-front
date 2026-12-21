// node --experimental-strip-types scripts/testa-estados-categoria.ts
import assert from "node:assert/strict";
import {
  comEstado,
  estadoDaCategoria,
  SELECAO_VAZIA,
} from "../src/telas/movimentacoes/filtros/atalho-categorias/estadosCategoria.ts";

// cada estado grava só nas suas listas e é lido de volta
const filtrada = comEstado(SELECAO_VAZIA, 1, "filtrar");
assert.deepEqual(filtrada, { categorias: [1], ignoradas: [], inteiras: [] });
assert.equal(estadoDaCategoria(1, filtrada), "filtrar");

// trocar de estado tira do anterior
const bloqueada = comEstado(filtrada, 1, "bloquear");
assert.deepEqual(bloqueada, { categorias: [], ignoradas: [1], inteiras: [1] });
assert.equal(estadoDaCategoria(1, bloqueada), "bloquear");

const oculta = comEstado(bloqueada, 1, "ignorar");
assert.deepEqual(oculta, { categorias: [], ignoradas: [1], inteiras: [] });
assert.equal(estadoDaCategoria(1, oculta), "ignorar");

// tirar não mexe nas outras categorias
const duas = comEstado(oculta, 2, "filtrar");
assert.deepEqual(comEstado(duas, 1, null), {
  categorias: [2],
  ignoradas: [],
  inteiras: [],
});

// "inteira" só vale enquanto ignorada
assert.equal(
  estadoDaCategoria(3, { categorias: [], ignoradas: [], inteiras: [3] }),
  null,
);
console.log("estados da categoria ok");
