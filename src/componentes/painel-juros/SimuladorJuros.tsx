import { useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Icon,
  IconButton,
  InputAdornment,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import AccountBalance from "@mui/icons-material/AccountBalance";
import BarChartIcon from "@mui/icons-material/BarChart";
import DeleteOutline from "@mui/icons-material/DeleteOutlineOutlined";
import DonutLarge from "@mui/icons-material/DonutLarge";
import EditOutlined from "@mui/icons-material/EditOutlined";
import Save from "@mui/icons-material/Save";
import ShowChart from "@mui/icons-material/ShowChart";
import StackedLineChart from "@mui/icons-material/StackedLineChart";
import TableRows from "@mui/icons-material/TableRows";
import { BarChart } from "@mui/x-charts/BarChart";
import { LineChart } from "@mui/x-charts/LineChart";
import { PieChart } from "@mui/x-charts/PieChart";
import { useDrawingArea } from "@mui/x-charts/hooks";
import { ptBRLocaleText } from "@mui/x-charts/locales";

import { ESTILOS_TABELA_TEMA } from "../../estilos";
import { useBuscaApi } from "../../hooks/useBuscaApi";
import type { ContaResponse } from "../../models/contas-usuarios/GetContasBancarias";
import CampoTexto from "../../props/campo-texto/CampoTexto";
import InputPrice from "../../props/input-price/InputPrice";
import { formatarMoeda, normalizarNome } from "../../utils/formatacao";
import TabelaDados, { type ColunaTabela } from "../tabela-dados/TabelaDados";
import {
  CHAVE_CENARIOS,
  comCenario,
  lerCenarios,
  semCenario,
  type Cenario,
} from "./cenarios";
import {
  calcularJuros,
  evolucaoJuros,
  LIMITE_LINHAS,
  type LinhaEvolucao,
  type Simulacao,
  type UnidadePeriodo,
  type UnidadeTaxa,
} from "./jurosCompostos";

type Parametros = Omit<Cenario, "nome" | "idConta"> & {
  idConta: number | null;
};

const PADRAO: Parametros = {
  valorInicial: 0,
  aporteMensal: 0,
  taxa: "",
  unidadeTaxa: "ano",
  periodo: "",
  unidadePeriodo: "anos",
  idConta: null,
};

const NOME_UNIDADE: Record<UnidadePeriodo, string> = {
  dias: "Dia",
  meses: "Mês",
  anos: "Ano",
};

const moeda = (chave: keyof LinhaEvolucao) => (linha: LinhaEvolucao) =>
  formatarMoeda(linha[chave]);

const moedaCompacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const percentual = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});
const MESES_ABREV = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

// linha 1 = mês (ou dia) seguinte ao atual
const rotuloData = (numero: number, unidade: UnidadePeriodo) => {
  const hoje = new Date();
  if (unidade === "dias")
    return new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      hoje.getDate() + numero,
    ).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  const d = new Date(hoje.getFullYear(), hoje.getMonth() + numero, 1);
  return `${MESES_ABREV[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`;
};

const lerSalvos = () => {
  try {
    return lerCenarios(localStorage.getItem(CHAVE_CENARIOS));
  } catch {
    return []; // localStorage bloqueado
  }
};

// aceita "1,5" e "1.5"; vazio ou inválido conta como 0
const lerNumero = (texto: string) =>
  Math.max(0, Number(texto.replace(",", ".")) || 0);

// o saldo da conta muda sozinho: com conta vinculada, o valor inicial não conta como alteração
const houveAlteracao = (p: Parametros, c: Cenario) =>
  (p.idConta == null && p.valorInicial !== c.valorInicial) ||
  p.aporteMensal !== c.aporteMensal ||
  lerNumero(p.taxa) !== lerNumero(c.taxa) ||
  p.unidadeTaxa !== c.unidadeTaxa ||
  lerNumero(p.periodo) !== lerNumero(c.periodo) ||
  p.unidadePeriodo !== c.unidadePeriodo ||
  p.idConta !== (c.idConta ?? null);

const Bolinha: React.FC<{ cor: string }> = ({ cor }) => (
  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: cor }} />
);

const CentroRosca: React.FC<{ valor: string }> = ({ valor }) => {
  const { width, height, left, top } = useDrawingArea();
  const { palette } = useTheme();
  const x = left + width / 2;
  const y = top + height / 2;
  const texto = {
    x,
    textAnchor: "middle",
    dominantBaseline: "central",
  } as const;
  return (
    <>
      <text
        {...texto}
        y={y - 10}
        fontSize={24}
        fontWeight={700}
        fill={palette.text.primary}
      >
        {valor}
      </text>
      <text {...texto} y={y + 16} fontSize={12} fill={palette.text.secondary}>
        do total é juros
      </text>
    </>
  );
};

type TipoGrafico = "area" | "barras" | "rosca";
type Serie = "investido" | "juros";
const TIPOS_GRAFICO = [
  {
    valor: "area",
    rotulo: "Área empilhada",
    icone: <StackedLineChart fontSize="small" />,
  },
  {
    valor: "barras",
    rotulo: "Barras empilhadas",
    icone: <BarChartIcon fontSize="small" />,
  },
  {
    valor: "rosca",
    rotulo: "Composição final",
    icone: <DonutLarge fontSize="small" />,
  },
] as const;

const GraficoJuros: React.FC<{
  linhas: LinhaEvolucao[];
  unidade: UnidadePeriodo;
}> = ({ linhas, unidade }) => {
  const { palette } = useTheme();
  const [tipo, setTipo] = useState<TipoGrafico>("area");
  const [series, setSeries] = useState<Serie[]>(["investido", "juros"]);
  const [anual, setAnual] = useState(true);
  const cor: Record<Serie, string> = {
    investido: palette.text.secondary,
    juros: palette.success.main,
  };

  if (linhas.length === 0)
    return (
      <Typography sx={{ color: "text.secondary", textAlign: "center", py: 6 }}>
        Preencha os parâmetros para ver o gráfico.
      </Typography>
    );

  const permiteAnual = unidade === "meses" && linhas.length > 24;
  const dados = (
    permiteAnual && anual
      ? linhas.filter((l) => l.numero % 12 === 0 || l.numero === linhas.length)
      : linhas
  ).map((l) => ({
    rotulo:
      permiteAnual && anual
        ? `Ano ${Math.ceil(l.numero / 12)}`
        : rotuloData(l.numero, unidade),
    investido: l.investido,
    juros: l.juros,
  }));
  const ultima = linhas[linhas.length - 1];
  const formatador = (v: number | null) => (v == null ? "" : formatarMoeda(v));
  const definicaoSeries = (
    [
      { dataKey: "investido", label: "Valor aplicado" },
      { dataKey: "juros", label: "Juros acumulado" },
    ] as const
  )
    .filter((s) => series.includes(s.dataKey))
    .map((s) => ({
      ...s,
      color: cor[s.dataKey],
      stack: "total",
      valueFormatter: formatador,
    }));
  const eixoY = [
    { valueFormatter: (v: number) => moedaCompacta.format(v), width: 72 },
  ];

  return (
    <Stack sx={{ gap: 2 }}>
      <Stack
        direction="row"
        useFlexGap
        sx={{ gap: 1, flexWrap: "wrap", alignItems: "center" }}
      >
        <ToggleButtonGroup
          size="small"
          exclusive
          value={tipo}
          onChange={(_, v: TipoGrafico | null) => v && setTipo(v)}
          aria-label="Tipo de gráfico"
        >
          {TIPOS_GRAFICO.map((t) => (
            <Tooltip key={t.valor} title={t.rotulo}>
              <ToggleButton value={t.valor} aria-label={t.rotulo}>
                {t.icone}
              </ToggleButton>
            </Tooltip>
          ))}
        </ToggleButtonGroup>
        {tipo !== "rosca" && (
          <ToggleButtonGroup
            size="small"
            value={series}
            // a última visível não sai: o gráfico ficaria vazio
            onChange={(_, v: Serie[]) => v.length > 0 && setSeries(v)}
            aria-label="Séries do gráfico"
          >
            <ToggleButton value="investido" sx={{ gap: 1 }}>
              <Bolinha cor={cor.investido} /> Valor aplicado
            </ToggleButton>
            <ToggleButton value="juros" sx={{ gap: 1 }}>
              <Bolinha cor={cor.juros} /> Juros
            </ToggleButton>
          </ToggleButtonGroup>
        )}
        {tipo !== "rosca" && permiteAnual && (
          <ToggleButtonGroup
            size="small"
            exclusive
            value={anual ? "anual" : "mensal"}
            onChange={(_, v: string | null) => v && setAnual(v === "anual")}
            aria-label="Granularidade"
            sx={{ ml: { sm: "auto" } }}
          >
            <ToggleButton value="mensal">Mensal</ToggleButton>
            <ToggleButton value="anual">Anual</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Stack>

      {tipo === "area" && (
        <LineChart
          height={320}
          hideLegend
          localeText={ptBRLocaleText}
          grid={{ horizontal: true }}
          dataset={dados}
          xAxis={[{ scaleType: "point", dataKey: "rotulo" }]}
          yAxis={eixoY}
          series={definicaoSeries.map((s) => ({
            ...s,
            area: true,
            showMark: false,
          }))}
        />
      )}
      {tipo === "barras" && (
        <BarChart
          height={320}
          hideLegend
          localeText={ptBRLocaleText}
          grid={{ horizontal: true }}
          dataset={dados}
          xAxis={[{ scaleType: "band", dataKey: "rotulo" }]}
          yAxis={eixoY}
          series={definicaoSeries}
        />
      )}
      {tipo === "rosca" && (
        <PieChart
          height={300}
          hideLegend
          localeText={ptBRLocaleText}
          series={[
            {
              innerRadius: 80,
              outerRadius: 120,
              paddingAngle: 2,
              cornerRadius: 4,
              valueFormatter: (item) => formatarMoeda(item.value),
              data: [
                {
                  id: "investido",
                  label: "Valor aplicado",
                  value: ultima.investido,
                  color: cor.investido,
                },
                {
                  id: "juros",
                  label: "Juros",
                  value: Math.max(0, ultima.juros),
                  color: cor.juros,
                },
              ],
            },
          ]}
        >
          <CentroRosca
            valor={percentual.format(
              ultima.montante > 0 ? ultima.juros / ultima.montante : 0,
            )}
          />
        </PieChart>
      )}
    </Stack>
  );
};

const CardResumo: React.FC<{
  rotulo: string;
  valor: number;
  destaque?: boolean;
}> = ({ rotulo, valor, destaque }) => (
  <Paper
    variant="outlined"
    sx={{
      p: { xs: 1.25, sm: 2 },
      height: "100%",
      borderRadius: "14px",
      ...(destaque && {
        bgcolor: "primary.main",
        color: "primary.contrastText",
        borderColor: "primary.main",
      }),
    }}
  >
    <Typography sx={{ fontSize: { xs: 11, sm: 12 }, opacity: 0.8 }}>
      {rotulo}
    </Typography>
    {/* estreito, o valor quebra em vez de ser cortado */}
    <Typography
      sx={{
        fontSize: { xs: 14, sm: 18 },
        fontWeight: 700,
        overflowWrap: "anywhere",
      }}
    >
      {formatarMoeda(valor)}
    </Typography>
  </Paper>
);

type ModoNome = "novo" | "renomear";
type Aviso = { tipo: "success" | "error"; texto: string };

// Estado da simulação: só existe com o diálogo aberto (cada abertura começa do zero e busca as contas)
// "Juros compostos" da barra lateral (subpainel): simulação que recalcula a cada digitação, com cenários salvos.
const ConteudoJuros: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { dados: dadosContas, erro: erroContas } =
    useBuscaApi<ContaResponse>("/ContasUsuarios");
  const contas = (dadosContas?.conteudo.contas ?? []).filter(
    (c) => c.status === 0,
  );
  // saldo negativo começa do zero: o campo de valor não aceita negativo
  const saldoDe = (idConta: number) =>
    Math.max(0, contas.find((c) => c.idConta === idConta)?.saldoAtual ?? 0);

  const [p, setP] = useState<Parametros>(PADRAO);
  const atualizar = (mudanca: Partial<Parametros>) =>
    setP((atual) => ({ ...atual, ...mudanca }));
  const [cenarios, setCenarios] = useState<Cenario[]>(lerSalvos);
  const [nomeAberto, setNomeAberto] = useState(""); // "" = Novo cenário
  const cenario = cenarios.find((c) => c.nome === nomeAberto);
  const alterado = !!cenario && houveAlteracao(p, cenario);
  const contaVinculada = contas.find((c) => c.idConta === p.idConta);

  const [exibicao, setExibicao] = useState<"tabela" | "grafico">("tabela");
  const [ancoraContas, setAncoraContas] = useState<HTMLElement | null>(null);
  const [modoNome, setModoNome] = useState<ModoNome | null>(null);
  const [nome, setNome] = useState("");
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const gravar = (
    lista: Cenario[],
    acao: "salvar" | "excluir",
    sucesso: string,
  ) => {
    try {
      localStorage.setItem(CHAVE_CENARIOS, JSON.stringify(lista));
      setCenarios(lista);
      setAviso({ tipo: "success", texto: sucesso });
      return true;
    } catch {
      setAviso({
        tipo: "error",
        texto: `Não foi possível ${acao} o cenário. Tente novamente.`,
      });
      return false;
    }
  };

  const abrirCenario = (nomeCenario: string) => {
    const c = cenarios.find((x) => x.nome === nomeCenario);
    setNomeAberto(c?.nome ?? "");
    if (!c) return setP(PADRAO);
    const conta = contas.find((x) => x.idConta === c.idConta);
    setP({
      valorInicial: conta ? saldoDe(conta.idConta) : c.valorInicial,
      aporteMensal: c.aporteMensal,
      taxa: c.taxa,
      unidadeTaxa: c.unidadeTaxa,
      periodo: c.periodo,
      unidadePeriodo: c.unidadePeriodo,
      idConta: conta ? conta.idConta : null,
    });
  };

  const salvarComo = (nomeNovo: string, mensagem: string) => {
    const novo: Cenario = { ...p, nome: nomeNovo.trim() };
    if (gravar(comCenario(cenarios, novo), "salvar", mensagem)) {
      setNomeAberto(novo.nome);
      return true;
    }
    return false;
  };

  const abrirNome = (modo: ModoNome) => {
    setNome(modo === "renomear" && cenario ? cenario.nome : "");
    setModoNome(modo);
  };

  const nomeDuplicado =
    modoNome != null &&
    cenarios.some(
      (c) =>
        normalizarNome(c.nome) === normalizarNome(nome) &&
        !(modoNome === "renomear" && c.nome === cenario?.nome),
    );

  const confirmarNome = () => {
    if (!nome.trim() || nomeDuplicado) return;
    let ok: boolean;
    if (modoNome === "renomear" && cenario) {
      // só o nome muda: os parâmetros salvos continuam os do cenário, não os da tela
      const renomeado = { ...cenario, nome: nome.trim() };
      ok = gravar(
        comCenario(semCenario(cenarios, cenario.nome), renomeado),
        "salvar",
        "Cenário renomeado",
      );
      if (ok) setNomeAberto(renomeado.nome);
    } else ok = salvarComo(nome, "Cenário salvo");
    if (ok) setModoNome(null);
  };

  const excluir = () => {
    if (
      cenario &&
      gravar(semCenario(cenarios, cenario.nome), "excluir", "Cenário excluído")
    ) {
      setNomeAberto("");
      setP(PADRAO);
    }
    setConfirmarExclusao(false);
  };

  const simulacao = {
    ...p,
    taxa: lerNumero(p.taxa),
    periodo: lerNumero(p.periodo),
  };
  const resultado = calcularJuros(simulacao);
  // em anos, a evolução vai mês a mês (um ponto por ano dizia pouco; pedido do usuário)
  const evolucao: Simulacao =
    p.unidadePeriodo === "anos"
      ? {
          ...simulacao,
          periodo: simulacao.periodo * 12,
          unidadePeriodo: "meses",
        }
      : simulacao;
  const unidadeLinha = evolucao.unidadePeriodo;
  const linhas = evolucaoJuros(evolucao);
  const colunas: ColunaTabela<LinhaEvolucao>[] = [
    {
      titulo: NOME_UNIDADE[unidadeLinha],
      chave: "numero",
      exibir: (l) => `${NOME_UNIDADE[unidadeLinha]} ${l.numero}`,
    },
    {
      titulo: "Valor aplicado",
      chave: "investido",
      exibir: moeda("investido"),
      alinhar: "right",
    },
    {
      titulo: "Juros no período",
      chave: "jurosNoPeriodo",
      exibir: moeda("jurosNoPeriodo"),
      alinhar: "right",
    },
    {
      titulo: "Juros acumulado",
      chave: "juros",
      exibir: moeda("juros"),
      alinhar: "right",
    },
    {
      titulo: "Valor com juros",
      chave: "montante",
      exibir: moeda("montante"),
      alinhar: "right",
    },
  ];

  const seletorUnidade = <T extends string>(
    valor: T,
    setValor: (v: T) => void,
    opcoes: { valor: T; rotulo: string }[],
    rotulo: string,
  ) => (
    <InputAdornment position="end">
      <Select
        variant="standard"
        disableUnderline
        value={valor}
        onChange={(e) => setValor(e.target.value as T)}
        inputProps={{ "aria-label": rotulo }}
      >
        {opcoes.map((o) => (
          <MenuItem key={o.valor} value={o.valor}>
            {o.rotulo}
          </MenuItem>
        ))}
      </Select>
    </InputAdornment>
  );

  return (
    <>
      <Box
        component="header"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          flexWrap: "wrap",
          position: "relative",
          px: 3,
          py: 2,
          pr: 7,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}>
          <Icon>trending_up</Icon>
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 160 }}>
          <Typography
            component="span"
            sx={{
              display: "block",
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1.2,
            }}
          >
            Juros compostos
          </Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            Simule o rendimento de um investimento
          </Typography>
        </Box>
        <Stack
          direction="row"
          sx={{
            gap: 0.5,
            alignItems: "center",
            width: { xs: "100%", sm: "auto" },
          }}
        >
          <Select
            size="small"
            displayEmpty
            value={nomeAberto}
            onChange={(e) => abrirCenario(e.target.value)}
            inputProps={{ "aria-label": "Cenário salvo" }}
            sx={{ minWidth: 220, flex: { xs: 1, sm: "none" } }}
          >
            <MenuItem value="">
              <em>Novo cenário</em>
            </MenuItem>
            {cenarios.map((c) => (
              <MenuItem key={c.nome} value={c.nome}>
                {c.nome}
              </MenuItem>
            ))}
          </Select>
          {cenario && (
            <Tooltip title="Renomear cenário">
              <IconButton
                aria-label="Renomear cenário"
                onClick={() => abrirNome("renomear")}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
        <Tooltip title="Fechar">
          <IconButton
            aria-label="Fechar"
            onClick={onClose}
            sx={{ position: "absolute", right: 12, top: 12 }}
          >
            <Icon>close</Icon>
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: 3, py: 2 }}>
        <Stack sx={{ gap: 3 }}>
          {erroContas && <Alert severity="error">{erroContas}</Alert>}

          {/* ordem da fórmula: quanto tenho, quanto aplico, a que taxa, por quanto tempo */}
          {/* dois por linha e os três totais lado a lado também no celular (pedido do usuário) */}
          <Grid container spacing={{ xs: 1, sm: 2 }}>
            <Grid size={6}>
              <CampoTexto
                label="Valor inicial"
                placeholder="R$ 00,00"
                valor={p.valorInicial ? formatarMoeda(p.valorInicial) : ""}
                // digitar desvincula a conta: o valor deixa de ser o saldo dela
                setValor={(t) =>
                  atualizar({
                    valorInicial: Number(t.replace(/\D/g, "")) / 100,
                    idConta: null,
                  })
                }
                slotProps={{
                  htmlInput: { maxLength: 25, inputMode: "numeric" },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title="Usar saldo de uma conta">
                          <IconButton
                            edge="end"
                            aria-label="Usar saldo de uma conta"
                            aria-haspopup="menu"
                            onClick={(e) => setAncoraContas(e.currentTarget)}
                          >
                            <AccountBalance />
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  },
                }}
              />
              {contaVinculada && (
                <Chip
                  size="small"
                  icon={<AccountBalance />}
                  label={`Saldo de: ${contaVinculada.titulo}`}
                  onDelete={() => atualizar({ idConta: null })}
                  sx={{ mt: 1 }}
                />
              )}
              <Menu
                anchorEl={ancoraContas}
                open={!!ancoraContas}
                onClose={() => setAncoraContas(null)}
              >
                {contas.length === 0 && (
                  <MenuItem disabled>Nenhuma conta disponível</MenuItem>
                )}
                {contas.map((c) => (
                  <MenuItem
                    key={c.idConta}
                    selected={c.idConta === p.idConta}
                    onClick={() => {
                      atualizar({
                        idConta: c.idConta,
                        valorInicial: saldoDe(c.idConta),
                      });
                      setAncoraContas(null);
                    }}
                  >
                    <ListItemText
                      primary={c.titulo}
                      secondary={formatarMoeda(c.saldoAtual)}
                    />
                  </MenuItem>
                ))}
              </Menu>
            </Grid>
            <Grid size={6}>
              <InputPrice
                rotulo="Aporte mensal"
                valor={p.aporteMensal}
                setValor={(v) => atualizar({ aporteMensal: v })}
              />
            </Grid>
            <Grid size={6}>
              <CampoTexto
                label="Taxa de juros"
                valor={p.taxa}
                setValor={(t) =>
                  atualizar({
                    taxa: t.replace(".", ",").replace(/[^\d,]/g, ""),
                  })
                }
                slotProps={{
                  htmlInput: { inputMode: "decimal" },
                  input: {
                    endAdornment: seletorUnidade<UnidadeTaxa>(
                      p.unidadeTaxa,
                      (v) => atualizar({ unidadeTaxa: v }),
                      [
                        { valor: "mes", rotulo: "% ao mês" },
                        { valor: "ano", rotulo: "% ao ano" },
                      ],
                      "Unidade da taxa",
                    ),
                  },
                }}
              />
            </Grid>
            <Grid size={6}>
              <CampoTexto
                label="Período"
                valor={p.periodo}
                setValor={(t) => atualizar({ periodo: t.replace(/\D/g, "") })}
                slotProps={{
                  htmlInput: { inputMode: "numeric" },
                  input: {
                    endAdornment: seletorUnidade<UnidadePeriodo>(
                      p.unidadePeriodo,
                      (v) => atualizar({ unidadePeriodo: v }),
                      [
                        { valor: "dias", rotulo: "dias" },
                        { valor: "meses", rotulo: "meses" },
                        { valor: "anos", rotulo: "anos" },
                      ],
                      "Unidade do período",
                    ),
                  },
                }}
              />
            </Grid>
          </Grid>

          <Grid container spacing={{ xs: 1, sm: 2 }}>
            <Grid size={4}>
              <CardResumo
                rotulo="Total investido"
                valor={resultado.investido}
              />
            </Grid>
            <Grid size={4}>
              <CardResumo rotulo="Total em juros" valor={resultado.juros} />
            </Grid>
            <Grid size={4}>
              <CardResumo
                rotulo="Total investido + juros"
                valor={resultado.montante}
                destaque
              />
            </Grid>
          </Grid>

          {Math.ceil(evolucao.periodo) > LIMITE_LINHAS && (
            <Alert severity="info">
              A evolução mostra só as primeiras {LIMITE_LINHAS} linhas. O resumo
              acima vale para o período inteiro.
            </Alert>
          )}

          <Box>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={exibicao}
              // clicar no já escolhido devolve null: mantém o atual
              onChange={(_, v: "tabela" | "grafico" | null) =>
                v && setExibicao(v)
              }
              aria-label="Exibir evolução como"
              sx={{ mb: 2 }}
            >
              <ToggleButton value="tabela" sx={{ gap: 1 }}>
                <TableRows fontSize="small" /> Tabela
              </ToggleButton>
              <ToggleButton value="grafico" sx={{ gap: 1 }}>
                <ShowChart fontSize="small" /> Gráfico
              </ToggleButton>
            </ToggleButtonGroup>

            {exibicao === "tabela" ? (
              <TabelaDados
                linhas={linhas}
                colunas={colunas}
                chaveLinha={(l) => l.numero}
                mensagemVazia="Preencha o período para ver a evolução."
                estilos={ESTILOS_TABELA_TEMA}
                idPreferencias="juros-compostos"
                soLinhas
                // todas as colunas crescem com o tempo: crescente em qualquer uma = ordem do período,
                // então coluna nova começa decrescente (senão nada muda na tela)
                ordenacaoPadrao={{ chave: "numero", direcao: "asc" }}
                direcaoInicial="desc"
              />
            ) : (
              <GraficoJuros linhas={linhas} unidade={unidadeLinha} />
            )}
          </Box>

          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            O valor mensal entra no fim de cada mês completo. Mês de 30 dias;
            taxa ao ano vira a taxa mensal equivalente.
          </Typography>
        </Stack>
      </Box>

      <Stack
        direction="row"
        sx={{
          borderTop: 1,
          borderColor: "divider",
          alignItems: "center",
          px: 3,
          py: 2,
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Box>
          {cenario && (
            <Button
              color="error"
              startIcon={<DeleteOutline />}
              onClick={() => setConfirmarExclusao(true)}
            >
              Excluir
            </Button>
          )}
        </Box>
        <Stack
          direction="row"
          useFlexGap
          sx={{
            gap: 1,
            alignItems: "center",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            ml: "auto",
          }}
        >
          {alterado && (
            <Chip
              size="small"
              color="warning"
              variant="outlined"
              label="Alterações não salvas"
              sx={{ display: { xs: "none", sm: "inline-flex" } }}
            />
          )}
          {cenario && (
            <Button variant="outlined" onClick={() => abrirNome("novo")}>
              Salvar como novo
            </Button>
          )}
          <Button
            variant="contained"
            startIcon={<Save />}
            disabled={!!cenario && !alterado}
            onClick={() =>
              cenario
                ? salvarComo(cenario.nome, "Cenário atualizado")
                : abrirNome("novo")
            }
          >
            {cenario ? "Salvar" : "Salvar cenário"}
          </Button>
        </Stack>
      </Stack>

      <Dialog
        open={modoNome != null}
        onClose={() => setModoNome(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          {modoNome === "renomear" ? "Renomear cenário" : "Salvar cenário"}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Nome do cenário"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && confirmarNome()}
            error={nomeDuplicado}
            helperText={
              nomeDuplicado ? "Já existe um cenário com esse nome." : " "
            }
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModoNome(null)}>Cancelar</Button>
          <Button
            variant="contained"
            disabled={!nome.trim() || nomeDuplicado}
            onClick={confirmarNome}
          >
            {modoNome === "renomear" ? "Renomear" : "Salvar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={confirmarExclusao}
        onClose={() => setConfirmarExclusao(false)}
        maxWidth="xs"
      >
        <DialogTitle>Excluir cenário?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            O cenário <strong>{cenario?.nome}</strong> será excluído. Essa ação
            não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmarExclusao(false)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={excluir}>
            Excluir
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={aviso != null}
        autoHideDuration={4000}
        onClose={() => setAviso(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {aviso ? (
          <Alert
            severity={aviso.tipo}
            variant="filled"
            onClose={() => setAviso(null)}
          >
            {aviso.texto}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
};

export default ConteudoJuros;
