import React, { useEffect, useState } from "react";
import { Box, IconButton, MobileStepper } from "@mui/material";
import KeyboardArrowLeft from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRight from "@mui/icons-material/KeyboardArrowRight";

import ImagemTela, { type Imagem } from "../imagem-tela/ImagemTela";

const INTERVALO_MS = 10_000;

// Carrossel das telas de PC no topo (MUI não tem Carousel: MobileStepper é o padrão da doc).
// Imagens empilhadas no mesmo grid, troca por fade; as ocultas saem do foco e do leitor de tela.
const Carrossel: React.FC<{ imagens: Imagem[]; onAbrir: (img: Imagem) => void; className?: string }> = ({
  imagens,
  onAbrir,
  className,
}) => {
  const [passo, setPasso] = useState(0);
  // pausa com o mouse em cima ou foco dentro: dá tempo de ver/ler a tela (WCAG 2.2.2)
  const [pausado, setPausado] = useState(false);
  const total = imagens.length;
  const ir = (delta: number) => setPasso((p) => (p + delta + total) % total);

  // depender de `passo` reinicia a contagem depois de um clique nas setas
  useEffect(() => {
    if (pausado) return;
    const id = setTimeout(() => setPasso((p) => (p + 1) % total), INTERVALO_MS);
    return () => clearTimeout(id);
  }, [passo, pausado, total]);

  return (
    <Box
      className={className}
      role="region"
      aria-roledescription="carrossel"
      aria-label="Telas do FinancHub"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <Box sx={{ display: "grid" }}>
        {imagens.map((img, i) => (
          <Box
            key={img.alt}
            aria-hidden={i !== passo}
            sx={{
              gridArea: "1 / 1",
              opacity: i === passo ? 1 : 0,
              visibility: i === passo ? "visible" : "hidden",
              transition: "opacity 0.45s ease, visibility 0.45s",
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          >
            <ImagemTela {...img} carregarDepois={i !== 0} onAbrir={onAbrir} />
          </Box>
        ))}
      </Box>
      <MobileStepper
        variant="dots"
        position="static"
        steps={total}
        activeStep={passo}
        sx={{ bgcolor: "transparent", mt: 1.5, maxWidth: 320, mx: "auto" }}
        backButton={
          <IconButton onClick={() => ir(-1)} aria-label="Tela anterior">
            <KeyboardArrowLeft />
          </IconButton>
        }
        nextButton={
          <IconButton onClick={() => ir(1)} aria-label="Próxima tela">
            <KeyboardArrowRight />
          </IconButton>
        }
      />
    </Box>
  );
};

export default Carrossel;
