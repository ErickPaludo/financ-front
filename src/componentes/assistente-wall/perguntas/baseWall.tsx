import React from "react";
import dayjs from "dayjs";

import Conecta from "../../../services/api/apiConnect";
import { buscarContas } from "../../../services/contas/contaUsuarioService";
import type { ContaBancaria } from "../../../models/contas-usuarios/GetContasBancarias";
import type { GetMovimentacoes } from "../../../models/movimentacoes/GetMovimentacoes";
import type { CategoriaResponse } from "../../../models/categorias/Categoria";
import {
  paraParametros,
  rotaMovimentacoes,
  type FiltrosMovimentacao,
} from "../../../telas/movimentacoes/filtrosUrl";
import { normalizarNome } from "../../../utils/formatacao";
import { Cor, type LinhaValor } from "../pecasWall";
import { COR_VALOR } from "../coresWall";
import {
  mediaMensal,
  mesesAnteriores,
  periodo,
  type Mov,
  type Periodo,
} from "../respostasWall";

// Base das perguntas prontas do Wall: tipos, buscas e helpers que as perguntas dos grupos dividem.
// Resposta null = a busca falhou (o chat mostra a mensagem de erro).

// busca: texto da busca da tela da conta (título, observação ou valor), pelo ?busca=; o Wall usa
// só o nome, nunca o valor, e prefere filtrar pela categoria (pedido do usuário)
export type Filtros = Periodo & Partial<FiltrosMovimentacao> & { busca?: string };
export type Moeda = (valor: number) => string;
export type Contexto = { conta: ContaBancaria; moeda: Moeda };
export type Resposta = {
  texto: React.ReactNode;
  // botões de continuação (escolher categoria, conta, taxa…)
  opcoes?: { rotulo: string; responder: () => Promise<Resposta | null> }[];
  // campo de texto no balão (só na última mensagem): o usuário digita a resposta
  digitar?: {
    rotulo: string;
    responder: (texto: string) => Promise<Resposta | null>;
    // com opcoes: o que se digita filtra os botões na hora, e sem nenhum o balão avisa "Nenhuma <filtra> com …"
    filtra?: string;
  };
  ver?: Filtros; // "Ver na tela": abre a tela da conta com estes filtros (rotaTela)
};
export type Pergunta = {
  texto: string;
  responder: (ctx: Contexto) => Promise<Resposta | null>;
};
// pergunta da lista ou botão de continuação de uma resposta: mostra a pergunta no chat e a resposta que vier
export type Perguntar = (
  texto: string,
  responder: () => Promise<Resposta | null>,
) => Promise<void>;
export type GrupoPerguntas = { titulo: string; perguntas: Pergunta[] };

// início do histórico, como a linha de saldo do Dashboard
export const HISTORICO = dayjs("2000-01-01T00:00");
// itens mostrados por lista ou gráfico antes do "E mais N."
export const MAXIMO_ITENS = 10;

// tela da conta com os filtros de uma resposta
export const rotaTela = (idConta: number, { busca, ...filtros }: Filtros) => {
  const parametros = paraParametros({
    categorias: [],
    status: "todas",
    tipo: "todas",
    ...filtros,
  });
  if (busca) parametros.set("busca", busca);
  return `/${idConta}/contabancaria?${parametros}`;
};

// a API responde 404 para lista vazia
export const buscarMovimentacoes = (
  idConta: number,
  filtros: Periodo & Partial<FiltrosMovimentacao>,
) =>
  Conecta<GetMovimentacoes>(
    rotaMovimentacoes(idConta, {
      categorias: [],
      status: "todas",
      tipo: "todas",
      ...filtros,
    }),
    "GET",
  ).then((r): Mov[] | null =>
    r.sucesso
      ? (r.dados?.conteudo.movimentacaos ?? [])
      : r.status === 404
        ? []
        : null,
  );

// busca as movimentações e monta a resposta com elas; a falha da busca vira null sem passar por `montar`
export const comMovimentacoes = async (
  idConta: number,
  filtros: Periodo & Partial<FiltrosMovimentacao>,
  montar: (movs: Mov[]) => Resposta | null | Promise<Resposta | null>,
) => {
  const movs = await buscarMovimentacoes(idConta, filtros);
  return movs && montar(movs);
};

export const soSaidas = (p: Periodo): Filtros => ({ ...p, tipo: "saida" });
export const soEntradas = (p: Periodo): Filtros => ({ ...p, tipo: "entrada" });
export const soPendentes = (p: Periodo): Filtros => ({
  ...p,
  status: "pendente",
});
// do começo do histórico até `fim`
export const ateOFim = (fim: dayjs.Dayjs) => periodo(HISTORICO, fim);

const buscarCategorias = (idConta: number) =>
  Conecta<CategoriaResponse>(`/Contas/${idConta}/Categorias`, "GET").then(
    (r) =>
      r.sucesso ? (r.dados?.conteudo ?? []) : r.status === 404 ? [] : null,
  );

export const contasAtivas = () =>
  buscarContas().then((r) => (r.sucesso && r.dados ? r.dados.conteudo : null));

export const dia = (m: Mov) => dayjs(m.dthrMovimentacao).format("DD/MM");
export const plural = (n: number, palavra: string) =>
  `${n} ${palavra}${n === 1 ? "" : "s"}`;

// linhas dos `Valores`: entrada verde, saída vermelha, sobra amarela
export const linhaEntrada = (rotulo: string, valor: string): LinhaValor => ({
  rotulo,
  valor,
  cor: COR_VALOR.entrada,
});
export const linhaSaida = (rotulo: string, valor: string): LinhaValor => ({
  rotulo,
  valor,
  cor: COR_VALOR.saida,
});
export const linhaSobra = (valor: string): LinhaValor => ({
  rotulo: "Sobra",
  valor,
  cor: COR_VALOR.sobra,
  destaque: true,
});

// valor de uma movimentação com sinal e cor (entrada verde, saída vermelha): só em listas que
// misturam os dois tipos
export const valorComCor = (m: Mov, moeda: Moeda) => (
  <Cor tipo={m.tipo === 0 ? "entrada" : "saida"}>
    {m.tipo === 0 ? "+" : "−"}
    {moeda(m.valor)}
  </Cor>
);

// botões com as categorias da conta (e "Sem categoria") e campo para digitar o nome; escolher chama `responder`
export const escolherCategoria = async (
  idConta: number,
  pergunta: string,
  responder: (c: {
    idCategoria: number;
    nome: string;
  }) => Promise<Resposta | null>,
): Promise<Resposta | null> => {
  const categorias = await buscarCategorias(idConta);
  if (!categorias) return null;
  const todas = [...categorias, { idCategoria: 0, nome: "Sem categoria" }];
  const mostrar = (texto: string, lista: typeof todas): Resposta => ({
    texto,
    opcoes: lista.map((c) => ({
      rotulo: c.nome,
      responder: () => responder(c),
    })),
    digitar: {
      rotulo: "Nome da categoria",
      filtra: "categoria",
      responder: async (digitado) => {
        const busca = normalizarNome(digitado);
        const achadas = todas.filter((c) =>
          normalizarNome(c.nome).includes(busca),
        );
        const exata = achadas.find((c) => normalizarNome(c.nome) === busca);
        if (exata || achadas.length === 1)
          return responder(exata ?? achadas[0]);
        return achadas.length
          ? mostrar(`Encontrei estas com "${digitado}". Qual delas?`, achadas)
          : mostrar(
              `Não encontrei a categoria "${digitado}". Qual destas?`,
              todas,
            );
      },
    },
  });
  return mostrar(pergunta, todas);
};

// média mensal de entradas ou saídas dos `meses` meses completos antes do atual
export const mediaDosMeses = async (
  { conta, moeda }: Contexto,
  meses: number,
  tipo: "saida" | "entrada",
): Promise<Resposta | null> => {
  const p = mesesAnteriores(meses);
  const filtros = tipo === "saida" ? soSaidas(p) : soEntradas(p);
  return comMovimentacoes(conta.idConta, filtros, (movs) => {
    const { total, media } = mediaMensal(movs, meses, tipo === "saida" ? 1 : 0);
    const verbo = tipo === "saida" ? "você gastou" : "entraram";
    return {
      texto: (
        <>
          Nos últimos {meses} meses (sem contar o atual) {verbo} {moeda(total)}{" "}
          no total: em média {moeda(media)} por mês.
        </>
      ),
      ver: filtros,
    };
  });
};
