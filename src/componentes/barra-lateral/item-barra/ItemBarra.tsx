import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Badge,
  Icon,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Typography,
} from "@mui/material";

import { useCoresBarra } from "../../../hooks/useCoresBarra";
import {
  ALTURA_ITEM,
  ALTURA_SUBITEM,
  COR_SOBRE_GRADIENTE,
} from "../constantesBarra";

export type OpcoesItemBarra = {
  selecionado?: boolean;
  cor?: string; // ex.: vermelho do "Sair"
  subitem?: boolean; // recuado, abaixo da conta atual
  // vira link de verdade: o botão direito mostra "Abrir em nova guia" e Ctrl/meio-clique abrem outra aba
  rota?: string;
  destaque?: boolean; // ponto no ícone (ex.: novidades não vistas)
  contagem?: number; // número no ícone (ex.: convites pendentes); 0 não aparece
};

// Item do menu da barra lateral. `compacta` (barra recolhida): ícone com o nome embaixo e tooltip.
// Também usado fora da barra no modo compacto (atalho "Categorias" dos filtros; pedido do usuário).
const ItemBarra: React.FC<
  OpcoesItemBarra & {
    texto: string;
    icone: React.ReactNode; // nome do Material Icon ou um elemento (ex.: IconeWall)
    onClick: (e: React.MouseEvent<HTMLElement>) => void; // o evento serve de âncora (ex.: atalho de categorias)
    compacta: boolean;
  }
> = ({
  texto,
  icone,
  onClick,
  compacta,
  selecionado = false,
  cor,
  subitem = false,
  rota,
  destaque = false,
  contagem = 0,
}) => {
  const barra = useCoresBarra();
  return (
    <Tooltip title={compacta ? texto : ""} placement="right">
      <ListItemButton
        {...(rota && { component: RouterLink, to: rota })}
        selected={selecionado}
        onClick={onClick}
        sx={{
          borderRadius: 1,
          mb: 0.25,
          // recolhida: ícone em cima e o nome embaixo, então a altura segue o texto
          ...(compacta
            ? {
                flexDirection: "column",
                minHeight: subitem ? ALTURA_SUBITEM : ALTURA_ITEM,
                py: 0.5,
                px: 0.25,
              }
            : { height: subitem ? ALTURA_SUBITEM : ALTURA_ITEM, py: 0 }),
          // recuo dos subitens da conta (na barra recolhida ficam centralizados)
          pl: subitem && !compacta ? 4 : undefined,
          flexGrow: 0, // o padrão do MUI (1) esticava os itens dentro da List em coluna
          justifyContent: compacta ? "center" : "flex-start",
          color: cor ?? barra.item,
          "&:hover": {
            bgcolor: barra.itemHover,
            color: cor ?? barra.itemHoverTexto,
          },
          "&.Mui-selected, &.Mui-selected:hover": {
            background: barra.itemAtivo,
            color: COR_SOBRE_GRADIENTE,
          },
        }}
      >
        <ListItemIcon
          sx={{ minWidth: 0, mr: compacta ? 0 : 1.5, color: "inherit" }}
        >
          <Badge
            variant={contagem ? "standard" : "dot"}
            badgeContent={contagem}
            max={99}
            color="error"
            invisible={!destaque && !contagem}
          >
            {typeof icone === "string" ? (
              <Icon sx={{ fontSize: subitem ? 18 : undefined }}>{icone}</Icon>
            ) : (
              icone
            )}
          </Badge>
        </ListItemIcon>
        {compacta ? (
          // até duas linhas; o nome inteiro continua no tooltip
          <Typography
            sx={{
              mt: 0.25,
              width: "100%",
              fontSize: 9,
              lineHeight: 1.15,
              fontWeight: 500,
              textAlign: "center",
              overflowWrap: "anywhere",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {texto}
          </Typography>
        ) : (
          <ListItemText
            primary={texto}
            sx={{ my: 0 }}
            slotProps={{
              primary: {
                noWrap: true,
                sx: { fontSize: subitem ? 12.5 : 13, fontWeight: 500 },
              },
            }}
          />
        )}
      </ListItemButton>
    </Tooltip>
  );
};

export default ItemBarra;
