import React from "react";
import { Box, Container } from "@mui/material";
import { alpha } from "@mui/material/styles";

// Faixa da largura da página, com o conteúdo centralizado; `destaque` alterna com fundo (pedido do usuário).
const Secao: React.FC<{
  id?: string;
  children: React.ReactNode;
  destaque?: boolean;
  // primeira seção: menos espaço em cima para o carrossel caber inteiro na primeira tela
  topo?: boolean;
}> = ({ id, children, destaque, topo }) => (
  <Box
    component="section"
    id={id}
    sx={{
      py: { xs: 6, md: 10 },
      ...(topo && { pt: { xs: 3, md: 4 } }),
      // altura do Toolbar da BarraSuperior: o link não esconde o começo da seção atrás dela
      scrollMarginTop: 64,
      ...(destaque && {
        borderBlock: 1,
        borderColor: "divider",
        bgcolor: (t) => alpha(t.palette.background.paper, 0.55),
      }),
    }}
  >
    <Container maxWidth="lg">{children}</Container>
  </Box>
);

export default Secao;
