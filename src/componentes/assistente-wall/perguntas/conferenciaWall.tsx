import dayjs from "dayjs";
import { Link as RouterLink } from "react-router-dom";
import { Link } from "@mui/material";

import { Lista } from "../pecasWall";
import { ESTILO_LINK } from "../coresWall";
import { periodo, possiveisDuplicadas } from "../respostasWall";
import {
  comMovimentacoes,
  dia,
  rotaTela,
  type GrupoPerguntas,
} from "./baseWall";

export const CONFERENCIA: GrupoPerguntas = {
  titulo: "Conferência",
  perguntas: [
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
  ],
};
