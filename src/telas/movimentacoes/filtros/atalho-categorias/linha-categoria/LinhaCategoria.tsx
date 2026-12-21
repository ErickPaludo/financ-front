import {
  Chip,
  Icon,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from "@mui/material";

import { ESTADOS_CATEGORIA, type EstadoCategoria } from "../estadosCategoria";

type PropLinhaCategoria = {
  nome: string;
  estado: EstadoCategoria | null;
  bloqueio?: string; // por que não dá para marcar agora; desabilita a linha
  onClick: () => void;
};

// Categoria na lista do atalho: a linha toda é clicável e a etiqueta mostra o estado marcado
const LinhaCategoria: React.FC<PropLinhaCategoria> = ({
  nome,
  estado,
  bloqueio,
  onClick,
}) => {
  const marcado = estado && ESTADOS_CATEGORIA[estado];
  return (
    <ListItem disablePadding>
      <ListItemButton
        disabled={!!bloqueio}
        aria-pressed={!!marcado}
        onClick={onClick}
        sx={{ minHeight: 44, py: 0.5, gap: 1.5 }}
      >
        <ListItemText
          primary={nome}
          title={nome}
          sx={{ my: 0 }}
          slotProps={{ primary: { noWrap: true, sx: { fontSize: 14 } } }}
        />
        {marcado ? (
          <Chip
            size="small"
            icon={<Icon>{marcado.icone}</Icon>}
            label={marcado.rotulo}
            sx={{
              flexShrink: 0,
              bgcolor: marcado.fundo,
              color: marcado.texto,
              fontWeight: 600,
              "& .MuiChip-icon": { color: "inherit" },
            }}
          />
        ) : bloqueio ? (
          <Typography sx={{ flexShrink: 0, fontSize: 12 }}>
            {bloqueio}
          </Typography>
        ) : (
          <Icon fontSize="small" sx={{ color: "text.secondary" }}>
            check_box_outline_blank
          </Icon>
        )}
      </ListItemButton>
    </ListItem>
  );
};

export default LinhaCategoria;
