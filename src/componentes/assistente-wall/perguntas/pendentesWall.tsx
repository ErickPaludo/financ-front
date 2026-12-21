import React from "react";
import dayjs from "dayjs";
import { Typography } from "@mui/material";

import { periodoDoMes } from "../../../utils/formatacao";
import { BarrasCategorias, EMais, Lista, Valores } from "../pecasWall";
import {
  atrasadas,
  periodo,
  proximosVencimentos,
  resumoPendentes,
  totais,
} from "../respostasWall";
import {
  ateOFim,
  comMovimentacoes,
  dia,
  linhaEntrada,
  linhaSaida,
  MAXIMO_ITENS,
  plural,
  soPendentes,
  valorComCor,
  type GrupoPerguntas,
  type Moeda,
} from "./baseWall";

// "O que vence…": um gráfico para as entradas e outro para as saídas, em ordem de data; abaixo de cada
// barra, o saldo depois daquele vencimento. Vale para todas as perguntas "O que vence" (pedido do usuário)
type Vencimento = ReturnType<typeof proximosVencimentos>["itens"][number];
const vencimentosPorTipo = (itens: Vencimento[], moeda: Moeda) =>
  (
    [
      ["Entradas", 0],
      ["Saídas", 1],
    ] as const
  ).map(([rotulo, tipo]) => {
    const doTipo = itens.filter(({ mov }) => mov.tipo === tipo);
    if (!doTipo.length) return null;
    return (
      <React.Fragment key={rotulo}>
        <Typography variant="body2" sx={{ fontWeight: 600, mt: 1 }}>
          {rotulo} ({doTipo.length})
        </Typography>
        <BarrasCategorias
          categorias={doTipo
            .slice(0, MAXIMO_ITENS)
            .map(({ mov, saldoDepois }, i) => ({
              id: i,
              nome: `${dia(mov)} ${mov.titulo}`,
              valor: mov.valor,
              detalhe: `saldo depois: ${moeda(saldoDepois)}`,
            }))}
          moeda={moeda}
        />
        {doTipo.length > MAXIMO_ITENS && (
          <EMais quantos={doTipo.length - MAXIMO_ITENS} />
        )}
      </React.Fragment>
    );
  });

export const PENDENTES: GrupoPerguntas = {
  titulo: "Pendentes",
  perguntas: [
    {
      texto: "Quantas movimentações estão pendentes para este mês?",
      responder: ({ conta, moeda }) => {
        const filtros = soPendentes(periodoDoMes());
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          const p = resumoPendentes(movs, conta.saldoAtual);
          if (!p.quantidade)
            return { texto: "Não há movimentações pendentes neste mês." };
          return {
            texto: (
              <>
                Há {plural(p.quantidade, "pendente")} neste mês:
                <Valores
                  linhas={[
                    linhaEntrada(`${p.qtdEntradas} de entrada`, moeda(p.entradas)),
                    linhaSaida(`${p.qtdSaidas} de saída`, moeda(p.saidas)),
                  ]}
                />
                Se todas forem concluídas, o saldo da conta vai de{" "}
                {moeda(conta.saldoAtual)} para <b>{moeda(p.saldoPrevisto)}</b>.
              </>
            ),
            ver: filtros,
          };
        });
      },
    },
    {
      texto: "O que vence nos próximos 7 dias?",
      responder: ({ conta, moeda }) => {
        const agora = dayjs();
        const filtros = soPendentes(
          periodo(agora, agora.add(7, "day").endOf("day")),
        );
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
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
                {vencimentosPorTipo(itens, moeda)}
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
        });
      },
    },
    {
      texto: "O que vence no próximo mês?",
      responder: ({ conta, moeda }) => {
        const inicio = dayjs().add(1, "month").startOf("month");
        const filtros = soPendentes(periodo(inicio, inicio.endOf("month")));
        // as pendentes até o fim deste mês (atrasadas incluídas) formam o saldo de partida
        return comMovimentacoes(
          conta.idConta,
          soPendentes(ateOFim(inicio.endOf("month"))),
          (movs) => {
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
            return {
              texto: (
                <>
                  Em {nomeMes} vencem {doMes.length}:
                  <Valores
                    linhas={[
                      linhaEntrada("A receber", moeda(t.entradas)),
                      linhaSaida("A pagar", moeda(t.saidas)),
                      { rotulo: "Começa com", valor: moeda(saldoInicio) },
                    ]}
                  />
                  "Começa com" é o saldo atual mais as pendentes até o fim deste
                  mês.
                  {vencimentosPorTipo(itens, moeda)}
                  <Valores
                    linhas={[
                      {
                        rotulo: "Saldo no fim do mês",
                        valor: moeda(itens[itens.length - 1].saldoDepois),
                        destaque: true,
                      },
                    ]}
                  />
                  {primeiroNegativo && (
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, color: "warning.main" }}
                    >
                      Atenção: o saldo fica negativo em{" "}
                      {dia(primeiroNegativo.mov)}.
                    </Typography>
                  )}
                </>
              ),
              ver: filtros,
            };
          },
        );
      },
    },
    {
      texto: "Tenho alguma conta atrasada?",
      responder: ({ conta, moeda }) => {
        const filtros = soPendentes(ateOFim(dayjs()));
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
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
                <Valores
                  linhas={[
                    linhaEntrada("A receber", moeda(entradas)),
                    linhaSaida("A pagar", moeda(saidas)),
                  ]}
                />
              </>
            ),
            ver: filtros,
          };
        });
      },
    },
  ],
};
