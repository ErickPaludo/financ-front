import React, { useEffect, useRef, useState } from "react";
import { Box, IconButton, MobileStepper } from "@mui/material";
import KeyboardArrowLeft from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRight from "@mui/icons-material/KeyboardArrowRight";

import ImagemTela, { type Imagem } from "../imagem-tela/ImagemTela";

const INTERVALO_MS = 10_000;
const LIMIAR_PX = 50;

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

  // Arrastar com o dedo: a imagem segue o dedo e, passando de LIMIAR_PX, troca de tela.
  // Toque mais vertical que horizontal é rolagem da página: o carrossel ignora.
  const inicioToque = useRef<{ x: number; y: number } | null>(null);
  const [arraste, setArraste] = useState(0);
  const tocar = (e: React.TouchEvent) => {
    inicioToque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const mover = (e: React.TouchEvent) => {
    const inicio = inicioToque.current;
    if (!inicio) return;
    const dx = e.touches[0].clientX - inicio.x;
    if (arraste === 0 && Math.abs(e.touches[0].clientY - inicio.y) > Math.abs(dx)) {
      inicioToque.current = null;
      return;
    }
    setArraste(dx);
  };
  const soltar = () => {
    if (Math.abs(arraste) > LIMIAR_PX) ir(arraste < 0 ? 1 : -1);
    inicioToque.current = null;
    setArraste(0);
  };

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
      aria-label="Telas do Financ Hub"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <Box
        onTouchStart={tocar}
        onTouchMove={mover}
        onTouchEnd={soltar}
        onTouchCancel={soltar}
        // o navegador cuida só da rolagem vertical; o gesto horizontal fica com o carrossel
        // no celular as imagens vão de borda a borda: a margem negativa anula o respiro do Container (16px)
        sx={{ display: "grid", touchAction: "pan-y", mx: { xs: -2, sm: 0 } }}
      >
        {imagens.map((img, i) => (
          <Box
            key={img.alt}
            aria-hidden={i !== passo}
            sx={{
              gridArea: "1 / 1",
              opacity: i === passo ? 1 : 0,
              visibility: i === passo ? "visible" : "hidden",
              transform: i === passo && arraste ? `translateX(${arraste}px)` : "none",
              // enquanto arrasta, segue o dedo sem atraso
              transition: arraste ? "none" : "opacity 0.45s ease, visibility 0.45s, transform 0.3s ease",
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          >
            <ImagemTela {...img} onAbrir={onAbrir} />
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
