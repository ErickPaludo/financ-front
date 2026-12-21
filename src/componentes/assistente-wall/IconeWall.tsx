import { Box } from "@mui/material";

import wallJacare from "../../assets/WallJacare.svg";

// Ícone do Wall (jacaré; pedido do usuário) em todos os lugares do assistente. Máscara CSS para
// pintar na cor do texto, como um Icon: o SVG usa currentColor, que num <img> sairia preto
const IconeWall: React.FC<{ tamanho?: number }> = ({ tamanho = 24 }) => (
  <Box
    aria-hidden
    sx={{
      width: tamanho,
      height: tamanho,
      flexShrink: 0,
      bgcolor: "currentColor",
      mask: `url(${wallJacare}) center / contain no-repeat`,
    }}
  />
);

export default IconeWall;
