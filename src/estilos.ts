// Estilos (sx) usados por mais de uma tela. Cores pelas variáveis --fnc-tx-* (cores.ts).

// Botão de contorno das telas de cards (Inicial e Transações), ao lado do botão principal.
export const estiloBotaoSecundario = {
  height: 44,
  borderRadius: "10px",
  bgcolor: "var(--fnc-tx-superficie)",
  border: "1px solid var(--fnc-tx-botao-borda)",
  color: "var(--fnc-tx-chip-texto)",
  "&:hover": { bgcolor: "var(--fnc-tx-chip-fundo)" },
};

// Vidro fosco: superfície translúcida que desfoca o fundo atrás dela (card da tabela da conta e
// gráficos do Dashboard, também maximizados)
export const estiloVidro = {
  bgcolor: "color-mix(in srgb, var(--fnc-tx-superficie) 55%, transparent)",
  backdropFilter: "blur(16px) saturate(140%)",
};

// Largura em que a barra lateral vira barra superior (também em LayoutPrincipal.css).
export const CONSULTA_CELULAR = "(max-width:768px)";
// celular em pé (ex.: 400×800): cards menores para caberem lado a lado
export const CONSULTA_ESTREITA = "(max-width:600px)";

// TabelaDados com as cores do tema MUI nos painéis laterais (ficam fora da área central, sem as variáveis --fnc-*)
export const ESTILOS_TABELA_TEMA = {
  barra: { color: "text.secondary" },
  container: {
    // o cabeçalho fixo continua visível: a tabela rola, não o painel
    maxHeight: "calc(100dvh - 190px)",
    bgcolor: "background.paper",
    border: 1,
    borderColor: "divider",
    borderRadius: 2,
  },
  tabela: {
    "& .MuiTableCell-root": {
      color: "text.primary",
      borderColor: "divider",
    },
    "& .MuiTableCell-alignRight": { textAlign: "right" },
    "& .MuiTableHead-root .MuiTableCell-root": {
      bgcolor: "background.default",
      color: "text.secondary",
    },
    "& .MuiTableBody-root .MuiTableRow-hover:hover": {
      bgcolor: "action.hover",
    },
  },
  // linhas separadas (cada linha um card)
  linhas: {
    color: "text.primary",
    "& .linha-separada": {
      bgcolor: "background.paper",
      border: 1,
      borderColor: "divider",
      "&:hover": { filter: "none", bgcolor: "action.hover" },
    },
    "& .linha-separada-rotulo": { color: "text.secondary" },
  },
};
