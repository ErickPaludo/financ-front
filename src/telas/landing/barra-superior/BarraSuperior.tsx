import React, { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { AppBar, Box, Button, Container, IconButton, Menu, MenuItem, Stack, Toolbar, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import MenuIcon from "@mui/icons-material/Menu";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";

import logoClara from "../../../assets/pldprojects-logo-azul-clara.svg";
import logoAzul from "../../../assets/pldprojects-logo-azul.svg";

// Âncoras das seções da landing (o `id` de cada `Secao`).
const LINKS_SECOES = [
  { id: "inicio", rotulo: "Início" },
  { id: "recursos", rotulo: "Recursos" },
  { id: "telas", rotulo: "Telas" },
  { id: "numeros", rotulo: "Números" },
];

// Barra fixa no topo da landing: links para as seções, modo claro/escuro, Entrar e Criar conta.
const BarraSuperior: React.FC<{ escuro: boolean; alternarModo: () => void }> = ({ escuro, alternarModo }) => {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const fecharMenu = () => setAncora(null);
  const proximoModo = escuro ? "claro" : "escuro";

  return (
    <AppBar
      position="sticky"
      color="transparent"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: (t) => alpha(t.palette.background.default, 0.8),
        backdropFilter: "blur(12px)",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 1 }}>
          <Stack
            component="a"
            href="#inicio"
            direction="row"
            sx={{ alignItems: "center", gap: 1, color: "inherit", textDecoration: "none", mr: "auto" }}
          >
            <Box component="img" src={escuro ? logoClara : logoAzul} alt="" sx={{ height: 32 }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              FinancHub
            </Typography>
          </Stack>

          <Stack component="nav" direction="row" sx={{ display: { xs: "none", md: "flex" }, gap: 0.5, mr: 2 }}>
            {LINKS_SECOES.map((l) => (
              <Button key={l.id} href={`#${l.id}`} color="inherit">
                {l.rotulo}
              </Button>
            ))}
          </Stack>

          <IconButton onClick={alternarModo} aria-label={`Ativar modo ${proximoModo}`} title={`Ativar modo ${proximoModo}`}>
            {escuro ? <LightModeOutlined /> : <DarkModeOutlined />}
          </IconButton>
          <Button component={RouterLink} to="/login" color="inherit" sx={{ display: { xs: "none", sm: "inline-flex" } }}>
            Entrar
          </Button>
          <Button component={RouterLink} to="/registrar" variant="contained">
            Criar conta
          </Button>

          {/* no celular os links vão para um menu */}
          <IconButton aria-label="Abrir navegação" onClick={(e) => setAncora(e.currentTarget)} sx={{ display: { md: "none" } }}>
            <MenuIcon />
          </IconButton>
          <Menu anchorEl={ancora} open={!!ancora} onClose={fecharMenu}>
            {LINKS_SECOES.map((l) => (
              <MenuItem key={l.id} component="a" href={`#${l.id}`} onClick={fecharMenu}>
                {l.rotulo}
              </MenuItem>
            ))}
            <MenuItem component={RouterLink} to="/login" sx={{ display: { sm: "none" } }}>
              Entrar
            </MenuItem>
          </Menu>
        </Toolbar>
      </Container>
    </AppBar>
  );
};

export default BarraSuperior;
