import dayjs from "dayjs";
import { Link as RouterLink } from "react-router-dom";
import { Link } from "@mui/material";

import { periodoDoMes } from "../../../utils/formatacao";
import { BarrasCategorias, EMais, Lista } from "../pecasWall";
import { ESTILO_LINK } from "../coresWall";
import {
  gastosForaDoComum,
  periodo,
  possiveisDuplicadas,
} from "../respostasWall";
import {
  ateOFim,
  comMovimentacoes,
  dia,
  MAXIMO_ITENS,
  rotaTela,
  soPendentes,
  soSaidas,
  valorComCor,
  type GrupoPerguntas,
} from "./baseWall";

// pendente com data mais antiga que isto é "esquecida"
const DIAS_ESQUECIDA = 30;

export const CONFERENCIA: GrupoPerguntas = {
  titulo: "Conferência",
  perguntas: [
    {
      texto: "Tem algum gasto fora do comum este mês?",
      // regra: pelo menos 1,5× a média do mesmo título nos 6 meses anteriores, com 2 gastos antes dele
      responder: ({ conta, moeda }) => {
        const inicio = dayjs().startOf("month");
        return comMovimentacoes(
          conta.idConta,
          soSaidas(periodo(inicio.subtract(6, "month"), inicio.endOf("month"))),
          (movs) => {
            const doMes = movs.filter(
              (m) => !dayjs(m.dthrMovimentacao).isBefore(inicio),
            );
            const antes = movs.filter((m) => !doMes.includes(m));
            const fora = gastosForaDoComum(doMes, antes);
            if (!fora.length)
              return {
                texto:
                  "Nenhum gasto deste mês ficou bem acima do costume (1,5 vez a média do mesmo nome nos 6 meses anteriores).",
              };
            return {
              texto: (
                <>
                  Gastos deste mês bem acima do costume (pelo menos 1,5 vez a
                  média do mesmo nome nos 6 meses anteriores):
                  <BarrasCategorias
                    categorias={fora.slice(0, MAXIMO_ITENS).map((f) => ({
                      id: f.mov.id,
                      nome: `${dia(f.mov)} ${f.mov.titulo}`,
                      valor: f.mov.valor,
                      detalhe: `costuma ser ${moeda(f.media)}`,
                    }))}
                    moeda={moeda}
                  />
                  {fora.length > MAXIMO_ITENS && (
                    <EMais quantos={fora.length - MAXIMO_ITENS} />
                  )}
                </>
              ),
              ver: soSaidas(periodoDoMes()),
            };
          },
        );
      },
    },
    {
      texto: "Tenho lançamentos duplicados?",
      responder: ({ conta, moeda }) => {
        const hoje = dayjs();
        const filtros = periodo(
          hoje.subtract(2, "month").startOf("month"),
          hoje.endOf("month"),
        );
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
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
                      {/* as duas datas + a categoria do lançamento (sem categoria: o título);
                          nunca pelo valor (pedido do usuário) */}
                      <Link
                        component={RouterLink}
                        to={rotaTela(conta.idConta, {
                          ...periodo(
                            dayjs(a.dthrMovimentacao).startOf("day"),
                            dayjs(b.dthrMovimentacao).endOf("day"),
                          ),
                          ...(a.categorias.length
                            ? {
                                categorias: a.categorias.map(
                                  (c) => c.idCategoria,
                                ),
                              }
                            : { busca: a.titulo }),
                        })}
                        sx={ESTILO_LINK}
                      >
                        ver
                      </Link>
                    </>
                  ))}
                />
              </>
            ),
          };
        });
      },
    },
    {
      texto: "Tenho lançamentos sem categoria?",
      responder: ({ conta, moeda }) => {
        const hoje = dayjs();
        const p = periodo(
          hoje.subtract(2, "month").startOf("month"),
          hoje.endOf("month"),
        );
        return comMovimentacoes(conta.idConta, p, (movs) => {
          const sem = movs.filter((m) => !m.categorias.length);
          if (!sem.length)
            return {
              texto: "Todos os lançamentos dos últimos 3 meses têm categoria.",
            };
          return {
            texto: (
              <>
                {sem.length === 1
                  ? "1 lançamento sem categoria"
                  : `${sem.length} lançamentos sem categoria`}{" "}
                nos últimos 3 meses:
                <Lista
                  itens={sem.slice(0, MAXIMO_ITENS).map((m) => (
                    <>
                      {dia(m)} {m.titulo}: {valorComCor(m, moeda)}
                    </>
                  ))}
                />
                {sem.length > MAXIMO_ITENS && (
                  <EMais quantos={sem.length - MAXIMO_ITENS} />
                )}
              </>
            ),
            // 0 = "Sem categoria", como no escolherCategoria
            ver: { ...p, categorias: [0] },
          };
        });
      },
    },
    {
      texto: "Tenho pendentes esquecidas?",
      responder: ({ conta, moeda }) => {
        const filtros = soPendentes(
          ateOFim(dayjs().subtract(DIAS_ESQUECIDA, "day").endOf("day")),
        );
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          if (!movs.length)
            return {
              texto: `Nenhuma pendente com mais de ${DIAS_ESQUECIDA} dias.`,
            };
          const lista = [...movs].sort(
            (a, b) =>
              dayjs(a.dthrMovimentacao).valueOf() -
              dayjs(b.dthrMovimentacao).valueOf(),
          );
          return {
            texto: (
              <>
                Pendentes há mais de {DIAS_ESQUECIDA} dias: conclua, altere a
                data ou exclua as que não valem mais.
                <Lista
                  itens={lista.slice(0, MAXIMO_ITENS).map((m) => (
                    <>
                      {dayjs(m.dthrMovimentacao).format("DD/MM/YYYY")}{" "}
                      {m.titulo}: {valorComCor(m, moeda)}
                    </>
                  ))}
                />
                {lista.length > MAXIMO_ITENS && (
                  <EMais quantos={lista.length - MAXIMO_ITENS} />
                )}
              </>
            ),
            ver: filtros,
          };
        });
      },
    },
  ],
};
