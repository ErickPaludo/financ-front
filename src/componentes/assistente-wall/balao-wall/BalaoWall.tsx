import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Icon,
  Stack,
  alpha,
  Typography,
  type SxProps,
  type Theme,
} from "@mui/material";

import { normalizarNome } from "../../../utils/formatacao";
import { rotaTela, type Perguntar, type Resposta } from "../perguntasWall";
import { COR_DO_TEXTO, ESTILO_LINK } from "../coresWall";
import CampoResposta from "../campo-resposta/CampoResposta";

export type Mensagem = { de: "wall" | "usuario" } & Resposta;

const ESTILO_CHIP: SxProps<Theme> = [
  {
    height: "auto",
    py: 0.5,
    "& .MuiChip-label": { whiteSpace: "normal" },
  },
  COR_DO_TEXTO,
];

// Balão de uma mensagem do chat: texto, botões de continuação, campo de resposta e "Ver transações".
// `ultima`: só ela tem campo de resposta, que filtra os botões (`digitado`).
const BalaoWall: React.FC<{
  mensagem: Mensagem;
  idConta: number;
  primeira: boolean;
  ultima: boolean;
  pensando: boolean;
  digitado: string;
  setDigitado: (digitado: string) => void;
  perguntar: Perguntar;
}> = ({
  mensagem: m,
  idConta,
  primeira,
  ultima,
  pensando,
  digitado,
  setDigitado,
  perguntar,
}) => {
  const filtro = ultima && m.digitar?.filtra ? normalizarNome(digitado) : "";
  const opcoes = m.opcoes?.filter((o) =>
    normalizarNome(o.rotulo).includes(filtro),
  );
  return (
    <Box
      sx={[
        {
          maxWidth: "85%",
          px: 1.5,
          py: 1,
          borderRadius: "14px",
          typography: "body2",
        },
        m.de === "wall"
          ? {
              alignSelf: "flex-start",
              // no escuro, mais escuro que o fundo do chat (pedido do usuário)
              bgcolor: (t) =>
                t.palette.mode === "dark"
                  ? alpha(t.palette.common.black, 0.3)
                  : t.palette.action.selected,
              borderBottomLeftRadius: 4,
            }
          : {
              alignSelf: "flex-end",
              bgcolor: "primary.main",
              color: "primary.contrastText",
              borderBottomRightRadius: 4,
            },
        // resposta com conteúdo (opções, gráfico, link): vira card na largura toda
        m.de === "wall" &&
          !primeira &&
          (Boolean(m.ver) || typeof m.texto !== "string") && {
            maxWidth: "100%",
            alignSelf: "stretch",
            p: 1.5,
            borderBottomLeftRadius: "14px",
          },
      ]}
    >
      {m.texto}
      {opcoes && opcoes.length === 0 && (
        <Typography
          variant="body2"
          role="status"
          sx={{ mt: 1, color: "warning.main" }}
        >
          Nenhuma {m.digitar?.filtra} com "{digitado.trim()}".
        </Typography>
      )}
      {opcoes && opcoes.length > 0 && (
        <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 0.5, mt: 1 }}>
          {opcoes.map((o) => (
            <Chip
              key={o.rotulo}
              label={o.rotulo}
              onClick={() => perguntar(o.rotulo, o.responder)}
              disabled={pensando}
              variant="outlined"
              color="primary"
              size="small"
              sx={ESTILO_CHIP}
            />
          ))}
        </Stack>
      )}
      {m.digitar && ultima && (
        <CampoResposta
          rotulo={m.digitar.rotulo}
          desabilitado={pensando}
          valor={digitado}
          setValor={setDigitado}
          enviar={(texto) => perguntar(texto, () => m.digitar!.responder(texto))}
        />
      )}
      {m.ver && (
        // abre a tela da conta com os mesmos filtros da resposta
        <Button
          component={RouterLink}
          to={rotaTela(idConta, m.ver)}
          size="small"
          endIcon={<Icon>arrow_forward</Icon>}
          sx={[{ mt: 0.5, ml: -0.5 }, ESTILO_LINK]}
        >
          Ver transações
        </Button>
      )}
    </Box>
  );
};

export default BalaoWall;
