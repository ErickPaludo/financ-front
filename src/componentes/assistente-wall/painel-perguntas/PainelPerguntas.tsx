import React from "react";
import {
  Box,
  Chip,
  Icon,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { useArrastarRolagem } from "../../../hooks/useArrastarRolagem";
import { GRUPOS, type Pergunta } from "../perguntasWall";
import { ESTILO_FAIXA } from "../coresWall";

// Painel que sobe por cima da conversa com todas as perguntas, um grupo por vez (chips rolando na
// horizontal; pedido do usuário: antes eram abas). O grupo escolhido (`aba`) fica com o chat.
const PainelPerguntas: React.FC<{
  aba: number;
  setAba: (aba: number) => void;
  pensando: boolean;
  aoEscolher: (pergunta: Pergunta) => void;
  aoFechar: () => void;
}> = ({ aba, setAba, pensando, aoEscolher, aoFechar }) => {
  const arrastarGrupos = useArrastarRolagem<HTMLDivElement>();
  return (
    <Box sx={{ position: "absolute", inset: 0, zIndex: 1 }}>
      {/* fundo escurecido: clicar fecha */}
      <Box
        onClick={aoFechar}
        sx={{ position: "absolute", inset: 0, bgcolor: "rgba(0,0,0,0.5)" }}
      />
      <Paper
        elevation={12}
        role="region"
        aria-label="Perguntas"
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          maxHeight: "85%",
          display: "flex",
          flexDirection: "column",
          borderRadius: "14px 14px 0 0",
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 4,
            borderRadius: 2,
            bgcolor: "divider",
            mx: "auto",
            mt: 1,
          }}
        />
        <Stack direction="row" sx={{ alignItems: "center", px: 2, pt: 1 }}>
          <Typography variant="subtitle1" sx={{ flex: 1, fontWeight: 600 }}>
            Perguntas
          </Typography>
          <IconButton aria-label="Fechar perguntas" onClick={aoFechar} autoFocus>
            <Icon>expand_more</Icon>
          </IconButton>
        </Stack>

        <Stack
          {...arrastarGrupos}
          direction="row"
          useFlexGap
          role="tablist"
          aria-label="Grupos de perguntas"
          sx={[ESTILO_FAIXA, { px: 2, py: 1 }]}
        >
          {GRUPOS.map((g, i) => (
            <Chip
              key={g.titulo}
              label={g.titulo}
              role="tab"
              aria-selected={aba === i}
              onClick={() => setAba(i)}
              color={aba === i ? "primary" : "default"}
              sx={[{ flexShrink: 0 }, aba !== i && { bgcolor: "action.selected" }]}
            />
          ))}
        </Stack>

        <List
          dense
          role="tabpanel"
          aria-label={GRUPOS[aba].titulo}
          sx={{ overflowY: "auto", px: 1, pb: 1 }}
        >
          {GRUPOS[aba].perguntas.map((p) => (
            <ListItemButton
              key={p.texto}
              disabled={pensando}
              onClick={() => aoEscolher(p)}
              sx={{
                borderRadius: "10px",
                minHeight: 44,
                borderBottom: 1,
                borderColor: "divider",
              }}
            >
              <ListItemText primary={p.texto} />
              <Icon sx={{ color: "text.secondary", fontSize: 18 }}>
                chevron_right
              </Icon>
            </ListItemButton>
          ))}
        </List>
      </Paper>
    </Box>
  );
};

export default PainelPerguntas;
