import { useEffect, useMemo, useState } from "react";

import Conecta from "../../services/api/apiConnect";
import type {
  GetMovimentacoes,
  Movimentacao,
} from "../../models/movimentacoes/GetMovimentacoes";
import {
  rotaMovimentacoes,
  type FiltrosMovimentacao,
} from "../movimentacoes/filtrosUrl";
import {
  type Agrupamento,
  escondidasPor,
  limitesDosPontos,
  saldosAcumulados,
  saldosSemEscondidas,
} from "./agrupamento";

// Começo do histórico da conta para o saldo (pedido do usuário)
const INICIO_HISTORICO = "2000-01-01T00:00";

type Historico = { rota: string; movimentacoes: Movimentacao[]; erro: string | null };

// Saldo da conta ao fim de cada ponto (dia ou mês) do gráfico "Entradas e saídas", só com a opção
// ligada: uma requisição a mais, de 2000 até o fim do filtro, e soma tudo até o fim de cada ponto.
// As ignoradas saem do histórico inteiro, não só do período: senão o saldo de uma mesma data
// mudava conforme o início do filtro (relato do usuário: 2024 fechava em 10 mil e 2025 abria em 600).
export function useSaldosNoPeriodo(
  idConta: number,
  filtros: FiltrosMovimentacao,
  ativo: boolean,
  ignoradas: number[],
  inteiras: number[], // ignoradas que escondem a movimentação toda
  agrupamento: Agrupamento,
  recargas = 0, // muda no botão Recarregar: busca o histórico de novo
) {
  const fins = useMemo(
    () =>
      limitesDosPontos(filtros.inicio, filtros.fim, agrupamento).pontos.map(
        (p) => p.fim,
      ),
    [filtros.inicio, filtros.fim, agrupamento],
  );
  const rota = rotaMovimentacoes(idConta, filtros);
  const [historico, setHistorico] = useState<Historico>();

  useEffect(() => {
    if (!ativo) return;
    let cancelado = false;
    Conecta<GetMovimentacoes>(
      rotaMovimentacoes(idConta, { ...filtros, inicio: INICIO_HISTORICO }),
      "GET",
    ).then((resposta) => {
      if (cancelado) return;
      // 404 = nenhuma movimentação no histórico: saldo zero
      const erro =
        !resposta.sucesso && resposta.status !== 404
          ? (resposta.erro ?? "Não foi possível carregar o saldo.")
          : null;
      setHistorico({
        rota,
        movimentacoes: resposta.dados?.conteudo.movimentacaos ?? [],
        erro,
      });
    });
    return () => {
      cancelado = true;
    };
  }, [ativo, idConta, filtros, rota, recargas]);

  const atual = ativo && historico?.rota === rota ? historico : undefined;
  const saldos = useMemo(
    () =>
      atual && !atual.erro
        ? saldosSemEscondidas(
            fins,
            saldosAcumulados(fins, atual.movimentacoes),
            escondidasPor(atual.movimentacoes, ignoradas, inteiras),
          )
        : null,
    [atual, fins, ignoradas, inteiras],
  );

  if (!ativo) return { saldos: null, carregando: false, erro: null };
  // resposta de outro período (ou ainda buscando): não mistura
  if (!atual) return { saldos: null, carregando: true, erro: null };
  return { saldos, carregando: false, erro: atual.erro };
}
