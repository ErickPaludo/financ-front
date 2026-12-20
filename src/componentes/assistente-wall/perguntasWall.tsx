import React from "react";
import dayjs from "dayjs";
import { Link as RouterLink } from "react-router-dom";
import { Link } from "@mui/material";

import Conecta from "../../services/api/apiConnect";
import { buscarContas } from "../../services/contas/contaUsuarioService";
import type { ContaBancaria } from "../../models/contas-usuarios/GetContasBancarias";
import type { GetMovimentacoes } from "../../models/movimentacoes/GetMovimentacoes";
import type { CategoriaResponse } from "../../models/categorias/Categoria";
import {
  paraParametros,
  rotaMovimentacoes,
  type FiltrosMovimentacao,
} from "../../telas/movimentacoes/filtrosUrl";
import { calcularJuros } from "../painel-juros/jurosCompostos";
import { formatarMoeda, periodoDoMes } from "../../utils/formatacao";
import { BarrasSobra, Lista, RoscaCategorias } from "./pecasWall";
import {
  atrasadas,
  gastoPorDia,
  gastosPorCategoria,
  gastosRecorrentes,
  maioresGastos,
  mediaMensal,
  mesesAnteriores,
  periodo,
  possiveisDuplicadas,
  proximosVencimentos,
  resumoPendentes,
  ritmoDoMes,
  sobraPorMes,
  somaDasContas,
  totais,
  variacaoCategorias,
  type Mov,
  type Periodo,
} from "./respostasWall";

// Perguntas prontas do Wall: cada uma busca o que precisa e devolve o balão da resposta.
// null = a busca falhou (o chat mostra a mensagem de erro).

// busca: texto da busca da tela da conta (título, observação ou valor), pelo ?busca=
type Filtros = Periodo & Partial<FiltrosMovimentacao> & { busca?: string };
type Contexto = { conta: ContaBancaria; moeda: (valor: number) => string };
export type Resposta = {
  texto: React.ReactNode;
  // botões de continuação (escolher categoria, conta, taxa…)
  opcoes?: { rotulo: string; responder: () => Promise<Resposta | null> }[];
  ver?: Filtros; // "Ver na tela": abre a tela da conta com estes filtros (rotaTela)
};
type Pergunta = {
  texto: string;
  responder: (ctx: Contexto) => Promise<Resposta | null>;
};

// início do histórico, como a linha de saldo do Dashboard
const HISTORICO = dayjs("2000-01-01T00:00");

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

const buscarCategorias = (idConta: number) =>
  Conecta<CategoriaResponse>(`/Contas/${idConta}/Categorias`, "GET").then(
    (r) =>
      r.sucesso ? (r.dados?.conteudo ?? []) : r.status === 404 ? [] : null,
  );

const contasAtivas = () =>
  buscarContas().then((r) => (r.sucesso && r.dados ? r.dados.conteudo : null));

const dia = (m: Mov) => dayjs(m.dthrMovimentacao).format("DD/MM");
const plural = (n: number, palavra: string) =>
  `${n} ${palavra}${n === 1 ? "" : "s"}`;
const sinal = (m: Mov, moeda: Contexto["moeda"]) =>
  `${m.tipo === 0 ? "+" : "−"}${moeda(m.valor)}`;

// botões com as categorias da conta (e "Sem categoria"); escolher chama `responder`
const escolherCategoria = async (
  idConta: number,
  pergunta: string,
  responder: (c: {
    idCategoria: number;
    nome: string;
  }) => Promise<Resposta | null>,
): Promise<Resposta | null> => {
  const categorias = await buscarCategorias(idConta);
  if (!categorias) return null;
  return {
    texto: pergunta,
    opcoes: [...categorias, { idCategoria: 0, nome: "Sem categoria" }].map(
      (c) => ({ rotulo: c.nome, responder: () => responder(c) }),
    ),
  };
};

const mediaDosMeses = async (
  { conta, moeda }: Contexto,
  meses: number,
  tipo: "saida" | "entrada",
): Promise<Resposta | null> => {
  const p = mesesAnteriores(meses);
  const movs = await buscarMovimentacoes(conta.idConta, { ...p, tipo });
  if (!movs) return null;
  const { total, media } = mediaMensal(movs, meses, tipo === "saida" ? 1 : 0);
  const verbo = tipo === "saida" ? "você gastou" : "entraram";
  return {
    texto: `Nos últimos ${meses} meses (sem contar o atual) ${verbo} ${moeda(total)} no total: em média ${moeda(media)} por mês.`,
    ver: { ...p, tipo },
  };
};

export const GRUPOS: { titulo: string; perguntas: Pergunta[] }[] = [
  {
    titulo: "Gastos",
    perguntas: [
      {
        texto: "Quanto gastei em cada categoria no último mês?",
        responder: async ({ conta, moeda }) => {
          const p = mesesAnteriores(1);
          const movs = await buscarMovimentacoes(conta.idConta, {
            ...p,
            tipo: "saida",
          });
          if (!movs) return null;
          const { total, categorias } = gastosPorCategoria(movs);
          if (!total) return { texto: "Não encontrei gastos no mês passado." };
          return {
            texto: (
              <>
                No mês passado você gastou {moeda(total)}:
                <RoscaCategorias categorias={categorias} moeda={moeda} />
                <Lista
                  itens={categorias.map(
                    (c) => `${c.nome}: ${moeda(c.valor)} (${c.porcentagem}%)`,
                  )}
                />
                {categorias.length > 1 &&
                  "Uma movimentação com várias categorias conta em cada uma delas."}
              </>
            ),
            ver: { ...p, tipo: "saida" },
          };
        },
      },
      {
        texto: "Qual foi a média de gastos nos últimos 3 meses?",
        responder: (ctx) => mediaDosMeses(ctx, 3, "saida"),
      },
      {
        texto: "Qual foi a média de gastos no último ano?",
        responder: (ctx) => mediaDosMeses(ctx, 12, "saida"),
      },
      {
        texto: "Estou gastando mais que o normal este mês?",
        responder: async ({ conta, moeda }) => {
          const hoje = dayjs();
          const p = periodo(hoje.startOf("month"), hoje.endOf("day"));
          const [atual, anteriores] = await Promise.all([
            buscarMovimentacoes(conta.idConta, { ...p, tipo: "saida" }),
            buscarMovimentacoes(conta.idConta, {
              ...mesesAnteriores(3),
              tipo: "saida",
            }),
          ]);
          if (!atual || !anteriores) return null;
          const r = ritmoDoMes(atual, anteriores, 3, hoje);
          const comparacao =
            r.diferenca === null
              ? "Não há gastos nos 3 meses anteriores para comparar."
              : r.diferenca === 0
                ? "Você está no ritmo de sempre."
                : `Você está gastando ${Math.abs(r.diferenca)}% ${r.diferenca > 0 ? "a mais" : "a menos"} que o normal.`;
          return {
            texto: `Até hoje (dia ${hoje.date()}) você gastou ${moeda(r.gasto)} neste mês. Nos 3 meses anteriores, até o mesmo dia, a média foi ${moeda(r.media)}. ${comparacao}`,
            ver: { ...p, tipo: "saida" },
          };
        },
      },
      {
        texto: "Qual categoria mais cresceu?",
        responder: async ({ conta, moeda }) => {
          const [passado, anteriores] = await Promise.all([
            buscarMovimentacoes(conta.idConta, {
              ...mesesAnteriores(1),
              tipo: "saida",
            }),
            buscarMovimentacoes(conta.idConta, {
              ...mesesAnteriores(3, dayjs(), 1),
              tipo: "saida",
            }),
          ]);
          if (!passado || !anteriores) return null;
          const v = variacaoCategorias(passado, anteriores, 3);
          const linha = (c: (typeof v)[number]) =>
            `${c.nome}: ${moeda(c.atual)} (média ${moeda(c.media)})`;
          const subiram = v.filter((c) => c.diferenca > 0).slice(0, 3);
          const cairam = v
            .filter((c) => c.diferenca < 0)
            .slice(-3)
            .reverse();
          if (!subiram.length && !cairam.length)
            return { texto: "Não encontrei gastos para comparar." };
          return {
            texto: (
              <>
                Mês passado contra a média dos 3 meses antes dele.
                {subiram.length > 0 && (
                  <>
                    <br />
                    Subiram:
                    <Lista itens={subiram.map(linha)} />
                  </>
                )}
                {cairam.length > 0 && (
                  <>
                    Caíram:
                    <Lista itens={cairam.map(linha)} />
                  </>
                )}
              </>
            ),
          };
        },
      },
      {
        texto: "Quais foram meus 5 maiores gastos do mês?",
        responder: async ({ conta, moeda }) => {
          const p = periodoDoMes();
          const movs = await buscarMovimentacoes(conta.idConta, {
            ...p,
            tipo: "saida",
          });
          if (!movs) return null;
          const maiores = maioresGastos(movs);
          if (!maiores.length) return { texto: "Não há gastos neste mês." };
          return {
            texto: (
              <>
                Os maiores gastos deste mês (pendentes incluídos):
                <Lista
                  itens={maiores.map(
                    (m) => `${m.titulo}: ${moeda(m.valor)} (${dia(m)})`,
                  )}
                />
              </>
            ),
            ver: { ...p, tipo: "saida" },
          };
        },
      },
      {
        texto: "Quais gastos se repetem todo mês?",
        responder: async ({ conta, moeda }) => {
          const movs = await buscarMovimentacoes(conta.idConta, {
            ...mesesAnteriores(6),
            tipo: "saida",
          });
          if (!movs) return null;
          const recorrentes = gastosRecorrentes(movs);
          if (!recorrentes.length)
            return {
              texto:
                "Não encontrei gastos com o mesmo título em 3 ou mais dos últimos 6 meses.",
            };
          const soma = recorrentes.reduce((s, r) => s + r.media, 0);
          return {
            texto: (
              <>
                Gastos com o mesmo título em pelo menos 3 dos últimos 6 meses:
                <Lista
                  itens={recorrentes.map(
                    (r) =>
                      `${r.titulo}: cerca de ${moeda(r.media)} (em ${r.meses} meses)`,
                  )}
                />
                Juntos, somam cerca de {moeda(soma)} por mês.
              </>
            ),
          };
        },
      },
      {
        texto: "Quanto gastei em uma categoria este ano?",
        responder: ({ conta, moeda }) =>
          escolherCategoria(conta.idConta, "Qual categoria?", async (c) => {
            const hoje = dayjs();
            const p = periodo(hoje.startOf("year"), hoje.endOf("day"));
            const filtros: Filtros = {
              ...p,
              tipo: "saida",
              categorias: [c.idCategoria],
            };
            const movs = await buscarMovimentacoes(conta.idConta, filtros);
            if (!movs) return null;
            const meses = hoje.month() + 1;
            const { total, media } = mediaMensal(movs, meses);
            return {
              texto: `Em ${hoje.year()}, até hoje, você gastou ${moeda(total)} em ${c.nome}: em média ${moeda(media)} por mês (${meses === 1 ? "1 mês" : `${meses} meses`}).`,
              ver: filtros,
            };
          }),
      },
    ],
  },
  {
    titulo: "Entradas e sobra",
    perguntas: [
      {
        texto: "Quanto entra por mês, em média?",
        responder: (ctx) => mediaDosMeses(ctx, 12, "entrada"),
      },
      {
        texto: "Quanto sobrou por mês no último ano?",
        responder: async ({ conta, moeda }) => {
          const p = mesesAnteriores(12);
          const movs = await buscarMovimentacoes(conta.idConta, p);
          if (!movs) return null;
          const s = sobraPorMes(movs, p);
          return {
            texto: (
              <>
                Entradas menos saídas de cada mês, nos últimos 12 meses:
                <BarrasSobra meses={s.meses} moeda={moeda} />
                <Lista
                  itens={[
                    `Média: ${moeda(s.media)} por mês`,
                    `Melhor mês: ${s.melhor.rotulo} (${moeda(s.melhor.sobra)})`,
                    `Pior mês: ${s.pior.rotulo} (${moeda(s.pior.sobra)})`,
                  ]}
                />
              </>
            ),
          };
        },
      },
      {
        texto: "Quanto posso gastar por dia até o fim do mês?",
        responder: async ({ conta, moeda }) => {
          const fim = dayjs().endOf("month");
          const movs = await buscarMovimentacoes(conta.idConta, {
            ...periodo(HISTORICO, fim),
            status: "pendente",
          });
          if (!movs) return null;
          const { saldoPrevisto } = resumoPendentes(movs, conta.saldoAtual);
          const { dias, valor } = gastoPorDia(saldoPrevisto);
          if (saldoPrevisto <= 0)
            return {
              texto: `Contando as pendentes até o fim do mês, a conta deve fechar com ${moeda(saldoPrevisto)}. O ideal é não gastar mais neste mês.`,
            };
          return {
            texto: `Contando as pendentes até o fim do mês, a conta deve fechar com ${moeda(saldoPrevisto)}. Dá para gastar ${moeda(valor)} por dia nos ${plural(dias, "dia")} que faltam (hoje incluído) sem ficar no negativo.`,
          };
        },
      },
      {
        texto: "Se eu guardar o que sobra, quanto terei em 1 ano?",
        responder: async ({ conta, moeda }) => {
          const p = mesesAnteriores(12);
          const movs = await buscarMovimentacoes(conta.idConta, p);
          if (!movs) return null;
          const { media } = sobraPorMes(movs, p);
          if (media <= 0)
            return {
              texto: `Nos últimos 12 meses, em média, não sobrou dinheiro (${moeda(media)} por mês).`,
            };
          const simular = async (taxa: number): Promise<Resposta> => {
            const r = calcularJuros({
              valorInicial: 0,
              aporteMensal: media,
              taxa,
              unidadeTaxa: "ano",
              periodo: 12,
              unidadePeriodo: "meses",
            });
            return {
              texto: (
                <>
                  Guardando {moeda(media)} por mês durante 12 meses
                  {taxa ? `, rendendo ${taxa}% ao ano` : ", sem rendimento"}:
                  <Lista
                    itens={[
                      `Guardado: ${moeda(r.investido)}`,
                      `Juros: ${moeda(r.juros)}`,
                      <b key="t">Total: {moeda(r.montante)}</b>,
                    ]}
                  />
                  Para simular outros valores, use Juros compostos no menu
                  lateral.
                </>
              ),
            };
          };
          return {
            texto: `Nos últimos 12 meses sobrou, em média, ${moeda(media)} por mês. Quanto esse dinheiro renderia?`,
            opcoes: [0, 6, 10, 12].map((taxa) => ({
              rotulo: taxa ? `${taxa}% ao ano` : "Sem rendimento",
              responder: () => simular(taxa),
            })),
          };
        },
      },
    ],
  },
  {
    titulo: "Pendentes",
    perguntas: [
      {
        texto: "Quantas movimentações estão pendentes para este mês?",
        responder: async ({ conta, moeda }) => {
          const filtros: Filtros = { ...periodoDoMes(), status: "pendente" };
          const movs = await buscarMovimentacoes(conta.idConta, filtros);
          if (!movs) return null;
          const p = resumoPendentes(movs, conta.saldoAtual);
          if (!p.quantidade)
            return { texto: "Não há movimentações pendentes neste mês." };
          return {
            texto: (
              <>
                Há {plural(p.quantidade, "pendente")} neste mês:
                <Lista
                  itens={[
                    `${p.qtdEntradas} de entrada: ${moeda(p.entradas)}`,
                    `${p.qtdSaidas} de saída: ${moeda(p.saidas)}`,
                  ]}
                />
                Se todas forem concluídas, o saldo da conta vai de{" "}
                {moeda(conta.saldoAtual)} para <b>{moeda(p.saldoPrevisto)}</b>.
              </>
            ),
            ver: filtros,
          };
        },
      },
      {
        texto: "O que vence nos próximos 7 dias?",
        responder: async ({ conta, moeda }) => {
          const agora = dayjs();
          const filtros: Filtros = {
            ...periodo(agora, agora.add(7, "day").endOf("day")),
            status: "pendente",
          };
          const movs = await buscarMovimentacoes(conta.idConta, filtros);
          if (!movs) return null;
          const { itens, primeiroNegativo } = proximosVencimentos(
            movs,
            conta.saldoAtual,
          );
          if (!itens.length)
            return { texto: "Nada vence nos próximos 7 dias." };
          return {
            texto: (
              <>
                Saldo hoje: {moeda(conta.saldoAtual)}. Nos próximos 7 dias:
                <Lista
                  itens={itens.map(
                    ({ mov, saldoDepois }) =>
                      `${dia(mov)} ${mov.titulo}: ${sinal(mov, moeda)} → saldo ${moeda(saldoDepois)}`,
                  )}
                />
                {primeiroNegativo ? (
                  <b>
                    Atenção: o saldo fica negativo em{" "}
                    {dia(primeiroNegativo.mov)}.
                  </b>
                ) : (
                  "O saldo não fica negativo nesses dias."
                )}{" "}
                As atrasadas não entram nesta conta.
              </>
            ),
            ver: filtros,
          };
        },
      },
      {
        texto: "O que vence no próximo mês?",
        responder: async ({ conta, moeda }) => {
          const inicio = dayjs().add(1, "month").startOf("month");
          const filtros: Filtros = {
            ...periodo(inicio, inicio.endOf("month")),
            status: "pendente",
          };
          // as pendentes até o fim deste mês (atrasadas incluídas) formam o saldo de partida
          const movs = await buscarMovimentacoes(conta.idConta, {
            ...periodo(HISTORICO, inicio.endOf("month")),
            status: "pendente",
          });
          if (!movs) return null;
          const antes = movs.filter((m) =>
            dayjs(m.dthrMovimentacao).isBefore(inicio),
          );
          const saldoInicio = resumoPendentes(
            antes,
            conta.saldoAtual,
          ).saldoPrevisto;
          const doMes = movs.filter((m) => !antes.includes(m));
          const nomeMes = inicio.format("MM/YYYY");
          if (!doMes.length)
            return { texto: `Nada pendente vence em ${nomeMes}.` };
          const { itens, primeiroNegativo } = proximosVencimentos(
            doMes,
            saldoInicio,
          );
          const t = totais(doMes);
          const MAXIMO = 15;
          return {
            texto: (
              <>
                Em {nomeMes} vencem {doMes.length}: a receber{" "}
                {moeda(t.entradas)} · a pagar {moeda(t.saidas)}. O mês deve
                começar com {moeda(saldoInicio)} (saldo atual mais as pendentes
                até o fim deste mês).
                <Lista
                  itens={itens
                    .slice(0, MAXIMO)
                    .map(
                      ({ mov, saldoDepois }) =>
                        `${dia(mov)} ${mov.titulo}: ${sinal(mov, moeda)} → saldo ${moeda(saldoDepois)}`,
                    )}
                />
                {itens.length > MAXIMO && `E mais ${itens.length - MAXIMO}. `}
                Saldo no fim do mês:{" "}
                <b>{moeda(itens[itens.length - 1].saldoDepois)}</b>.{" "}
                {primeiroNegativo && (
                  <b>
                    Atenção: o saldo fica negativo em{" "}
                    {dia(primeiroNegativo.mov)}.
                  </b>
                )}
              </>
            ),
            ver: filtros,
          };
        },
      },
      {
        texto: "Tenho alguma conta atrasada?",
        responder: async ({ conta, moeda }) => {
          const filtros: Filtros = {
            ...periodo(HISTORICO, dayjs()),
            status: "pendente",
          };
          const movs = await buscarMovimentacoes(conta.idConta, filtros);
          if (!movs) return null;
          const lista = atrasadas(movs);
          if (!lista.length)
            return { texto: "Nenhuma movimentação atrasada. Tudo em dia!" };
          const { entradas, saidas } = totais(lista);
          return {
            texto: (
              <>
                {lista.length === 1
                  ? "1 movimentação atrasada"
                  : `${lista.length} movimentações atrasadas`}
                :
                <Lista
                  itens={lista
                    .slice(0, 10)
                    .map(
                      (m) =>
                        `${dayjs(m.dthrMovimentacao).format("DD/MM/YYYY")} ${m.titulo}: ${sinal(m, moeda)}`,
                    )}
                />
                {lista.length > 10 && `E mais ${lista.length - 10}. `}A receber:{" "}
                {moeda(entradas)} · a pagar: {moeda(saidas)}.
              </>
            ),
            ver: filtros,
          };
        },
      },
    ],
  },
  {
    titulo: "Conferência",
    perguntas: [
      {
        texto: "Tenho lançamentos duplicados?",
        responder: async ({ conta, moeda }) => {
          const hoje = dayjs();
          const filtros: Filtros = periodo(
            hoje.subtract(2, "month").startOf("month"),
            hoje.endOf("month"),
          );
          const movs = await buscarMovimentacoes(conta.idConta, filtros);
          if (!movs) return null;
          const pares = possiveisDuplicadas(movs);
          if (!pares.length)
            return {
              texto:
                "Não encontrei lançamentos repetidos nos últimos 3 meses (mesmo título e valor com até 3 dias de diferença).",
            };
          return {
            texto: (
              <>
                Possíveis repetidos nos últimos 3 meses (mesmo título e valor,
                até 3 dias de diferença):
                <Lista
                  itens={pares.map(([a, b]) => (
                    <>
                      {a.titulo} {moeda(a.valor)}: {dia(a)} e {dia(b)} ·{" "}
                      {/* só as duas datas e o valor: a tela mostra o par */}
                      <Link
                        component={RouterLink}
                        to={rotaTela(conta.idConta, {
                          ...periodo(
                            dayjs(a.dthrMovimentacao).startOf("day"),
                            dayjs(b.dthrMovimentacao).endOf("day"),
                          ),
                          busca: formatarMoeda(a.valor),
                        })}
                      >
                        ver
                      </Link>
                    </>
                  ))}
                />
              </>
            ),
          };
        },
      },
    ],
  },
  {
    titulo: "Contas",
    perguntas: [
      {
        texto: "Comparar com outra conta",
        responder: async ({ conta, moeda }) => {
          const dados = await contasAtivas();
          if (!dados) return null;
          const outras = dados.contas.filter(
            (c) => c.status === 0 && c.idConta !== conta.idConta,
          );
          if (!outras.length)
            return { texto: "Você não tem outra conta ativa para comparar." };
          const comparar = async (outra: ContaBancaria) => {
            const p = periodoDoMes();
            const [a, b] = await Promise.all(
              [conta, outra].map((c) => buscarMovimentacoes(c.idConta, p)),
            );
            if (!a || !b) return null;
            const linha = (c: ContaBancaria, movs: Mov[]) => {
              const t = totais(movs);
              return (
                <>
                  <b>{c.titulo}</b>: entrou {moeda(t.entradas)}, saiu{" "}
                  {moeda(t.saidas)}, sobra {moeda(t.sobra)}; saldo{" "}
                  {moeda(c.saldoAtual)}
                </>
              );
            };
            return {
              texto: (
                <>
                  Este mês (pendentes incluídos):
                  <Lista itens={[linha(conta, a), linha(outra, b)]} />
                </>
              ),
            };
          };
          return {
            texto: "Com qual conta?",
            opcoes: outras.map((c) => ({
              rotulo: c.titulo,
              responder: () => comparar(c),
            })),
          };
        },
      },
      {
        texto: "Resumo de todas as minhas contas",
        responder: async ({ moeda }) => {
          const dados = await contasAtivas();
          if (!dados) return null;
          const negativas = dados.contas.filter(
            (c) => c.status === 0 && c.saldoAtual < 0,
          );
          const t = somaDasContas(dados.contas);
          return {
            texto: (
              <>
                Somando todas as suas {t.quantidade} contas ativas, inclusive as
                que não entram no saldo da tela inicial:
                <Lista
                  itens={[
                    `Saldo: ${moeda(t.saldo)}`,
                    `Projetado: ${moeda(t.projetado)}`,
                    `A receber: ${moeda(t.aReceber)}`,
                    `A pagar: ${moeda(t.aPagar)}`,
                  ]}
                />
                {negativas.length
                  ? `No negativo: ${negativas.map((c) => `${c.titulo} (${moeda(c.saldoAtual)})`).join(", ")}.`
                  : "Nenhuma conta no negativo."}
              </>
            ),
          };
        },
      },
    ],
  },
];
