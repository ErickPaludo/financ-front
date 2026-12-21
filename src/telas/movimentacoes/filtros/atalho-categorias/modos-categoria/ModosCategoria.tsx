import {
  Icon,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";

import { ESTADOS_CATEGORIA, type EstadoCategoria } from "../estadosCategoria";

type PropModosCategoria = {
  modos: EstadoCategoria[];
  modo: EstadoCategoria;
  setModo: (modo: EstadoCategoria) => void;
};

// O que o clique numa categoria faz (Mostrar só, Ocultar ou Bloquear), com a explicação do escolhido
const ModosCategoria: React.FC<PropModosCategoria> = ({
  modos,
  modo,
  setModo,
}) => (
  <Stack spacing={1}>
    {modos.length > 1 && (
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={modo}
        // clicar no modo atual devolve null: continua nele
        onChange={(_, novo: EstadoCategoria | null) => novo && setModo(novo)}
        aria-label="O que fazer com as categorias clicadas"
      >
        {modos.map((m) => {
          const { rotulo, icone, fundo, texto } = ESTADOS_CATEGORIA[m];
          return (
            <ToggleButton
              key={m}
              value={m}
              sx={{
                flexDirection: "column",
                gap: 0.25,
                py: 1,
                px: 0.5,
                color: "text.primary",
                fontSize: 13,
                fontWeight: 600,
                lineHeight: 1.3,
                textTransform: "none",
                "&.Mui-selected, &.Mui-selected:hover": {
                  bgcolor: fundo,
                  color: texto,
                },
              }}
            >
              <Icon fontSize="small">{icone}</Icon>
              {rotulo}
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>
    )}
    <Typography
      aria-live="polite"
      // duas linhas reservadas: a lista não pula ao trocar de modo
      sx={{
        px: 0.5,
        fontSize: 13,
        lineHeight: "19px",
        minHeight: modos.length > 1 ? 38 : undefined,
        color: "text.secondary",
      }}
    >
      {ESTADOS_CATEGORIA[modo].descricao}
    </Typography>
  </Stack>
);

export default ModosCategoria;
