import React, { useState } from "react";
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

import CampoBusca from "../../../props/campo-texto/CampoBusca";
import { useArrastarRolagem } from "../../../hooks/useArrastarRolagem";
import { GRUPOS, type Pergunta } from "../perguntasWall";
import { ESTILO_FAIXA } from "../coresWall";
import { combinaBusca } from "../respostasWall";
import { lerRecentes } from "../recentesWall";

// Painel que sobe por cima da conversa com todas as perguntas, um grupo por vez (chips rolando na
// horizontal; pedido do usuário: antes eram abas). O grupo escolhido (`aba`) fica com o chat.
// Pesquisar procura em todos os grupos de uma vez, com o nome do grupo em cada pergunta (pedido do usuário).
// "Recentes" (primeiro chip, só com alguma usada) lista as últimas perguntas do usuário; pergunta
// renomeada ou removida some dela. Lido ao montar: o painel monta a cada abertura.
const PainelPerguntas: React.FC<{
  idUsuario: string | undefined;
  aba: string;
  setAba: (aba: string) => void;
  pensando: boolean;
  aoEscolher: (pergunta: Pergunta) => void;
  aoFechar: () => void;
}> = ({ idUsuario, aba, setAba, pensando, aoEscolher, aoFechar }) => {
  const arrastarGrupos = useArrastarRolagem<HTMLDivElement>();
  const [busca, setBusca] = useState("");
  const [grupos] = useState(() => {
    const todas = GRUPOS.flatMap((g) => g.perguntas);
    const recentes = lerRecentes(idUsuario).flatMap(
      (t) => todas.find((p) => p.texto === t) ?? [],
    );
    return recentes.length > 0
      ? [{ titulo: "Recentes", perguntas: recentes }, ...GRUPOS]
      : GRUPOS;
  });
  const atual = grupos.find((g) => g.titulo === aba) ?? grupos[0];
  const buscando = busca.trim() !== "";
  const perguntas = (buscando ? GRUPOS : [atual]).flatMap((g) =>
    g.perguntas
      .filter((p) => combinaBusca(p.texto, busca))
      .map((p) => ({ ...p, grupo: g.titulo })),
  );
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
          // altura fixa ao pesquisar: senão o campo descia a cada letra, com menos resultados
          height: buscando ? "85%" : undefined,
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
          <IconButton
            aria-label="Fechar perguntas"
            onClick={aoFechar}
            autoFocus
          >
            <Icon>expand_more</Icon>
          </IconButton>
        </Stack>

        <Box sx={{ px: 2, pt: 1, flexShrink: 0 }}>
          <CampoBusca
            type="search"
            size="small"
            placeholder="Pesquisar pergunta"
            rotuloAcessivel="Pesquisar pergunta"
            valor={busca}
            setValor={setBusca}
          />
        </Box>

        <Stack
          {...arrastarGrupos}
          direction="row"
          useFlexGap
          role="tablist"
          aria-label="Grupos de perguntas"
          // flexShrink 0: com a lista longa, a faixa encolhia e cortava os chips
          sx={[
            ESTILO_FAIXA,
            { px: 2, py: 1, flexShrink: 0 },
            buscando && { display: "none" },
          ]}
        >
          {grupos.map((g) => (
            <Chip
              key={g.titulo}
              label={g.titulo}
              icon={g.titulo === "Recentes" ? <Icon>history</Icon> : undefined}
              role="tab"
              aria-selected={g === atual}
              onClick={() => setAba(g.titulo)}
              color={g === atual ? "primary" : "default"}
              sx={[
                { flexShrink: 0 },
                g !== atual && { bgcolor: "action.selected" },
              ]}
            />
          ))}
        </Stack>

        <List
          dense
          role={buscando ? undefined : "tabpanel"}
          aria-label={buscando ? "Perguntas encontradas" : atual.titulo}
          sx={{ overflowY: "auto", minHeight: 0, px: 1, pb: 1 }}
        >
          {perguntas.length === 0 && (
            <Typography
              variant="body2"
              role="status"
              sx={{ color: "text.secondary", px: 2, py: 1 }}
            >
              Nenhuma pergunta com "{busca.trim()}".
            </Typography>
          )}
          {perguntas.map((p) => (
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
              <ListItemText
                primary={p.texto}
                secondary={buscando ? p.grupo : undefined}
              />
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
