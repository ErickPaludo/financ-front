import React, { useEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Icon,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { exibirMoeda } from "../../utils/formatacao";
import {
  useAssistenteWall,
  type ChatWall,
} from "../../hooks/useAssistenteWall";
import { useValoresOcultos } from "../../hooks/useValoresOcultos";
import { GRUPOS, rotaTela, type Resposta } from "./perguntasWall";

type Mensagem = { de: "wall" | "usuario" } & Resposta;

const ESTILO_CHIP = {
  height: "auto",
  py: 0.5,
  "& .MuiChip-label": { whiteSpace: "normal" },
};

// Um chat do Wall, de uma conta. Por enquanto responde só às perguntas prontas, com contas feitas aqui.
// Minimizado fica só o cabeçalho, montado: a conversa continua. Fechar desmonta e apaga.
// telaCheia (celular): aberto ocupa a tela inteira; minimizado vira uma barra no rodapé
const JanelaWall: React.FC<{ chat: ChatWall; telaCheia: boolean }> = ({
  chat: { conta, minimizado },
  telaCheia,
}) => {
  const { minimizarWall, fecharWall } = useAssistenteWall();
  const minimizar = (sim: boolean) => minimizarWall(conta.idConta, sim);
  const { ocultos } = useValoresOcultos();
  const moeda = (valor: number) => exibirMoeda(valor, ocultos);
  const [pensando, setPensando] = useState(false);
  const [verPerguntas, setVerPerguntas] = useState(true);
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    {
      de: "wall",
      texto: `Oi! Eu sou o Wall. Escolha uma pergunta sobre a conta ${conta.titulo}.`,
    },
  ]);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensagens, pensando]);

  // pergunta da lista ou botão de continuação de uma resposta
  const perguntar = async (
    texto: string,
    responder: () => Promise<Resposta | null>,
  ) => {
    setMensagens((m) => [...m, { de: "usuario", texto }]);
    setPensando(true);
    const resposta = await responder();
    setPensando(false);
    setMensagens((m) => [
      ...m,
      {
        de: "wall",
        ...(resposta ?? {
          texto: "Não consegui buscar os dados agora. Tente de novo.",
        }),
      },
    ]);
  };

  const chip = (rotulo: string, onClick: () => void) => (
    <Chip
      key={rotulo}
      label={rotulo}
      onClick={onClick}
      disabled={pensando}
      variant="outlined"
      color="primary"
      size="small"
      sx={ESTILO_CHIP}
    />
  );

  return (
    <Paper
      elevation={8}
      role="dialog"
      aria-label={`Assistente Wall: ${conta.titulo}`}
      onKeyDown={(e) => e.key === "Escape" && minimizar(true)}
      sx={[
        {
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        },
        telaCheia
          ? {
              borderRadius: 0,
              ...(minimizado
                ? { width: "100%" }
                : { position: "absolute", inset: 0 }),
            }
          : {
              width: 360,
              flexShrink: 0,
              height: minimizado ? "auto" : 720,
              maxHeight: "calc(100dvh - 32px)",
              borderRadius: "12px",
            },
      ]}
    >
      {/* minimizado, clicar no cabeçalho reabre */}
      <Stack
        direction="row"
        spacing={1.5}
        onClick={() => minimizado && minimizar(false)}
        sx={{
          alignItems: "center",
          cursor: minimizado ? "pointer" : undefined,
          p: 1.5,
          bgcolor: "primary.main",
          color: "primary.contrastText",
        }}
      >
        <Avatar sx={{ bgcolor: "background.paper", color: "primary.main" }}>
          <Icon>smart_toy</Icon>
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 600, lineHeight: 1.2 }}
          >
            Wall
          </Typography>
          <Typography
            variant="caption"
            noWrap
            component="div"
            sx={{ opacity: 0.85 }}
          >
            Assistente da conta {conta.titulo}
          </Typography>
        </Box>
        <IconButton
          aria-label={minimizado ? "Abrir chat" : "Minimizar chat"}
          title={minimizado ? "Abrir" : "Minimizar"}
          onClick={(e) => {
            e.stopPropagation();
            minimizar(!minimizado);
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
            fecharWall(conta.idConta);
          }}
          sx={{ color: "inherit" }}
        >
          <Icon>close</Icon>
        </IconButton>
      </Stack>

      <Stack
        spacing={1}
        aria-live="polite"
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 1.5,
          display: minimizado ? "none" : "flex",
        }}
      >
        {mensagens.map((m, i) => (
          <Box
            key={i}
            sx={[
              {
                maxWidth: "85%",
                px: 1.5,
                py: 1,
                borderRadius: "12px",
                typography: "body2",
              },
              m.de === "wall"
                ? {
                    alignSelf: "flex-start",
                    bgcolor: "action.selected",
                    borderBottomLeftRadius: 4,
                  }
                : {
                    alignSelf: "flex-end",
                    bgcolor: "primary.main",
                    color: "primary.contrastText",
                    borderBottomRightRadius: 4,
                  },
            ]}
          >
            {m.texto}
            {m.opcoes && (
              <Stack
                direction="row"
                useFlexGap
                sx={{ flexWrap: "wrap", gap: 0.5, mt: 1 }}
              >
                {m.opcoes.map((o) =>
                  chip(o.rotulo, () => perguntar(o.rotulo, o.responder)),
                )}
              </Stack>
            )}
            {m.ver && (
              // abre a tela da conta com os mesmos filtros da resposta
              <Button
                component={RouterLink}
                to={rotaTela(conta.idConta, m.ver)}
                size="small"
                startIcon={<Icon>open_in_new</Icon>}
                sx={{ mt: 0.5, ml: -0.5 }}
              >
                Ver na tela
              </Button>
            )}
          </Box>
        ))}
        {pensando && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", color: "text.secondary" }}
          >
            <CircularProgress size={14} />
            <Typography variant="caption">Wall está calculando…</Typography>
          </Stack>
        )}
        <div ref={fim} />
      </Stack>

      <Box
        sx={{
          display: minimizado ? "none" : "block",
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Button
          fullWidth
          size="small"
          onClick={() => setVerPerguntas((v) => !v)}
          aria-expanded={verPerguntas}
          endIcon={<Icon>{verPerguntas ? "expand_more" : "expand_less"}</Icon>}
          sx={{ justifyContent: "space-between", px: 1.5, borderRadius: 0 }}
        >
          Perguntas
        </Button>
        {verPerguntas && (
          <Box sx={{ maxHeight: 220, overflowY: "auto", px: 1.5, pb: 1.5 }}>
            {GRUPOS.map((g) => (
              <Box key={g.titulo} sx={{ mt: 1 }}>
                <Typography
                  variant="overline"
                  component="div"
                  sx={{ color: "text.secondary", lineHeight: 2 }}
                >
                  {g.titulo}
                </Typography>
                <Stack
                  direction="row"
                  useFlexGap
                  sx={{ flexWrap: "wrap", gap: 0.75 }}
                >
                  {g.perguntas.map((p) =>
                    chip(p.texto, () =>
                      perguntar(p.texto, () => p.responder({ conta, moeda })),
                    ),
                  )}
                </Stack>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default JanelaWall;
