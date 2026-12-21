import dayjs from "dayjs";

import { periodoDoMes } from "../../../utils/formatacao";
import { BarrasCategorias, Lista } from "../pecasWall";
import {
  gastosPorCategoria,
  gastosRecorrentes,
  maioresGastos,
  mediaMensal,
  mesesAnteriores,
  periodo,
  ritmoDoMes,
  variacaoCategorias,
} from "../respostasWall";
import {
  buscarMovimentacoes,
  comMovimentacoes,
  dia,
  escolherCategoria,
  mediaDosMeses,
  soSaidas,
  type Filtros,
  type GrupoPerguntas,
} from "./baseWall";

export const GASTOS: GrupoPerguntas = {
  titulo: "Gastos",
  perguntas: [
    {
      texto: "Quanto gastei em cada categoria no último mês?",
      responder: ({ conta, moeda }) => {
        const filtros = soSaidas(mesesAnteriores(1));
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          const { total, categorias } = gastosPorCategoria(movs);
          if (!total) return { texto: "Não encontrei gastos no mês passado." };
          return {
            texto: (
              <>
                No mês passado você gastou {moeda(total)}:
                <BarrasCategorias categorias={categorias} moeda={moeda} />
                {categorias.length > 1 &&
                  "Uma movimentação com várias categorias conta em cada uma delas."}
              </>
            ),
            ver: filtros,
          };
        });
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
        const filtros = soSaidas(
          periodo(hoje.startOf("month"), hoje.endOf("day")),
        );
        const [atual, anteriores] = await Promise.all([
          buscarMovimentacoes(conta.idConta, filtros),
          buscarMovimentacoes(conta.idConta, soSaidas(mesesAnteriores(3))),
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
          texto: (
            <>
              Até hoje (dia {hoje.date()}) você gastou {moeda(r.gasto)} neste
              mês. Nos 3 meses anteriores, até o mesmo dia, a média foi{" "}
              {moeda(r.media)}. {comparacao}
            </>
          ),
          ver: filtros,
        };
      },
    },
    {
      texto: "Qual categoria mais cresceu?",
      responder: async ({ conta, moeda }) => {
        const [passado, anteriores] = await Promise.all([
          buscarMovimentacoes(conta.idConta, soSaidas(mesesAnteriores(1))),
          buscarMovimentacoes(
            conta.idConta,
            soSaidas(mesesAnteriores(3, dayjs(), 1)),
          ),
        ]);
        if (!passado || !anteriores) return null;
        const v = variacaoCategorias(passado, anteriores, 3);
        // barra = gasto do mês passado; embaixo, a média e a diferença
        const barra = (c: (typeof v)[number]) => ({
          id: c.id,
          nome: c.nome,
          cor: c.cor,
          valor: c.atual,
          detalhe: `média ${moeda(c.media)} · ${c.diferenca > 0 ? "+" : "−"}${moeda(Math.abs(c.diferenca))}`,
        });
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
                  <BarrasCategorias
                    categorias={subiram.map(barra)}
                    moeda={moeda}
                  />
                </>
              )}
              {cairam.length > 0 && (
                <>
                  Caíram:
                  <BarrasCategorias
                    categorias={cairam.map(barra)}
                    moeda={moeda}
                  />
                </>
              )}
            </>
          ),
        };
      },
    },
    {
      texto: "Quais foram meus 5 maiores gastos do mês?",
      responder: ({ conta, moeda }) => {
        const filtros = soSaidas(periodoDoMes());
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          const maiores = maioresGastos(movs);
          if (!maiores.length) return { texto: "Não há gastos neste mês." };
          return {
            texto: (
              <>
                Os maiores gastos deste mês (pendentes incluídos):
                <Lista
                  itens={maiores.map((m) => (
                    <>
                      {m.titulo}: {moeda(m.valor)} ({dia(m)})
                    </>
                  ))}
                />
              </>
            ),
            ver: filtros,
          };
        });
      },
    },
    {
      texto: "Quais gastos se repetem todo mês?",
      responder: ({ conta, moeda }) =>
        comMovimentacoes(
          conta.idConta,
          soSaidas(mesesAnteriores(6)),
          (movs) => {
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
                  {/* mesmo gráfico das categorias: título, média por mês e a barra (pedido do usuário) */}
                  <BarrasCategorias
                    categorias={recorrentes.map((r) => ({
                      nome: r.titulo,
                      valor: r.media,
                      detalhe: `média por mês · em ${r.meses} dos últimos 6 meses`,
                    }))}
                    moeda={moeda}
                  />
                  Juntos, somam cerca de {moeda(soma)} por mês.
                </>
              ),
            };
          },
        ),
    },
    {
      texto: "Quanto gastei em uma categoria este ano?",
      responder: ({ conta, moeda }) =>
        escolherCategoria(conta.idConta, "Qual categoria?", (c) => {
          const hoje = dayjs();
          const filtros: Filtros = {
            ...soSaidas(periodo(hoje.startOf("year"), hoje.endOf("day"))),
            categorias: [c.idCategoria],
          };
          return comMovimentacoes(conta.idConta, filtros, (movs) => {
            const meses = hoje.month() + 1;
            const { total, media } = mediaMensal(movs, meses);
            return {
              texto: (
                <>
                  Em {hoje.year()}, até hoje, você gastou {moeda(total)} em{" "}
                  {c.nome}: em média {moeda(media)} por mês (
                  {meses === 1 ? "1 mês" : `${meses} meses`}).
                </>
              ),
              ver: filtros,
            };
          });
        }),
    },
  ],
};
