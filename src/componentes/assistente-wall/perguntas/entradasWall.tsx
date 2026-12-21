import dayjs from "dayjs";

import { periodoDoMes } from "../../../utils/formatacao";
import { calcularJuros } from "../../painel-juros/jurosCompostos";
import { BarrasCategorias, BarrasSobra, Lista, Valores } from "../pecasWall";
import {
  gastoPorDia,
  gastosPorCategoria,
  mesesAnteriores,
  resumoPendentes,
  sobraPorMes,
  totais,
  totalGuardado,
  type Mov,
} from "../respostasWall";
import {
  ateOFim,
  buscarMovimentacoes,
  comMovimentacoes,
  escolherCategoria,
  linhaEntrada,
  linhaSaida,
  linhaSobra,
  mediaDosMeses,
  plural,
  soEntradas,
  soPendentes,
  type Contexto,
  type Filtros,
  type GrupoPerguntas,
  type Resposta,
} from "./baseWall";

// "Como foi o mês?" e "Quanto entrou no mês?": mês passado, este mês (pendentes incluídos) ou o
// próximo (previsto: só as pendentes dele). Botões para ver os outros dois (pedido do usuário)
type QualMes = "passado" | "atual" | "proximo";
const MESES: Record<
  QualMes,
  { rotulo: string; botao: string; deslocar: number }
> = {
  passado: { rotulo: "Mês passado", botao: "E o mês passado?", deslocar: -1 },
  atual: { rotulo: "Este mês", botao: "E este mês?", deslocar: 0 },
  proximo: { rotulo: "Próximo mês", botao: "E o próximo mês?", deslocar: 1 },
};

// botões para os outros dois meses; `responder` refaz a mesma pergunta para o mês escolhido
const botoesOutrosMeses = (
  qual: QualMes,
  responder: (outro: QualMes) => Promise<Resposta | null>,
) =>
  (Object.keys(MESES) as QualMes[])
    .filter((q) => q !== qual)
    .map((q) => ({ rotulo: MESES[q].botao, responder: () => responder(q) }));

const comoFoiOMes = async (
  ctx: Contexto,
  qual: QualMes,
): Promise<Resposta | null> => {
  const { conta, moeda } = ctx;
  const mes = dayjs().add(MESES[qual].deslocar, "month");
  const p = periodoDoMes(mes);
  // próximo mês: saldo previsto no fim dele = saldo atual + todas as pendentes até lá
  const [movs, pendentes] = await Promise.all([
    buscarMovimentacoes(conta.idConta, p),
    qual === "proximo"
      ? buscarMovimentacoes(
          conta.idConta,
          soPendentes(ateOFim(mes.endOf("month"))),
        )
      : Promise.resolve([]),
  ]);
  if (!movs || !pendentes) return null;
  const t = totais(movs);
  const titulo = {
    passado: "",
    atual: ", pendentes incluídos",
    proximo: ", previsto (só o que está pendente)",
  }[qual];
  const saldo =
    qual === "proximo"
      ? {
          rotulo: "Saldo previsto no fim do mês",
          valor: moeda(
            resumoPendentes(pendentes, conta.saldoAtual).saldoPrevisto,
          ),
        }
      : { rotulo: "Saldo atual", valor: moeda(conta.saldoAtual) };
  return {
    texto: (
      <>
        {MESES[qual].rotulo} ({mes.format("MM/YYYY")}){titulo}:
        <Valores
          linhas={[
            linhaEntrada(
              qual === "proximo" ? "Vai entrar" : "Entrou",
              moeda(t.entradas),
            ),
            linhaSaida(
              qual === "proximo" ? "Vai sair" : "Saiu",
              moeda(t.saidas),
            ),
            linhaSobra(moeda(t.sobra)),
            saldo,
          ]}
        />
      </>
    ),
    ver: p,
    opcoes: botoesOutrosMeses(qual, (q) => comoFoiOMes(ctx, q)),
  };
};

// total das entradas do mês com o gráfico por categoria. Um tipo só: cor padrão (pedido do usuário)
const quantoEntrou = async (
  ctx: Contexto,
  qual: QualMes,
): Promise<Resposta | null> => {
  const { conta, moeda } = ctx;
  const mes = dayjs().add(MESES[qual].deslocar, "month");
  const filtros = soEntradas(periodoDoMes(mes));
  const outros = botoesOutrosMeses(qual, (q) => quantoEntrou(ctx, q));
  return comMovimentacoes(conta.idConta, filtros, (movs) => {
    const { total, categorias } = gastosPorCategoria(movs, 0);
    // "no mês passado (11/2026)", "neste mês (12/2026)", "no próximo mês (01/2027)"
    const nome = `${{ passado: "no mês passado", atual: "neste mês", proximo: "no próximo mês" }[qual]} (${mes.format("MM/YYYY")})`;
    if (!total)
      return {
        texto:
          qual === "proximo"
            ? `Nada previsto para entrar ${nome}.`
            : `Não entrou nada ${nome}.`,
        opcoes: outros,
      };
    return {
      texto: (
        <>
          {qual === "proximo"
            ? `Vai entrar ${nome} (só o que está pendente):`
            : qual === "atual"
              ? `Entrou ${nome}, pendentes incluídas:`
              : `Entrou ${nome}:`}
          <Valores
            linhas={[
              {
                rotulo: `Total (${plural(movs.length, "entrada")})`,
                valor: moeda(total),
                destaque: true,
              },
            ]}
          />
          <BarrasCategorias categorias={categorias} moeda={moeda} />
        </>
      ),
      ver: filtros,
      opcoes: outros,
    };
  });
};

// "Se eu guardar o que sobra…": quanto `media` por mês renderia em 12 meses a cada taxa
const simularGuardado = (media: number, taxa: number, moeda: Contexto["moeda"]) => {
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
        Para simular outros valores, use Juros compostos no menu lateral.
      </>
    ),
  };
};

// "guardar" = saída concluída (ex.: aplicação), escolhida pela categoria ou pelo título
const quantoGuardei = async ({
  conta,
  moeda,
}: Contexto): Promise<Resposta | null> => {
  const filtros: Filtros = {
    ...ateOFim(dayjs().endOf("day")),
    tipo: "saida",
    status: "concluido",
  };
  const resposta = (
    nome: string,
    movs: Mov[],
    ver: Filtros,
    titulo?: string,
  ): Resposta => {
    const g = totalGuardado(movs, titulo);
    return g.quantidade
      ? {
          texto: `Você guardou ${moeda(g.total)} em ${nome}: ${g.quantidade} ${g.quantidade === 1 ? "lançamento concluído" : "lançamentos concluídos"} desde ${g.desde?.format("DD/MM/YYYY")}.`,
          ver,
        }
      : { texto: `Não encontrei nada guardado em ${nome}.` };
  };
  return {
    texto: "Como você registra o que guardou: pelo nome ou pela categoria?",
    opcoes: [
      {
        rotulo: "Pela categoria",
        responder: () =>
          escolherCategoria(
            conta.idConta,
            "Qual categoria? Escolha abaixo ou digite o nome.",
            (c) => {
              const ver = { ...filtros, categorias: [c.idCategoria] };
              return comMovimentacoes(conta.idConta, ver, (movs) =>
                resposta(c.nome, movs, ver),
              );
            },
          ),
      },
      {
        rotulo: "Pelo nome",
        responder: async () => ({
          texto:
            "Qual o nome que você usa no lançamento? Vale parte do nome (ex.: poupança).",
          digitar: {
            rotulo: "Nome do lançamento",
            responder: (nome) =>
              comMovimentacoes(conta.idConta, filtros, (movs) =>
                resposta(
                  `lançamentos com "${nome}" no nome`,
                  movs,
                  { ...filtros, busca: nome },
                  nome,
                ),
              ),
          },
        }),
      },
    ],
  };
};

export const ENTRADAS: GrupoPerguntas = {
  titulo: "Entradas e sobra",
  perguntas: [
    {
      // resumo do mês: entrou, saiu, sobra e saldo atual (pedido do usuário); pendentes incluídos
      texto: "Como foi o mês?",
      responder: (ctx) => comoFoiOMes(ctx, "atual"),
    },
    {
      texto: "Quanto entrou no mês?",
      responder: (ctx) => quantoEntrou(ctx, "atual"),
    },
    {
      texto: "Quanto entra por mês, em média?",
      responder: (ctx) => mediaDosMeses(ctx, 12, "entrada"),
    },
    {
      texto: "Quanto sobrou por mês no último ano?",
      responder: ({ conta, moeda }) => {
        const p = mesesAnteriores(12);
        return comMovimentacoes(conta.idConta, p, (movs) => {
          const s = sobraPorMes(movs, p);
          return {
            texto: (
              <>
                Entradas menos saídas de cada mês, nos últimos 12 meses:
                <BarrasSobra meses={s.meses} moeda={moeda} />
                <Valores
                  linhas={[
                    {
                      rotulo: "Média por mês",
                      valor: moeda(s.media),
                      destaque: true,
                    },
                    {
                      rotulo: `Melhor mês (${s.melhor.rotulo})`,
                      valor: moeda(s.melhor.sobra),
                    },
                    {
                      rotulo: `Pior mês (${s.pior.rotulo})`,
                      valor: moeda(s.pior.sobra),
                    },
                  ]}
                />
              </>
            ),
          };
        });
      },
    },
    {
      texto: "Quanto posso gastar por dia até o fim do mês?",
      responder: ({ conta, moeda }) =>
        comMovimentacoes(
          conta.idConta,
          soPendentes(ateOFim(dayjs().endOf("month"))),
          (movs) => {
            const { saldoPrevisto } = resumoPendentes(movs, conta.saldoAtual);
            const { dias, valor } = gastoPorDia(saldoPrevisto);
            const fecha = `Contando as pendentes até o fim do mês, a conta deve fechar com ${moeda(saldoPrevisto)}.`;
            return {
              texto:
                saldoPrevisto <= 0
                  ? `${fecha} O ideal é não gastar mais neste mês.`
                  : `${fecha} Dá para gastar ${moeda(valor)} por dia nos ${plural(dias, "dia")} que faltam (hoje incluído) sem ficar no negativo.`,
            };
          },
        ),
    },
    {
      texto: "Se eu guardar o que sobra, quanto terei em 1 ano?",
      responder: ({ conta, moeda }) => {
        const p = mesesAnteriores(12);
        return comMovimentacoes(conta.idConta, p, (movs) => {
          const { media } = sobraPorMes(movs, p);
          if (media <= 0)
            return {
              texto: (
                <>
                  Nos últimos 12 meses, em média, não sobrou dinheiro (
                  {moeda(media)} por mês).
                </>
              ),
            };
          return {
            texto: `Nos últimos 12 meses sobrou, em média, ${moeda(media)} por mês. Quanto esse dinheiro renderia?`,
            opcoes: [0, 6, 10, 12].map((taxa) => ({
              rotulo: taxa ? `${taxa}% ao ano` : "Sem rendimento",
              responder: async () => simularGuardado(media, taxa, moeda),
            })),
          };
        });
      },
    },
    {
      texto: "Quanto eu já guardei?",
      responder: quantoGuardei,
    },
  ],
};
