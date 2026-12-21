import dayjs from "dayjs";

import { periodoDoMes } from "../../../utils/formatacao";
import { BarrasCategorias, EMais, Lista, Valores } from "../pecasWall";
import {
  gastoPorDiaDaSemana,
  gastoPorMes,
  gastosPorCategoria,
  gastosRecorrentes,
  maioresGastos,
  mediaMensal,
  mesesAnteriores,
  periodo,
  type Periodo,
  ritmoDoMes,
  totais,
  totalGuardado,
  variacaoCategorias,
} from "../respostasWall";
import {
  buscarMovimentacoes,
  comMovimentacoes,
  dia,
  escolherCategoria,
  MAXIMO_ITENS,
  mediaDosMeses,
  plural,
  soSaidas,
  type Contexto,
  type Filtros,
  type GrupoPerguntas,
  type Resposta,
} from "./baseWall";

// "coisas pequenas": gastos abaixo deste valor
const LIMITE_PEQUENO = 50;

// gastos de um período curto (hoje, semana): total e a lista, do maior para o menor, pendentes incluídos
const gastosNoPeriodo = (
  { conta, moeda }: Contexto,
  p: Periodo,
  quando: string,
): Promise<Resposta | null> => {
  const filtros = soSaidas(p);
  return comMovimentacoes(conta.idConta, filtros, (movs) => {
    const gastos = maioresGastos(movs, movs.length);
    if (!gastos.length) return { texto: `Não encontrei gastos ${quando}.` };
    const total = gastos.reduce((s, m) => s + m.valor, 0);
    return {
      texto: (
        <>
          {quando[0].toUpperCase() + quando.slice(1)} você gastou {moeda(total)}{" "}
          (pendentes incluídos):
          <Lista
            itens={gastos.slice(0, MAXIMO_ITENS).map((m) => (
              <>
                {m.titulo}: {moeda(m.valor)} ({dia(m)})
              </>
            ))}
          />
          {gastos.length > MAXIMO_ITENS && (
            <EMais quantos={gastos.length - MAXIMO_ITENS} />
          )}
        </>
      ),
      ver: filtros,
    };
  });
};

export const GASTOS: GrupoPerguntas = {
  titulo: "Gastos",
  perguntas: [
    {
      texto: "O que gastei hoje?",
      responder: (ctx) =>
        gastosNoPeriodo(
          ctx,
          periodo(dayjs().startOf("day"), dayjs().endOf("day")),
          "hoje",
        ),
    },
    {
      texto: "O que gastei ontem?",
      responder: (ctx) => {
        const ontem = dayjs().subtract(1, "day");
        return gastosNoPeriodo(
          ctx,
          periodo(ontem.startOf("day"), ontem.endOf("day")),
          "ontem",
        );
      },
    },
    {
      texto: "O que gastei na semana?",
      // últimos 7 dias, hoje incluído
      responder: (ctx) =>
        gastosNoPeriodo(
          ctx,
          periodo(
            dayjs().subtract(6, "day").startOf("day"),
            dayjs().endOf("day"),
          ),
          "nos últimos 7 dias",
        ),
    },
    {
      texto: "Estou gastando mais que no mês passado?",
      // até o mesmo dia nos dois meses (dayjs leva 31/03 para 28/02), pendentes incluídos
      responder: async ({ conta, moeda }) => {
        const hoje = dayjs();
        const mesmoDia = hoje.subtract(1, "month");
        const filtros = soSaidas(
          periodo(hoje.startOf("month"), hoje.endOf("day")),
        );
        const [atual, passado] = await Promise.all([
          buscarMovimentacoes(conta.idConta, filtros),
          buscarMovimentacoes(
            conta.idConta,
            soSaidas(periodo(mesmoDia.startOf("month"), mesmoDia.endOf("day"))),
          ),
        ]);
        if (!atual || !passado) return null;
        const a = totais(atual).saidas;
        const b = totais(passado).saidas;
        const diferenca = b ? Math.round((a / b - 1) * 100) : null;
        return {
          texto: (
            <>
              Até o dia {hoje.date()} (pendentes incluídos):
              <Valores
                linhas={[
                  { rotulo: "Este mês", valor: moeda(a), destaque: true },
                  { rotulo: "Mês passado", valor: moeda(b) },
                ]}
              />
              {diferenca === null
                ? "No mês passado não houve gastos até este dia."
                : diferenca === 0
                  ? "Você está gastando o mesmo que no mês passado."
                  : `Você está gastando ${Math.abs(diferenca)}% ${diferenca > 0 ? "a mais" : "a menos"} que no mês passado.`}
            </>
          ),
          ver: filtros,
        };
      },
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
      texto: "Quanto gastei com coisas pequenas este mês?",
      responder: ({ conta, moeda }) => {
        const filtros = soSaidas(periodoDoMes());
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          const total = totais(movs).saidas;
          const pequenos = movs.filter(
            (m) => m.tipo === 1 && m.valor < LIMITE_PEQUENO,
          );
          if (!pequenos.length)
            return {
              texto: `Nenhum gasto abaixo de ${moeda(LIMITE_PEQUENO)} neste mês.`,
            };
          const soma = totais(pequenos).saidas;
          return {
            texto: (
              <>
                Gastos abaixo de {moeda(LIMITE_PEQUENO)} neste mês (pendentes
                incluídos):
                <Valores
                  linhas={[
                    {
                      rotulo: plural(pequenos.length, "gasto"),
                      valor: moeda(soma),
                      destaque: true,
                    },
                    { rotulo: "Todos os gastos do mês", valor: moeda(total) },
                  ]}
                />
                Os pequenos são {Math.round((soma / total) * 100)}% do que você
                gastou no mês.
              </>
            ),
            ver: filtros,
          };
        });
      },
    },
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
      texto: "Qual foi a média de gastos nos últimos 3 meses?",
      responder: (ctx) => mediaDosMeses(ctx, 3, "saida"),
    },
    {
      texto: "Qual foi a média de gastos no último ano?",
      responder: (ctx) => mediaDosMeses(ctx, 12, "saida"),
    },
    {
      texto: "Em qual mês do último ano eu mais gastei?",
      responder: ({ conta, moeda }) => {
        const filtros = soSaidas(mesesAnteriores(12));
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          const { meses, maior, menor } = gastoPorMes(movs, filtros);
          if (!maior.valor)
            return { texto: "Não encontrei gastos nos últimos 12 meses." };
          return {
            texto: (
              <>
                Gastos de cada mês, nos últimos 12 meses:
                <BarrasCategorias
                  categorias={meses.map((m) => ({
                    nome: m.rotulo,
                    valor: m.valor,
                  }))}
                  moeda={moeda}
                />
                <Valores
                  linhas={[
                    {
                      rotulo: `Maior (${maior.rotulo})`,
                      valor: moeda(maior.valor),
                      destaque: true,
                    },
                    {
                      rotulo: `Menor (${menor.rotulo})`,
                      valor: moeda(menor.valor),
                    },
                  ]}
                />
              </>
            ),
            ver: filtros,
          };
        });
      },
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
    {
      texto: "Em que dia da semana eu mais gasto?",
      responder: ({ conta, moeda }) =>
        comMovimentacoes(
          conta.idConta,
          soSaidas(mesesAnteriores(3)),
          (movs) => {
            const dias = gastoPorDiaDaSemana(movs);
            const maior = [...dias].sort((a, b) => b.valor - a.valor)[0];
            if (!maior.valor)
              return { texto: "Não encontrei gastos nos últimos 3 meses." };
            return {
              texto: (
                <>
                  Gastos por dia da semana, nos últimos 3 meses (sem contar o
                  atual):
                  <BarrasCategorias
                    categorias={dias.map((d) => ({
                      nome: d.nome,
                      valor: d.valor,
                    }))}
                    moeda={moeda}
                  />
                  O dia em que você mais gasta é {maior.nome.toLowerCase()}.
                </>
              ),
            };
          },
        ),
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
      texto: "Quanto gastei com um nome?",
      responder: async ({ conta, moeda }) => ({
        texto:
          "Qual o nome do gasto? Vale parte do nome (ex.: ifood, uber, farmácia).",
        digitar: {
          rotulo: "Nome do gasto",
          responder: (nome) => {
            const hoje = dayjs();
            const filtros = soSaidas(
              periodo(hoje.startOf("year"), hoje.endOf("day")),
            );
            return comMovimentacoes(conta.idConta, filtros, (movs) => {
              const ano = totalGuardado(movs, nome);
              if (!ano.quantidade)
                return {
                  texto: `Não encontrei gastos com "${nome}" no nome em ${hoje.year()}.`,
                };
              const mes = totalGuardado(
                movs.filter((m) =>
                  dayjs(m.dthrMovimentacao).isSame(hoje, "month"),
                ),
                nome,
              );
              return {
                texto: (
                  <>
                    Gastos com "{nome}" no nome (pendentes incluídos):
                    <Valores
                      linhas={[
                        {
                          rotulo: `Este mês (${plural(mes.quantidade, "gasto")})`,
                          valor: moeda(mes.total),
                        },
                        {
                          rotulo: `Em ${hoje.year()} (${plural(ano.quantidade, "gasto")})`,
                          valor: moeda(ano.total),
                          destaque: true,
                        },
                      ]}
                    />
                  </>
                ),
                ver: { ...filtros, busca: nome },
              };
            });
          },
        },
      }),
    },
  ],
};
