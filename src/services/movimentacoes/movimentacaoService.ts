import type { Movimentacao } from "../../models/movimentacoes/GetMovimentacoes";
import type { ApiResult } from "../../models/interface/ApiResult";
import type { MovimentacaoPatch } from "../../models/movimentacoes/MovimentacaoPatch";
import type { MovimentacaoPost } from "../../models/movimentacoes/MovimentacaoPost";
import Conecta from "../api/apiConnect";

// Cadastro (nova transação, transferência, importação). A API devolve { valor: Movimentacao }.
export const cadastrarMovimentacao = (
  idConta: number,
  movimentacao: MovimentacaoPost,
) =>
  Conecta<{ valor?: Movimentacao }>(
    `/Contas/${idConta}/Movimentacoes`,
    "POST",
    movimentacao,
  );

// Movimentação virtual (id 0, gerada por um agendamento) vira uma movimentação real.
export const materializarMovimentacao = (mov: Movimentacao) =>
  Conecta<{ valor: Movimentacao }>(
    `/Contas/${mov.idConta}/Movimentacoes/Fixa/${mov.idFixo}/Materializa`,
    "POST",
    { dataMovimentacao: new Date(mov.dthrMovimentacao).toISOString() },
  );

export const alterarCategoriasMovimentacao = (
  idMovimentacao: number,
  categorias: number[],
) =>
  Conecta<string>(
    `Contas/Movimentacoes/${idMovimentacao}/Alterar/Categoria`,
    "PUT",
    { categorias },
  );

// mesma seleção em qualquer ordem (copia antes de ordenar: os arrays podem ser estado do React)
export const mesmasCategorias = (a: number[], b: number[]) => {
  const ordenadas = (ids: number[]) => [...ids].sort().join();
  return ordenadas(a) === ordenadas(b);
};

// chamado com a movimentação real assim que a virtual é materializada: quem guarda a real
// não materializa de novo (duplicando) se a ação falhar e o usuário tentar outra vez
type AoMaterializar = (real: Movimentacao) => void;

// Ação numa movimentação (tela e ações em massa). A virtual (de agendamento) vira real antes.
// Devolve a mensagem de erro, ou nada.
const naMovimentacao = async (
  mov: Movimentacao,
  acao: (idMov: number) => Promise<ApiResult<unknown>>,
  erroPadrao: string,
  aoMaterializar?: AoMaterializar,
) => {
  let idMov = mov.id;
  if (idMov === 0) {
    const materializada = await materializarMovimentacao(mov);
    if (!materializada.sucesso || !materializada.dados)
      return materializada.erro ?? "Erro ao materializar movimentação.";
    idMov = materializada.dados.valor.id;
    aoMaterializar?.(materializada.dados.valor);
  }
  const resposta = await acao(idMov);
  if (!resposta.sucesso) return resposta.erro ?? erroPadrao;
};

const alterar = (id: number, corpo: MovimentacaoPatch) =>
  Conecta<string>(`Contas/Movimentacoes/${id}/Alterar`, "PATCH", corpo);

export const removerMovimentacao = (
  mov: Movimentacao,
  aoMaterializar?: AoMaterializar,
) =>
  naMovimentacao(
    mov,
    (id) => Conecta<string>(`/Contas/Movimentacoes/${id}/Remover`, "DELETE"),
    "Não foi possível excluir a movimentação.",
    aoMaterializar,
  );

// dthrConclusao em ISO UTC
export const concluirMovimentacao = (
  mov: Movimentacao,
  dthrConclusao: string,
  aoMaterializar?: AoMaterializar,
) =>
  naMovimentacao(
    mov,
    (id) =>
      Conecta<string>(`/Contas/Movimentacoes/${id}/Concluir`, "POST", {
        dthrConclusao,
      }),
    "Não foi possível concluir a movimentação.",
    aoMaterializar,
  );

// dthrMovimentacao em ISO UTC; os outros campos ficam como estão (null no PATCH = não altera)
export const alterarDataMovimentacao = (
  mov: Movimentacao,
  dthrMovimentacao: string,
) =>
  naMovimentacao(
    mov,
    (id) => alterar(id, { dthrMovimentacao }),
    "Não foi possível alterar a data da movimentação.",
  );

// valor sempre positivo (o tipo, receita ou despesa, dá o sinal); os outros campos ficam como estão
export const alterarValorMovimentacao = (mov: Movimentacao, valor: number) =>
  naMovimentacao(
    mov,
    (id) => alterar(id, { valor }),
    "Não foi possível alterar o valor da movimentação.",
  );

// troca a lista inteira de categorias (ids) da movimentação
export const alterarCategorias = (mov: Movimentacao, categorias: number[]) =>
  naMovimentacao(
    mov,
    (id) => alterarCategoriasMovimentacao(id, categorias),
    "Não foi possível alterar as categorias da movimentação.",
  );

export const extornarMovimentacao = (
  mov: Movimentacao,
  aoMaterializar?: AoMaterializar,
) =>
  naMovimentacao(
    mov,
    (id) => Conecta<string>(`/Contas/Movimentacoes/${id}/Extornar`, "POST"),
    "Não foi possível extornar a movimentação.",
    aoMaterializar,
  );

// Edição pela gaveta: o PATCH (só o que mudou; null = não altera) e, se mudaram, as categorias.
export const editarMovimentacao = (
  mov: Movimentacao,
  corpo: MovimentacaoPatch,
  categorias: number[],
) =>
  naMovimentacao(
    mov,
    async (id) => {
      const resposta = await alterar(id, corpo);
      const originais = mov.categorias.map((c) => c.idCategoria);
      return !resposta.sucesso || mesmasCategorias(originais, categorias)
        ? resposta
        : alterarCategoriasMovimentacao(id, categorias);
    },
    "Erro ao editar movimentação.",
  );
