import React from "react";
import { Box, Button, Chip, Icon, Stack } from "@mui/material";

import { useArrastarRolagem } from "../../../hooks/useArrastarRolagem";
import { GRUPOS, type Pergunta } from "../perguntasWall";
import { COR_DO_TEXTO, ESTILO_FAIXA } from "../coresWall";

// atalhos acima do rodapé: rótulo curto -> texto da pergunta em GRUPOS (pergunta que não existir mais some)
const SUGESTOES: { rotulo: string; texto: string }[] = [
  { rotulo: "Como foi o mês?", texto: "Como foi o mês?" },
  {
    rotulo: "Gastando mais que o normal?",
    texto: "Estou gastando mais que o normal este mês?",
  },
  {
    rotulo: "Quanto posso gastar por dia?",
    texto: "Quanto posso gastar por dia até o fim do mês?",
  },
  { rotulo: "Vence em 7 dias", texto: "O que vence nos próximos 7 dias?" },
  { rotulo: "Top 5 do mês", texto: "Quais foram meus 5 maiores gastos do mês?" },
];

const PERGUNTAS = GRUPOS.flatMap((g) => g.perguntas);
const ATALHOS = SUGESTOES.flatMap(({ rotulo, texto }) => {
  const pergunta = PERGUNTAS.find((p) => p.texto === texto);
  return pergunta ? [{ rotulo, pergunta }] : [];
});

// Rodapé do chat: atalhos rolando na horizontal + botão que abre todas as perguntas
const RodapeWall: React.FC<{
  pensando: boolean;
  perguntasAbertas: boolean;
  aoEscolher: (pergunta: Pergunta) => void;
  aoAbrirPerguntas: () => void;
}> = ({ pensando, perguntasAbertas, aoEscolher, aoAbrirPerguntas }) => {
  const arrastar = useArrastarRolagem<HTMLDivElement>();
  return (
    <Box sx={{ borderTop: 1, borderColor: "divider" }}>
      {ATALHOS.length > 0 && (
        <Stack
          {...arrastar}
          direction="row"
          useFlexGap
          aria-label="Sugestões"
          sx={[ESTILO_FAIXA, { px: 1.5, pt: 1 }]}
        >
          {ATALHOS.map(({ rotulo, pergunta }) => (
            <Chip
              key={rotulo}
              label={rotulo}
              title={pergunta.texto}
              disabled={pensando}
              onClick={() => aoEscolher(pergunta)}
              sx={{ flexShrink: 0, bgcolor: "action.selected" }}
            />
          ))}
        </Stack>
      )}
      <Box sx={{ p: 1.5 }}>
        <Button
          fullWidth
          variant="outlined"
          onClick={aoAbrirPerguntas}
          aria-expanded={perguntasAbertas}
          startIcon={<Icon>apps</Icon>}
          endIcon={<Icon>expand_less</Icon>}
          sx={[
            {
              justifyContent: "space-between",
              minHeight: 44,
              "& .MuiButton-endIcon": { ml: "auto" },
            },
            COR_DO_TEXTO,
          ]}
        >
          Perguntas
        </Button>
      </Box>
    </Box>
  );
};

export default RodapeWall;
