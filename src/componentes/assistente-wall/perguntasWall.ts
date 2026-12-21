import { CONFERENCIA } from "./perguntas/conferenciaWall";
import { CONTAS } from "./perguntas/contasWall";
import { ENTRADAS } from "./perguntas/entradasWall";
import { FUTURO } from "./perguntas/futuroWall";
import { GASTOS } from "./perguntas/gastosWall";
import { PENDENTES } from "./perguntas/pendentesWall";
import type { GrupoPerguntas } from "./perguntas/baseWall";

// Perguntas prontas do Wall, em grupos (um arquivo por grupo em ./perguntas): cada uma busca o que
// precisa e devolve o balão da resposta. null = a busca falhou (o chat mostra a mensagem de erro).
export { rotaTela, type Perguntar, type Pergunta, type Resposta } from "./perguntas/baseWall";

export const GRUPOS: GrupoPerguntas[] = [
  GASTOS,
  ENTRADAS,
  PENDENTES,
  FUTURO,
  CONFERENCIA,
  CONTAS,
];
