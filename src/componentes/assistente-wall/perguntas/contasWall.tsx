import dayjs from "dayjs";

import { BarrasCategorias, Comparacao, Valores } from "../pecasWall";
import { COR_VALOR } from "../coresWall";
import {
  periodo,
  saldoNoFimDosMeses,
  somaDasContas,
  totais,
} from "../respostasWall";
import type { ContaBancaria } from "../../../models/contas-usuarios/GetContasBancarias";
import { periodoDoMes } from "../../../utils/formatacao";
import {
  buscarMovimentacoes,
  comMovimentacoes,
  contasAtivas,
  linhaEntrada,
  linhaSaida,
  soSaidas,
  type Contexto,
  type Filtros,
  type GrupoPerguntas,
  type Resposta,
} from "./baseWall";

// este mês das duas contas lado a lado, uma coluna por conta (mockup; antes era uma frase só com ; e vírgulas)
const compararContas = async (
  { conta, moeda }: Contexto,
  outra: ContaBancaria,
): Promise<Resposta | null> => {
  const p = periodoDoMes();
  const [a, b] = await Promise.all(
    [conta, outra].map((c) => buscarMovimentacoes(c.idConta, p)),
  );
  if (!a || !b) return null;
  const ta = totais(a);
  const tb = totais(b);
  return {
    texto: (
      <>
        Este mês (pendentes incluídos):
        <Comparacao
          colunas={[conta.titulo, outra.titulo]}
          linhas={[
            {
              rotulo: "Entrou",
              valores: [moeda(ta.entradas), moeda(tb.entradas)],
              cor: COR_VALOR.entrada,
            },
            {
              rotulo: "Saiu",
              valores: [moeda(ta.saidas), moeda(tb.saidas)],
              cor: COR_VALOR.saida,
            },
            {
              rotulo: "Sobra",
              valores: [moeda(ta.sobra), moeda(tb.sobra)],
              cor: COR_VALOR.sobra,
              destaque: true,
            },
            {
              rotulo: "Saldo",
              valores: [moeda(conta.saldoAtual), moeda(outra.saldoAtual)],
            },
          ]}
        />
      </>
    ),
  };
};

export const CONTAS: GrupoPerguntas = {
  titulo: "Contas",
  perguntas: [
    {
      texto: "Qual conta mais gastou no mês?",
      // um GET por conta ativa
      responder: async ({ moeda }) => {
        const dados = await contasAtivas();
        if (!dados) return null;
        const ativas = dados.contas.filter((c) => c.status === 0);
        const p = soSaidas(periodoDoMes());
        const movs = await Promise.all(
          ativas.map((c) => buscarMovimentacoes(c.idConta, p)),
        );
        if (movs.some((m) => !m)) return null;
        const gastos = ativas
          .map((c, i) => ({
            id: c.idConta,
            nome: c.titulo,
            cor: c.cor,
            valor: totais(movs[i]!).saidas,
          }))
          .sort((a, b) => b.valor - a.valor);
        if (!gastos.length || !gastos[0].valor)
          return { texto: "Nenhuma conta teve gastos neste mês." };
        return {
          texto: (
            <>
              Gastos deste mês em cada conta (pendentes incluídos):
              <BarrasCategorias categorias={gastos} moeda={moeda} />A que mais
              gastou foi {gastos[0].nome}.
            </>
          ),
        };
      },
    },
    {
      texto: "Comparar com outra conta",
      responder: async (ctx) => {
        const dados = await contasAtivas();
        if (!dados) return null;
        const outras = dados.contas.filter(
          (c) => c.status === 0 && c.idConta !== ctx.conta.idConta,
        );
        if (!outras.length)
          return { texto: "Você não tem outra conta ativa para comparar." };
        return {
          texto: "Com qual conta?",
          opcoes: outras.map((c) => ({
            rotulo: c.titulo,
            responder: () => compararContas(ctx, c),
          })),
        };
      },
    },
    {
      texto: "Como o saldo evoluiu nos últimos 6 meses?",
      // de trás para frente: saldo atual menos as concluídas depois do fim de cada mês
      responder: ({ conta, moeda }) => {
        const hoje = dayjs();
        const meses = [5, 4, 3, 2, 1, 0].map((n) => hoje.subtract(n, "month"));
        // shortcut: concluídas com data até 5 anos à frente; mais distantes ficam fora da conta
        const filtros: Filtros = {
          ...periodo(
            meses[0].startOf("month"),
            hoje.add(5, "year").endOf("year"),
          ),
          status: "concluido",
        };
        return comMovimentacoes(conta.idConta, filtros, (movs) => {
          const saldos = saldoNoFimDosMeses(movs, conta.saldoAtual, meses);
          const [primeiro] = saldos;
          const ultimo = saldos[saldos.length - 1];
          const diferenca = ultimo.saldo - primeiro.saldo;
          return {
            texto: (
              <>
                Saldo da conta no fim de cada mês (o deste mês é o atual; só as
                concluídas):
                <BarrasCategorias
                  categorias={saldos.map((s) => ({
                    nome: s.rotulo,
                    valor: s.saldo,
                  }))}
                  moeda={moeda}
                />
                {diferenca === 0
                  ? "O saldo ficou igual."
                  : `Desde ${primeiro.rotulo}, o saldo ${diferenca > 0 ? "subiu" : "caiu"} ${moeda(Math.abs(diferenca))}.`}
              </>
            ),
          };
        });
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
              <Valores
                linhas={[
                  { rotulo: "Saldo", valor: moeda(t.saldo), destaque: true },
                  { rotulo: "Projetado", valor: moeda(t.projetado) },
                  linhaEntrada("A receber", moeda(t.aReceber)),
                  linhaSaida("A pagar", moeda(t.aPagar)),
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
};
