import { Comparacao, Valores } from "../pecasWall";
import { COR_VALOR } from "../coresWall";
import { somaDasContas, totais } from "../respostasWall";
import type { ContaBancaria } from "../../../models/contas-usuarios/GetContasBancarias";
import { periodoDoMes } from "../../../utils/formatacao";
import {
  buscarMovimentacoes,
  contasAtivas,
  linhaEntrada,
  linhaSaida,
  type Contexto,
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
