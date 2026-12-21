import type React from "react";
import { useRef } from "react";

// Faixa que rola na horizontal (chips do Wall): com o mouse, arrastar para o lado rola a faixa e a
// roda do mouse também rola para o lado. No toque o navegador já arrasta sozinho, então só o mouse
// é tratado aqui. Um arraste não vira clique no chip em que começou.
// Uso: const arrastar = useArrastarRolagem<HTMLDivElement>(); <Stack {...arrastar} sx={{ overflowX: "auto" }}>
export function useArrastarRolagem<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const estado = useRef({ ativo: false, x: 0, rolagem: 0, moveu: false });

  const soltar = () => {
    estado.current.ativo = false;
  };

  return {
    ref,
    onPointerDown: (e: React.PointerEvent<T>) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !ref.current) return;
      estado.current = {
        ativo: true,
        x: e.clientX,
        rolagem: ref.current.scrollLeft,
        moveu: false,
      };
    },
    onPointerMove: (e: React.PointerEvent<T>) => {
      const s = estado.current;
      if (!s.ativo || !ref.current) return;
      const dx = e.clientX - s.x;
      // até 5px ainda é clique
      if (!s.moveu && Math.abs(dx) < 5) return;
      if (!s.moveu) {
        s.moveu = true;
        ref.current.setPointerCapture(e.pointerId);
      }
      ref.current.scrollLeft = s.rolagem - dx;
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
    // depois de arrastar, o clique que vem junto com o soltar não aciona o chip
    onClickCapture: (e: React.MouseEvent<T>) => {
      if (!estado.current.moveu) return;
      estado.current.moveu = false;
      e.stopPropagation();
      e.preventDefault();
    },
    // roda do mouse (vertical) rola a faixa para o lado
    onWheel: (e: React.WheelEvent<T>) => {
      if (!ref.current || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      ref.current.scrollLeft += e.deltaY;
    },
    onDragStart: (e: React.DragEvent<T>) => e.preventDefault(),
  };
}
