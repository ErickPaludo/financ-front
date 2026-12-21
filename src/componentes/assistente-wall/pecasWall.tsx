import React from "react";
import { Box, Stack, Tooltip, Typography, useTheme } from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";

import { CoresClaro, CoresEscuro } from "../../cores";
import { COR_VALOR } from "./coresWall";

// Peças dos balões de resposta do Wall (perguntasWall.tsx)

type Moeda = (valor: number) => string;

// valor no meio de uma frase, na cor do tipo
export const Cor: React.FC<{
  tipo: keyof typeof COR_VALOR;
  children: React.ReactNode;
}> = ({ tipo, children }) => (
  <Box
    component="span"
    sx={{ color: COR_VALOR[tipo], fontWeight: 600, whiteSpace: "nowrap" }}
  >
    {children}
  </Box>
);

export const Lista: React.FC<{ itens: React.ReactNode[] }> = ({ itens }) => (
  <Box component="ul" sx={{ m: 0, my: 0.5, pl: 2.5 }}>
    {itens.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </Box>
);

// Categorias com valor (como no mockup do Wall): por linha, o nome à esquerda e o valor à direita,
// com uma barra fina embaixo, proporcional à maior, na cor da categoria (pedido do usuário);
// sem cor salva ("Sem categoria"): a primária. Use em toda resposta que liste categorias e valores.
// `porcentagem` vai no tooltip; `detalhe` é uma linha pequena abaixo da barra (ex.: média).
export const BarrasCategorias: React.FC<{
  categorias: {
    id?: number;
    nome: string;
    cor?: string;
    valor: number;
    porcentagem?: number;
    detalhe?: string;
  }[];
  moeda: Moeda;
}> = ({ categorias, moeda }) => {
  const maior = Math.max(...categorias.map((c) => Math.abs(c.valor)), 0);
  return (
    <Stack spacing={1.25} sx={{ my: 1, width: "100%" }}>
      {categorias.map((c) => (
        <Tooltip
          key={c.id ?? c.nome}
          title={
            c.porcentagem !== undefined ? `${c.porcentagem}% do total` : ""
          }
          placement="top"
        >
          <Stack spacing={0.5}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ justifyContent: "space-between", alignItems: "baseline" }}
            >
              <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>
                {c.nome}
              </Typography>
              {/* no gráfico o valor fica na cor do texto, sem o vermelho de saída (pedido do usuário) */}
              <Typography
                variant="body2"
                sx={{ fontWeight: 600, whiteSpace: "nowrap" }}
              >
                {moeda(c.valor)}
              </Typography>
            </Stack>
            <Box
              sx={{
                height: 8,
                borderRadius: 4,
                bgcolor: "action.hover",
                overflow: "hidden",
              }}
            >
              <Box
                sx={{
                  height: "100%",
                  borderRadius: 4,
                  width: maior ? `${(Math.abs(c.valor) / maior) * 100}%` : 0,
                  bgcolor: c.cor || "primary.main",
                }}
              />
            </Box>
            {c.detalhe && (
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {c.detalhe}
              </Typography>
            )}
          </Stack>
        </Tooltip>
      ))}
    </Stack>
  );
};

// Valores em linhas (rótulo à esquerda, valor à direita), um por linha: nada de juntar vários
// valores numa frase com vírgula ou ponto e vírgula (pedido do usuário: ficava ilegível).
// `cor`: cor do valor (ex.: "success.main"); `destaque`: valor maior, para o total ou o saldo final.
export type LinhaValor = {
  rotulo: string;
  valor: React.ReactNode;
  cor?: string;
  destaque?: boolean;
};
export const Valores: React.FC<{ linhas: LinhaValor[] }> = ({ linhas }) => (
  <Stack spacing={0.75} sx={{ my: 1, width: "100%" }}>
    {linhas.map((l) => (
      <Stack
        key={l.rotulo}
        direction="row"
        spacing={1}
        sx={{ justifyContent: "space-between", alignItems: "baseline" }}
      >
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {l.rotulo}
        </Typography>
        <Typography
          variant={l.destaque ? "subtitle1" : "body2"}
          sx={{ fontWeight: l.destaque ? 700 : 600, color: l.cor, whiteSpace: "nowrap" }}
        >
          {l.valor}
        </Typography>
      </Stack>
    ))}
  </Stack>
);

// Comparação lado a lado (como no mockup: "Comparar com outra conta"): uma coluna por item,
// uma linha por rótulo; a primeira coluna tem os rótulos.
export const Comparacao: React.FC<{
  colunas: string[];
  linhas: { rotulo: string; valores: React.ReactNode[]; cor?: string; destaque?: boolean }[];
}> = ({ colunas, linhas }) => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: `64px repeat(${colunas.length}, minmax(0, 1fr))`,
      columnGap: 1.25,
      rowGap: 0.75,
      alignItems: "baseline",
      my: 1,
      width: "100%",
      typography: "body2",
    }}
  >
    <span />
    {colunas.map((c) => (
      <Typography
        key={c}
        variant="caption"
        noWrap
        title={c}
        sx={{ color: "text.secondary", fontWeight: 600 }}
      >
        {c}
      </Typography>
    ))}
    {linhas.map((l) => (
      <React.Fragment key={l.rotulo}>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {l.rotulo}
        </Typography>
        {l.valores.map((v, i) => (
          <Typography
            key={i}
            variant={l.destaque ? "subtitle2" : "body2"}
            sx={{ fontWeight: l.destaque ? 700 : 600, color: l.cor, whiteSpace: "nowrap" }}
          >
            {v}
          </Typography>
        ))}
      </React.Fragment>
    ))}
  </Box>
);

export const BarrasSobra: React.FC<{
  meses: { rotulo: string; sobra: number }[];
  moeda: Moeda;
}> = ({ meses, moeda }) => {
  // só sobra: cor padrão do gráfico de saldo (as cores de tipo são só para respostas com mais de um tipo)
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

// fim de uma lista cortada: "E mais 3."
export const EMais: React.FC<{ quantos: number }> = ({ quantos }) => (
  <Typography variant="body2">E mais {quantos}.</Typography>
);
