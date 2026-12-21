import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Box, Chip } from "@mui/material";

// Chips dos filtros numa linha só, do tamanho da tela: os que não cabem ficam ocultos e o "+N" no
// fim abre `verTodos` (lista das categorias), para ver o que está selecionado (pedido do usuário)
const LinhaChips: React.FC<{
  children: ReactNode;
  verTodos: (ancora: HTMLElement) => void;
}> = ({ children, verTodos }) => {
  const linha = useRef<HTMLDivElement>(null);
  const [ocultos, setOcultos] = useState(0);

  // conta os chips que passam da borda; roda a cada render (chips mudaram) e ao redimensionar
  useLayoutEffect(() => {
    const el = linha.current;
    if (!el) return;
    const contar = () => {
      const limite = el.clientWidth;
      // offsetLeft relativo à linha (position: relative)
      const n = [...(el.children as HTMLCollectionOf<HTMLElement>)].filter(
        (c) => c.offsetLeft + c.offsetWidth > limite + 1,
      ).length;
      setOcultos((atual) => (atual === n ? atual : n));
    };
    contar();
    const observador = new ResizeObserver(contar);
    observador.observe(el);
    return () => observador.disconnect();
  });

  return (
    <>
      <Box
        ref={linha}
        sx={{
          position: "relative",
          display: "flex",
          flex: "1 1 0",
          minWidth: 0,
          gap: 1,
          overflow: "hidden",
          alignItems: "center",
          "& > *": { flexShrink: 0 },
        }}
      >
        {children}
      </Box>
      {ocultos > 0 && (
        <Chip
          size="small"
          label={`+${ocultos}`}
          title={`Mais ${ocultos}: clique para ver as categorias`}
          onClick={(e) => verTodos(e.currentTarget)}
          sx={{ flexShrink: 0 }}
        />
      )}
    </>
  );
};

export default LinhaChips;
