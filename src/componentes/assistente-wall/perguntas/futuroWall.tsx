import dayjs, { type Dayjs } from "dayjs";

import { emCentavos, periodoDoMes } from "../../../utils/formatacao";
import { BarrasSobra, Valores } from "../pecasWall";
import {
  periodo,
  previsaoDosMeses,
  proximosVencimentos,
  sobraPorMes,
  totais,
  type Periodo,
} from "../respostasWall";
import {
  ateOFim,
  buscarMovimentacoes,
  comMovimentacoes,
  linhaEntrada,
  linhaSaida,
  linhaSobra,
  soPendentes,
  type Contexto,
  type GrupoPerguntas,
  type Moeda,
  type Pergunta,
  type Resposta,
} from "./baseWall";

// Aba "Futuro" (pedido do usuário): considera o que ainda não foi pago, só o que já está lançado
// (pendentes e agendadas). Sem estimativa do que não foi lançado (pedido do usuário).

const NOMES_MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];
const nomeMes = (m: Dayjs) => `${NOMES_MESES[m.month()]} de ${m.year()}`;
const mesesDesde = (inicio: Dayjs, quantos: number) =>
  Array.from({ length: quantos }, (_, i) =>
    inicio.startOf("month").add(i, "month"),
  );

// duas buscas: o período (tudo) e as pendentes até o fim dele (atrasadas incluídas, para o saldo)
const buscarPrevisao = async ({ conta }: Contexto, meses: Dayjs[]) => {
  const fim = meses[meses.length - 1].endOf("month");
  const [doPeriodo, pendentes] = await Promise.all([
    buscarMovimentacoes(conta.idConta, periodo(meses[0], fim)),
    buscarMovimentacoes(conta.idConta, soPendentes(ateOFim(fim))),
  ]);
  if (!doPeriodo || !pendentes) return null;
  return previsaoDosMeses(doPeriodo, pendentes, meses, conta.saldoAtual);
};
type Previsao = NonNullable<Awaited<ReturnType<typeof buscarPrevisao>>>;

const somar = (prev: Previsao) => {
  const entradas = emCentavos(prev.reduce((s, p) => s + p.entradas, 0));
  const saidas = emCentavos(prev.reduce((s, p) => s + p.saidas, 0));
  return { entradas, saidas, sobra: emCentavos(entradas - saidas) };
};

const periodoDe = (prev: Previsao): Periodo =>
  periodo(prev[0].mes, prev[prev.length - 1].mes.endOf("month"));

// totais do período e saldo no fim; com vários meses, a sobra de cada um e o mais apertado
const respostaPrevisao = (
  prev: Previsao,
  moeda: Moeda,
  titulo: string,
): Resposta => {
  const t = somar(prev);
  const fim = prev[prev.length - 1];
  const apertado =
    prev.length > 1
      ? [...prev].sort((a, b) => a.sobra - b.sobra)[0]
      : undefined;
  return {
    texto: (
      <>
        {titulo}
        <Valores
          linhas={[
            linhaEntrada("Entra", moeda(t.entradas)),
            linhaSaida("Sai", moeda(t.saidas)),
            linhaSobra(moeda(t.sobra)),
            { rotulo: "Saldo no fim", valor: moeda(fim.saldo) },
          ]}
        />
        {prev.length > 1 && (
          <>
            Sobra de cada mês:
            <BarrasSobra
              meses={prev.map((p) => ({
                rotulo: p.mes.format("MM/YY"),
                sobra: p.sobra,
              }))}
              moeda={moeda}
            />
          </>
        )}
        {apertado &&
          `Mês mais apertado: ${nomeMes(apertado.mes)}, com sobra de ${moeda(apertado.sobra)}. `}
        Considera só o que já está lançado na conta (pendentes e agendadas).
      </>
    ),
    ver: periodoDe(prev),
  };
};

const preverMeses = async (
  ctx: Contexto,
  meses: Dayjs[],
  titulo: string,
): Promise<Resposta | null> => {
  const prev = await buscarPrevisao(ctx, meses);
  return prev && respostaPrevisao(prev, ctx.moeda, titulo);
};

const hoje = () => dayjs();

// mês escolhido: já passou = o que aconteceu; este ou futuro = previsão
const comoFoiOuSeraMes = (ctx: Contexto, mes: Dayjs) => {
  if (mes.endOf("month").isBefore(hoje().startOf("month"))) {
    const p = periodoDoMes(mes);
    return comMovimentacoes(ctx.conta.idConta, p, (movs) => {
      const t = totais(movs);
      return {
        texto: (
          <>
            Como foi {nomeMes(mes)}:
            <Valores
              linhas={[
                linhaEntrada("Entrou", ctx.moeda(t.entradas)),
                linhaSaida("Saiu", ctx.moeda(t.saidas)),
                linhaSobra(ctx.moeda(t.sobra)),
              ]}
            />
          </>
        ),
        ver: p,
      };
    });
  }
  return preverMeses(
    ctx,
    [mes.startOf("month")],
    mes.isSame(hoje(), "month")
      ? `Como vai fechar ${nomeMes(mes)}:`
      : `Como vai ser ${nomeMes(mes)}:`,
  );
};

// o que aconteceu no ano, mês a mês; o atual vai até o fim deste mês, pendentes dele incluídos,
// como "Como foi o mês?" (os meses que faltam apareceriam zerados e virariam o pior mês)
const comoFoiAno = (ctx: Contexto, ano: number): Promise<Resposta | null> => {
  const inicio = dayjs(`${ano}-01-01T00:00`);
  const atual = ano === hoje().year();
  const p = periodo(
    inicio,
    (atual ? hoje() : inicio).endOf(atual ? "month" : "year"),
  );
  return comMovimentacoes(ctx.conta.idConta, p, (movs) => {
    const t = totais(movs);
    const s = sobraPorMes(movs, p);
    return {
      texto: (
        <>
          Como foi {ano}
          {atual && ` até ${nomeMes(hoje())}, pendentes incluídos`}:
          <Valores
            linhas={[
              linhaEntrada("Entrou", ctx.moeda(t.entradas)),
              linhaSaida("Saiu", ctx.moeda(t.saidas)),
              linhaSobra(ctx.moeda(t.sobra)),
              ...(atual
                ? [
                    {
                      rotulo: "Saldo atual",
                      valor: ctx.moeda(ctx.conta.saldoAtual),
                    },
                  ]
                : []),
            ]}
          />
          Sobra de cada mês:
          <BarrasSobra meses={s.meses} moeda={ctx.moeda} />
          Melhor mês: {s.melhor.rotulo} ({ctx.moeda(s.melhor.sobra)}). Pior mês:{" "}
          {s.pior.rotulo} ({ctx.moeda(s.pior.sobra)}).
        </>
      ),
      ver: p,
      ...(atual && {
        opcoes: [
          {
            rotulo: "E o ano passado?",
            responder: () => comoFoiAno(ctx, ano - 1),
          },
          {
            rotulo: "E o ano que vem?",
            responder: () => comoFoiOuSeraAno(ctx, ano + 1),
          },
        ],
      }),
    };
  });
};

// ano escolhido: já passou = o que aconteceu; este ou futuro = previsão (no ano atual, os meses que
// já passaram entram como foram)
const comoFoiOuSeraAno = (ctx: Contexto, ano: number) =>
  ano < hoje().year()
    ? comoFoiAno(ctx, ano)
    : preverMeses(
        ctx,
        mesesDesde(dayjs(`${ano}-01-01T00:00`), 12),
        ano === hoje().year()
          ? `Como vai fechar ${ano}:`
          : `Como vai ser ${ano}:`,
      );

// anos para escolher: 3 para trás e 2 para a frente
const anosParaEscolher = () =>
  Array.from({ length: 6 }, (_, i) => hoje().year() - 3 + i);

// ficam na aba "Entradas e sobra" (pedido do usuário): também mostram o que já passou
export const COMO_FOI_UM_MES: Pergunta = {
  texto: "Como foi ou como vai ser um mês?",
  responder: async (ctx) => ({
    texto: "De qual ano?",
    opcoes: anosParaEscolher().map((ano) => ({
      rotulo: String(ano),
      responder: async () => ({
        texto: `Qual mês de ${ano}?`,
        opcoes: NOMES_MESES.map((nome, i) => ({
          rotulo: nome[0].toUpperCase() + nome.slice(1, 3),
          responder: () =>
            comoFoiOuSeraMes(ctx, dayjs(`${ano}-01-01T00:00`).month(i)),
        })),
      }),
    })),
  }),
};

export const COMO_FOI_O_ANO: Pergunta = {
  texto: "Como foi o ano?",
  responder: (ctx) => comoFoiAno(ctx, hoje().year()),
};

export const COMO_FOI_UM_ANO: Pergunta = {
  texto: "Como foi ou como vai ser um ano?",
  responder: async (ctx) => ({
    texto: "Qual ano?",
    opcoes: anosParaEscolher().map((ano) => ({
      rotulo: String(ano),
      responder: () => comoFoiOuSeraAno(ctx, ano),
    })),
  }),
};

export const FUTURO: GrupoPerguntas = {
  titulo: "Futuro",
  perguntas: [
    {
      texto: "Como vai ser o próximo mês?",
      responder: (ctx) => {
        const mes = hoje().add(1, "month").startOf("month");
        return preverMeses(ctx, [mes], `Como vai ser ${nomeMes(mes)}:`);
      },
    },
    {
      texto: "Quando meu saldo fica negativo?",
      // dia a dia pelas pendentes
      responder: async ({ conta, moeda }) => {
        const filtros = soPendentes(
          ateOFim(hoje().add(11, "month").endOf("month")),
        );
        const pendentes = await buscarMovimentacoes(conta.idConta, filtros);
        if (!pendentes) return null;
        const { primeiroNegativo } = proximosVencimentos(
          pendentes,
          conta.saldoAtual,
        );
        return {
          texto: primeiroNegativo
            ? `Pelo que está lançado, seu saldo (hoje ${moeda(conta.saldoAtual)}) fica negativo em ${dayjs(primeiroNegativo.mov.dthrMovimentacao).format("DD/MM/YYYY")}, com ${primeiroNegativo.mov.titulo}.`
            : `Pelo que está lançado, seu saldo (hoje ${moeda(conta.saldoAtual)}) não fica negativo nos próximos 12 meses.`,
          ver: filtros,
        };
      },
    },
    {
      texto: "Como vão ser os próximos 6 meses?",
      responder: (ctx) =>
        preverMeses(
          ctx,
          mesesDesde(hoje().add(1, "month"), 6),
          "Os próximos 6 meses, somados:",
        ),
    },
    {
      texto: "Como vai ser o ano que vem?",
      responder: (ctx) => comoFoiOuSeraAno(ctx, hoje().year() + 1),
    },
  ],
};
