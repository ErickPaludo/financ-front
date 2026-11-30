import React from "react";
import { Box, ButtonBase } from "@mui/material";

import { estiloHover } from "../estilosLanding";

export type Imagem = { src: string; alt: string };

// Captura de tela clicável: `onAbrir` mostra ampliada (Dialog da Landing).
const ImagemTela: React.FC<Imagem & { onAbrir: (img: Imagem) => void; className?: string; carregarDepois?: boolean }> = ({
  src,
  alt,
  onAbrir,
  className,
  carregarDepois,
}) => (
  <ButtonBase
    className={className}
    onClick={() => onAbrir({ src, alt })}
    aria-label={`Ampliar: ${alt}`}
    sx={{
      display: "block",
      width: "100%",
      cursor: "zoom-in",
      ...estiloHover,
      // a borda é da imagem, não do botão; o foco por teclado acende a mesma borda
      "&:hover img, &.Mui-focusVisible img": { borderColor: "primary.main" },
    }}
  >
    <Box
      component="img"
      src={src}
      alt={alt}
      loading={carregarDepois ? "lazy" : undefined}
      sx={{
        display: "block",
        width: "100%",
        border: 1,
        borderColor: "divider",
        boxShadow: 8,
        transition: "border-color 0.2s ease",
      }}
    />
  </ButtonBase>
);

export default ImagemTela;
