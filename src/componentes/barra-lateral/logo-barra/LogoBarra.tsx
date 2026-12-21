import React from "react";
import { Box } from "@mui/material";

import type { ModoCor } from "../../../tema";
import logoAzul from "../../../assets/pldprojects-logo-azul.svg";
import logoBranca from "../../../assets/pldprojects-logo-azul-clara.svg";

// Só o SVG, sem quadro: azul-escuro na barra branca, branco na barra escura.
const LogoBarra: React.FC<{ modo: ModoCor; tamanho: number }> = ({
  modo,
  tamanho,
}) => (
  <Box
    component="img"
    src={modo === "claro" ? logoAzul : logoBranca}
    alt="" // decorativa: o nome Financ Hub está ao lado
    sx={{
      width: tamanho,
      height: tamanho,
      flexShrink: 0,
      objectFit: "contain",
      // o desenho pesa embaixo (centro de massa ~14% abaixo do centro do SVG): sobe para parecer centralizado
      transform: "translateY(-10%)",
    }}
  />
);

export default LogoBarra;
