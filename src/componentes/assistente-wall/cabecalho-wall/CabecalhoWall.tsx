import React from "react";
import {
  Avatar,
  Box,
  Icon,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

import IconeWall from "../IconeWall";

// Cabeçalho do chat. Minimizado, clicar nele reabre; os botões só aparecem conforme o estado:
// nova conversa e maximizar (só computador) com o chat aberto.
const CabecalhoWall: React.FC<{
  titulo: string;
  minimizado: boolean;
  telaCheia: boolean;
  maximizado: boolean;
  pensando: boolean;
  aoRecomecar: () => void;
  aoAlternarMaximizado: () => void;
  aoMinimizar: (sim: boolean) => void;
  aoFechar: () => void;
}> = ({
  titulo,
  minimizado,
  telaCheia,
  maximizado,
  pensando,
  aoRecomecar,
  aoAlternarMaximizado,
  aoMinimizar,
  aoFechar,
}) => (
  <Stack
    direction="row"
    spacing={1}
    onClick={() => minimizado && aoMinimizar(false)}
    sx={{
      alignItems: "center",
      cursor: minimizado ? "pointer" : undefined,
      p: 1.5,
      bgcolor: "primary.main",
      color: "primary.contrastText",
    }}
  >
    <Avatar sx={{ bgcolor: "background.paper", color: "primary.main" }}>
      <IconeWall tamanho={26} />
    </Avatar>
    <Box sx={{ flex: 1, minWidth: 0, pl: 0.5 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
        Wall
      </Typography>
      <Typography
        variant="caption"
        noWrap
        component="div"
        sx={{ opacity: 0.85 }}
        title={titulo}
      >
        Conta: <strong>{titulo}</strong>
      </Typography>
    </Box>
    {!minimizado && (
      <IconButton
        aria-label="Nova conversa"
        title="Nova conversa"
        onClick={aoRecomecar}
        disabled={pensando}
        sx={{ color: "inherit" }}
      >
        <Icon>restart_alt</Icon>
      </IconButton>
    )}
    {!telaCheia && !minimizado && (
      <IconButton
        aria-label={maximizado ? "Restaurar chat" : "Maximizar chat"}
        title={maximizado ? "Restaurar" : "Maximizar"}
        onClick={aoAlternarMaximizado}
        sx={{ color: "inherit" }}
      >
        <Icon>{maximizado ? "fullscreen_exit" : "fullscreen"}</Icon>
      </IconButton>
    )}
    <IconButton
      aria-label={minimizado ? "Abrir chat" : "Minimizar chat"}
      title={minimizado ? "Abrir" : "Minimizar"}
      onClick={(e) => {
        e.stopPropagation();
        aoMinimizar(!minimizado);
      }}
      sx={{ color: "inherit" }}
    >
      <Icon>{minimizado ? "expand_less" : "remove"}</Icon>
    </IconButton>
    <IconButton
      aria-label="Fechar chat"
      title="Fechar e apagar a conversa"
      onClick={(e) => {
        e.stopPropagation();
        aoFechar();
      }}
      sx={{ color: "inherit" }}
    >
      <Icon>close</Icon>
    </IconButton>
  </Stack>
);

export default CabecalhoWall;
