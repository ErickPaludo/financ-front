import React, { useContext, useState } from "react";
import {
  Avatar,
  Box,
  Divider,
  Icon,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from "@mui/material";

import { AuthContext } from "../../../contexts/AuthContext";
import { useCoresBarra } from "../../../hooks/useCoresBarra";
import { iniciais } from "../../../utils/formatacao";
import type { ModoCor } from "../../../tema";
import {
  COR_PERIGO,
  COR_SOBRE_GRADIENTE,
  TAMANHO_AVATAR,
} from "../constantesBarra";

// Rodapé da barra: cartão do usuário (nome e e-mail) que abre o menu com as opções do usuário,
// o modo claro/escuro e o "Deslogar". `compacta`: só o avatar.
const CartaoUsuario: React.FC<{
  compacta: boolean;
  modo: ModoCor;
  opcoesAbertas: boolean; // painel "Opções do usuário" aberto: o item do menu fica selecionado
  aoAbrirOpcoes: () => void;
  aoAlternarModo: () => void;
  aoDeslogar: () => void;
}> = ({
  compacta,
  modo,
  opcoesAbertas,
  aoAbrirOpcoes,
  aoAlternarModo,
  aoDeslogar,
}) => {
  const { user } = useContext(AuthContext);
  const barra = useCoresBarra();
  const nomeUsuario = user?.nomeCompleto || "Usuário";
  // elemento onde o menu abre (o próprio cartão); null = fechado
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  // fecha o menu e executa a ação do item
  const escolher = (acao: () => void) => () => {
    setAncora(null);
    acao();
  };

  return (
    <Box
      sx={{
        p: 1,
        bgcolor: barra.rodape,
        borderTop: `1px solid ${barra.divisoria}`,
      }}
    >
      <Tooltip
        title={
          compacta
            ? `${nomeUsuario}${user?.email ? ` · ${user.email}` : ""}`
            : ""
        }
        placement="right"
      >
        <ListItemButton
          onClick={(e) => setAncora(e.currentTarget)}
          aria-haspopup="menu"
          aria-expanded={Boolean(ancora)}
          aria-controls={ancora ? "menu-usuario" : undefined}
          aria-label="Opções do usuário"
          sx={{
            p: compacta ? 1 : 1.25,
            gap: 1.25,
            justifyContent: compacta ? "center" : "flex-start",
            // direto na barra: sem fundo próprio, só o realce ao passar o mouse
            borderRadius: 1,
            "&:hover": { bgcolor: barra.itemHover },
          }}
        >
          <Avatar
            sx={{
              bgcolor: "primary.main",
              color: COR_SOBRE_GRADIENTE,
              fontSize: 14,
              fontWeight: 700,
              width: TAMANHO_AVATAR,
              height: TAMANHO_AVATAR,
            }}
          >
            {iniciais(nomeUsuario)}
          </Avatar>
          {!compacta && (
            <>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  noWrap
                  title={nomeUsuario}
                  sx={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: barra.titulo,
                    lineHeight: 1.3,
                  }}
                >
                  {nomeUsuario}
                </Typography>
                {user?.email && (
                  <Typography
                    noWrap
                    title={user.email}
                    sx={{ fontSize: 12, color: barra.apoio, lineHeight: 1.3 }}
                  >
                    {user.email}
                  </Typography>
                )}
              </Box>
              <Icon sx={{ color: barra.apoio }}>unfold_more</Icon>
            </>
          )}
        </ListItemButton>
      </Tooltip>

      <Menu
        id="menu-usuario"
        anchorEl={ancora}
        open={Boolean(ancora)}
        onClose={() => setAncora(null)}
        anchorOrigin={{
          vertical: "top",
          horizontal: compacta ? "right" : "center",
        }}
        transformOrigin={{
          vertical: "bottom",
          horizontal: compacta ? "left" : "center",
        }}
        slotProps={{ paper: { sx: { minWidth: 220, mb: 1 } } }}
      >
        <MenuItem selected={opcoesAbertas} onClick={escolher(aoAbrirOpcoes)}>
          <ListItemIcon>
            <Icon fontSize="small">manage_accounts</Icon>
          </ListItemIcon>
          <ListItemText>Opções de usuário</ListItemText>
        </MenuItem>
        <MenuItem onClick={escolher(aoAlternarModo)}>
          <ListItemIcon>
            <Icon fontSize="small">
              {modo === "escuro" ? "light_mode" : "dark_mode"}
            </Icon>
          </ListItemIcon>
          <ListItemText>
            {modo === "escuro" ? "Modo claro" : "Modo escuro"}
          </ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={escolher(aoDeslogar)} sx={{ color: COR_PERIGO }}>
          <ListItemIcon sx={{ color: "inherit" }}>
            <Icon fontSize="small">logout</Icon>
          </ListItemIcon>
          <ListItemText>Deslogar</ListItemText>
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default CartaoUsuario;
