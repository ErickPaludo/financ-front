import React from "react";
import { Box, useTheme } from "@mui/material";
import { PieChart } from "@mui/x-charts/PieChart";
import { BarChart } from "@mui/x-charts/BarChart";

import { CoresClaro, CoresEscuro } from "../../cores";

// Peças dos balões de resposta do Wall (perguntasWall.tsx)

type Moeda = (valor: number) => string;

export const Lista: React.FC<{ itens: React.ReactNode[] }> = ({ itens }) => (
  <Box component="ul" sx={{ m: 0, my: 0.5, pl: 2.5 }}>
    {itens.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </Box>
);

// sem cor salva ("Sem categoria"): o tom de apoio do tema
export const RoscaCategorias: React.FC<{
  categorias: { id: number; nome: string; cor: string; valor: number }[];
  moeda: Moeda;
}> = ({ categorias, moeda }) => {
  const apoio = useTheme().palette.text.disabled;
  return (
    <PieChart
      height={140}
      width={250}
      hideLegend
      series={[
        {
          data: categorias.map((c) => ({
            id: c.id,
            value: c.valor,
            label: c.nome,
            color: c.cor || apoio,
          })),
          innerRadius: "55%",
          paddingAngle: 1,
          cornerRadius: 3,
          valueFormatter: (item) => moeda(item.value),
        },
      ]}
    />
  );
};

export const BarrasSobra: React.FC<{
  meses: { rotulo: string; sobra: number }[];
  moeda: Moeda;
}> = ({ meses, moeda }) => {
  const claro = useTheme().palette.mode === "light";
  return (
    <BarChart
      height={160}
      width={250}
      hideLegend
      dataset={meses}
      xAxis={[{ scaleType: "band", dataKey: "rotulo" }]}
      yAxis={[
        {
          width: 0,
          disableLine: true,
          disableTicks: true,
          tickLabelStyle: { display: "none" },
        },
      ]}
      series={[
        {
          dataKey: "sobra",
          label: "Sobra",
          color: (claro ? CoresClaro : CoresEscuro).transacoes.graficoSaldo,
          valueFormatter: (v) => moeda(v ?? 0),
        },
      ]}
      margin={{ left: 0, right: 0, top: 8, bottom: 0 }}
    />
  );
};
