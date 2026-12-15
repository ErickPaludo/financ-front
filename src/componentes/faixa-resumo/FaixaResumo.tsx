import type { ReactNode } from "react";
import { Box, Paper, Typography } from "@mui/material";

// divisória de 1px à direita e embaixo de cada segmento: o card corta as que caem na borda,
// então ficam certas com qualquer número de colunas por linha
export const DIVISORIAS =
  "1px 0 0 0 var(--fnc-tx-borda), 0 1px 0 0 var(--fnc-tx-borda)";

// Resumo em um card só, dividido em segmentos (Inicial, tela da conta e "Ver detalhes").
// Uma coluna no celular, até duas em telas médias e `colunas` a partir de md.
const FaixaResumo: React.FC<{
  colunas: number;
  corLateral?: string; // faixa de destaque à esquerda, na altura toda do card (sem fundo)
  children: ReactNode;
}> = ({ colunas, corLateral, children }) => (
  <Paper
    elevation={0}
    className="surgir-filhos"
    sx={{
      display: "grid",
      gridTemplateColumns: {
        xs: "1fr",
        sm: `repeat(${Math.min(colunas, 2)}, minmax(0, 1fr))`,
        md: `repeat(${colunas}, minmax(0, 1fr))`,
      },
      bgcolor: "var(--fnc-tx-superficie)",
      backgroundImage: "none",
      border: "1px solid var(--fnc-tx-borda)",
      // no card, não no primeiro segmento: quebrado em linhas, ela continua na altura toda
      // (pedido do usuário); a borda também, para a faixa encostar na beirada
      ...(corLateral && {
        position: "relative",
        borderLeftColor: corLateral,
        // por cima dos segmentos: as divisórias entre as linhas passavam sobre ela
        "&::before": {
          content: '""',
          position: "absolute",
          inset: "0 auto 0 0",
          width: 8,
          bgcolor: corLateral,
          zIndex: 1,
          pointerEvents: "none",
        },
      }),
      borderRadius: "14px",
      overflow: "hidden", // corta as divisórias que caem na borda
      // com overflow hidden, numa coluna flex de altura fixa (tela da conta) o card encolhia
      // até sumir quando a tela ficava baixa: não encolhe, a página rola
      flexShrink: 0,
    }}
  >
    {children}
  </Paper>
);

// Uma parte da faixa: rótulo, valor e, se houver, uma linha de detalhe.
export const SegmentoResumo: React.FC<{
  rotulo: string;
  valor: string;
  corValor?: string;
  detalhe?: ReactNode;
  titulo?: string; // texto completo do detalhe, quando ele é cortado
}> = ({ rotulo, valor, corValor, detalhe, titulo }) => (
  <Box
    sx={{
      p: "17px 20px",
      minWidth: 0,
      boxShadow: DIVISORIAS,
    }}
  >
    <Typography sx={{ fontSize: 14, color: "var(--fnc-tx-apoio)" }}>
      {rotulo}
    </Typography>
    <Typography
      sx={{
        fontSize: 24,
        fontWeight: 600,
        lineHeight: 1.4,
        fontVariantNumeric: "tabular-nums",
        color: corValor ?? "var(--fnc-tx-texto)",
        overflowWrap: "anywhere",
      }}
    >
      {valor}
    </Typography>
    {detalhe && (
      <Typography
        title={titulo}
        noWrap // não cabe: reticências e o texto completo no title
        sx={{
          fontSize: 13,
          color: "var(--fnc-tx-apoio)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {detalhe}
      </Typography>
    )}
  </Box>
);

export default FaixaResumo;
