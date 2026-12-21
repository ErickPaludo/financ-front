// cores dos valores do Wall (pedido do usuário): entrada verde, saída vermelha, sobra amarela, só nas
// respostas que mostram mais de um tipo; resposta de um tipo só usa a cor padrão. Fica fora de pecasWall.tsx porque arquivo de componente só exporta componentes (fast refresh)
export const COR_VALOR = {
  entrada: "success.main",
  saida: "error.main",
  sobra: "warning.main",
} as const;

// links do Wall que abrem a tela de movimentações ("Ver transações", "ver" dos duplicados):
// branco (cor do texto: branco no escuro, preto no claro), negrito e sublinhado (pedido do usuário)
export const ESTILO_LINK = {
  color: "text.primary",
  fontWeight: 700,
  textDecoration: "underline",
  textDecorationColor: "currentColor",
  textUnderlineOffset: "3px",
  "&:hover": { textDecoration: "underline", bgcolor: "transparent" },
} as const;

// cor do texto, não a primária: branco no escuro (o azul sumia no fundo) e preto no claro (pedidos do usuário)
export const COR_DO_TEXTO = { color: "text.primary", borderColor: "text.primary" };

// faixa de chips que rola na horizontal (arrastando com mouse, dedo ou roda), sem barra de rolagem
export const ESTILO_FAIXA = {
  gap: 0.75,
  overflowX: "auto",
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": { display: "none" },
  cursor: "grab",
  userSelect: "none",
  "&:active": { cursor: "grabbing" },
  "& .MuiChip-root": { cursor: "inherit" },
} as const;
