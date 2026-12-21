import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Alert,
  Box,
  Icon,
  IconButton,
  Portal,
  useMediaQuery,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { BarChart } from "@mui/x-charts/BarChart";
import { LineChart, lineClasses } from "@mui/x-charts/LineChart";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { useYScale } from "@mui/x-charts/hooks";
import { PieChart, pieClasses } from "@mui/x-charts/PieChart";
import { ptBRLocaleText } from "@mui/x-charts/locales";

import { AuthContext } from "../../contexts/AuthContext";
import { ContaContext } from "../../contexts/ContaContext";
import { PROPS_ALCA, useOrdemArrastavel } from "../../hooks/useOrdemArrastavel";
import { useOrdemSalva } from "../../hooks/useOrdemSalva";
import { useFlagSalva, useOpcaoSalva } from "../../hooks/useFlagSalva";
import { CoresClaro, CoresEscuro } from "../../cores";
import {
  CONSULTA_CELULAR,
  estiloBotaoSecundario,
  estiloVidro,
} from "../../estilos";
import {
  TIPO_MOVIMENTACAO,
  type GetMovimentacoes,
  type Movimentacao,
} from "../../models/movimentacoes/GetMovimentacoes";
import TituloPagina from "../../componentes/titulo-pagina/TituloPagina";
import BotaoOcultarValores from "../../componentes/botao-ocultar-valores/BotaoOcultarValores";
import BotaoWall from "../../componentes/assistente-wall/BotaoWall";
import { useBuscaApi } from "../../hooks/useBuscaApi";
import { useCategorias } from "../../hooks/useCategorias";
import { useValoresOcultos } from "../../hooks/useValoresOcultos";
import {
  emCentavos,
  exibirMoeda,
  formatarMoedaCompacta,
} from "../../utils/formatacao";
import FiltrosConta from "../movimentacoes/filtros/FiltrosConta";
import {
  paraParametros,
  rotaMovimentacoes,
  type FiltrosMovimentacao,
} from "../movimentacoes/filtrosUrl";
import { useFiltrosUrl } from "../movimentacoes/useFiltrosUrl";
import TrocaConta from "../../componentes/troca-conta/TrocaConta";
import CenariosDashboard from "./cenarios-dashboard/CenariosDashboard";
import { filtrosDoCenario } from "./cenariosDashboard";
import { useSaldosNoPeriodo } from "./useSaldosNoPeriodo";
import {
  agruparPorCategoria,
  agruparPorPeriodo,
  type Agrupamento,
  escondidasPor,
  limitesDosPontos,
  saldosSemEscondidas,
  semCategoriasIgnoradas,
} from "./agrupamento";
import "../movimentacoes/Movimentacoes.css";
import { lerJson, salvar } from "../../utils/armazenamento";

// marcas do eixo curtas ("R$ 1,2 mil"): o valor exato fica no tooltip

// Cores das séries em hex, não var(--fnc-tx-*): o tooltip fica no body, fora do <main> que
// define as variáveis, e lá a var vazia virava um quadrado preto. O tema da página diz o modo.
function useCoresGrafico() {
  const claro = useTheme().palette.mode === "light";
  const cores = (claro ? CoresClaro : CoresEscuro).transacoes;
  return {
    entrada: cores.graficoEntrada,
    saida: cores.graficoSaida,
    saldo: cores.graficoSaldo,
    sobra: cores.graficoSobra,
    semCategoria: { nome: "Sem categoria", cor: cores.apoio },
  };
}

// eixos, grade e legenda discretos, no tom de apoio da tela
const ESTILO_GRAFICO = {
  "& .MuiChartsAxis-line, & .MuiChartsAxis-tick": {
    stroke: "var(--fnc-tx-borda)",
  },
  "& .MuiChartsAxis-tickLabel, & .MuiChartsAxis-label": {
    fill: "var(--fnc-tx-apoio)",
  },
  "& .MuiChartsGrid-line": {
    stroke: "var(--fnc-tx-borda)",
    strokeOpacity: 0.5,
  },
};

// O tooltip usa position: fixed e, por padrão, fica dentro do card; o backdrop-filter do card
// (e do <main>) vira a referência do "fixed" e o valor aparecia longe do mouse. No body, não.
const TOOLTIP_NO_BODY = { tooltip: { container: document.body } };

type Retangulo = { top: number; left: number; width: number; height: number };

// Enquanto `ativo`, o retângulo da área central (à direita da barra lateral), acompanhando a
// barra recolher e a janela mudar; Esc chama `aoEsc`.
const useAreaCentral = (ativo: boolean, aoEsc: () => void) => {
  const [area, setArea] = useState<Retangulo | null>(null);
  useEffect(() => {
    if (!ativo) return;
    const elemento = document.querySelector(".area-central");
    if (!elemento) return;
    const medir = () => {
      const { top, left, width, height } = elemento.getBoundingClientRect();
      setArea({ top, left, width, height });
    };
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    window.addEventListener("resize", medir);
    const teclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoEsc();
    };
    window.addEventListener("keydown", teclar);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
      window.removeEventListener("keydown", teclar);
    };
  }, [ativo, aoEsc]);
  return ativo ? area : null;
};

type PropCardGrafico = {
  id: string;
  titulo: string;
  resumo: ReactNode; // à direita do título (totais)
  // o gráfico; maximizado = na área central: sem altura fixa, ocupa o que sobra
  children: (maximizado: boolean) => ReactNode;
  filtros?: ReactNode; // barra de filtros, só no maximizado (no card, a da tela já está acima)
  icones?: ReactNode; // botões de ícone: numa linha só com o Maximizar, também no celular
};

// Card de vidro fosco (o mesmo da tabela de transações) com título e resumo no topo e o botão
// Maximizar (o mesmo ícone da tabela da tela da conta): abre o gráfico sobre a área central,
// com a barra lateral visível e clicável (pedido do usuário). Esc ou o botão restauram.
const CardGrafico: React.FC<PropCardGrafico> = ({
  id,
  titulo,
  resumo,
  children,
  filtros,
  icones,
}) => {
  const [maximizado, setMaximizado] = useState(false);
  // no celular o Maximizar vai para o canto superior direito, na linha do título (pedido do usuário)
  const celular = useMediaQuery(CONSULTA_CELULAR);
  const restaurar = useCallback(() => setMaximizado(false), []);
  const area = useAreaCentral(maximizado, restaurar);
  const botao = (max: boolean) => (
    <Tooltip title={max ? "Restaurar" : "Maximizar"}>
      <IconButton
        autoFocus={max}
        aria-label={`${max ? "Restaurar" : "Maximizar"} o gráfico ${titulo}`}
        onClick={() => setMaximizado(!max)}
        sx={{ color: "var(--fnc-tx-apoio)" }}
      >
        <Icon>{max ? "fullscreen_exit" : "fullscreen"}</Icon>
      </IconButton>
    </Tooltip>
  );
  const cabecalho = (max: boolean) => (
    <Stack
      direction="row"
      sx={{
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1,
        mb: 1,
      }}
    >
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          gap: 0.5,
          cursor: max ? "auto" : "grab",
          width: celular ? "100%" : undefined,
        }}
      >
        {/* só indica que o card arrasta (o card inteiro é arrastável) */}
        {!max && (
          <Icon
            aria-hidden
            {...PROPS_ALCA}
            sx={{ fontSize: 20, color: "var(--fnc-tx-apoio)" }}
          >
            drag_indicator
          </Icon>
        )}
        <Typography
          id={max ? `${id}-max` : id}
          component="h2"
          sx={{ fontSize: max ? 18 : 16, fontWeight: 600 }}
        >
          {titulo}
        </Typography>
        {celular && <Box sx={{ ml: "auto" }}>{botao(max)}</Box>}
      </Stack>
      {/* resumo (cards das séries, total) à esquerda dos ícones; no celular, ícones em cima e
          resumo embaixo (pedidos do usuário). row-reverse: se não couber, o resumo desce */}
      <Stack
        sx={{
          flexDirection: celular ? "column" : "row-reverse",
          flexWrap: "wrap",
          alignItems: celular ? "flex-end" : "center",
          gap: 1,
          minWidth: 0,
        }}
      >
        {/* os ícones nunca se separam (pedido do usuário); no celular, mais juntos para caber */}
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            flexWrap: "nowrap",
            gap: { xs: 0.5, sm: 1 },
            "& .MuiToggleButton-root": { p: { xs: "4px", sm: "7px" } },
            "& .MuiIconButton-root": { p: { xs: "4px", sm: "8px" } },
          }}
        >
          {icones}
          {!celular && botao(max)}
        </Stack>
        {resumo}
      </Stack>
    </Stack>
  );

  return (
    <Box
      component="section"
      aria-labelledby={id}
      sx={{
        p: { xs: 2, md: 3 },
        ...estiloVidro,
        border: "1px solid var(--fnc-tx-borda)",
        borderRadius: "16px",
        color: "var(--fnc-tx-texto)",
      }}
    >
      {cabecalho(false)}
      {/* no card, o gráfico de sempre; maximizado, ele vai para a área central */}
      {!area && children(false)}
      {area && (
        // no body, que tem as variáveis --fnc-tx-* da página: dentro do card, o
        // backdrop-filter dele prenderia o position: fixed
        <Portal>
          <Box
            role="dialog"
            aria-labelledby={`${id}-max`}
            sx={{
              position: "fixed",
              ...area,
              zIndex: "appBar", // acima da página, abaixo de menus e tooltips
              display: "flex",
              flexDirection: "column",
              overflowY: "auto",
              p: { xs: 2, md: 3 },
              ...estiloVidro, // o mesmo do card não maximizado (pedido do usuário)
              color: "var(--fnc-tx-texto)",
            }}
          >
            {filtros && <Box sx={{ mb: 1.5 }}>{filtros}</Box>}
            {cabecalho(true)}
            {/* em tela baixa os filtros e as categorias tomavam quase tudo: o gráfico mantém
                uma altura mínima e o painel rola (pedido do usuário) */}
            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                "@media (max-height: 800px)": { flex: "1 0 400px" },
                // no celular os filtros tomam boa parte da tela: o gráfico fica com 70% da altura
                [`@media ${CONSULTA_CELULAR}`]: { flex: "1 0 70vh" },
              }}
            >
              {children(true)}
            </Box>
          </Box>
        </Portal>
      )}
    </Box>
  );
};

type IdGrafico = "saidas" | "entradas" | "entradas-saidas";

const textoResumo = { fontSize: 13, color: "var(--fnc-tx-apoio)" };

type OpcaoFormato<T extends string> = {
  valor: T;
  rotulo: string;
  icone: string;
};

// Botões de ícone que trocam o tipo de gráfico de um card (linhas/barras, pizza/linhas).
function SeletorFormato<T extends string>({
  opcoes,
  valor,
  setValor,
  rotulo = "Formato do gráfico",
}: {
  opcoes: OpcaoFormato<T>[];
  valor: T;
  setValor: (valor: T) => void;
  rotulo?: string;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={valor}
      // clicar no já escolhido devolve null: mantém o atual
      onChange={(_, novo: T | null) => novo && setValor(novo)}
      aria-label={rotulo}
      sx={{
        "& .MuiToggleButton-root": {
          color: "var(--fnc-tx-apoio)",
          borderColor: "var(--fnc-tx-borda)",
        },
        "& .Mui-selected": { color: "var(--fnc-tx-texto)" },
      }}
    >
      {opcoes.map((opcao) => (
        <Tooltip key={opcao.valor} title={opcao.rotulo}>
          <ToggleButton value={opcao.valor} aria-label={opcao.rotulo}>
            <Icon fontSize="small">{opcao.icone}</Icon>
          </ToggleButton>
        </Tooltip>
      ))}
    </ToggleButtonGroup>
  );
}

// Zero destacado: sobra e saldo ficam negativos, e ele mostra onde vira prejuízo.
// Sem valores no eixo Y (carregando, período vazio, séries só com vazios) a escala devolve NaN
// e a linha do MUI ia para o DOM com y = NaN, enchendo o console de erros: aí não desenha.
const LinhaZero: React.FC = () => {
  const escalaY = useYScale();
  if (!Number.isFinite(escalaY(0) as number)) return null;
  return (
    <ChartsReferenceLine
      y={0}
      lineStyle={{ stroke: "var(--fnc-tx-apoio)", strokeWidth: 1.5 }}
    />
  );
};

// Liga/desliga uma série do "Entradas e saídas" (saldo, sobra); ligado fica na cor da série.
const BotaoSerie: React.FC<{
  rotulo: string;
  dica: string;
  icone: string;
  cor: string;
  ligado: boolean;
  setLigado: (ligado: boolean) => void;
}> = ({ rotulo, dica, icone, cor, ligado, setLigado }) => (
  <Tooltip title={dica}>
    <ToggleButton
      value={rotulo}
      size="small"
      selected={ligado}
      onChange={() => setLigado(!ligado)}
      aria-label={rotulo}
      sx={{
        color: "var(--fnc-tx-apoio)",
        borderColor: "var(--fnc-tx-borda)",
        "&.Mui-selected": { color: cor },
      }}
    >
      <Icon fontSize="small">{icone}</Icon>
    </ToggleButton>
  </Tooltip>
);

// Card de uma série do "Entradas e saídas": resumo do período e liga/desliga a série no gráfico
// (substituiu o texto de resumo, as caixas de seleção e a legenda, que repetiam a mesma coisa).
// Desligado fica a 40%. O último ligado ignora o clique: o gráfico ficaria vazio.
const CardSerie: React.FC<{
  rotulo: string;
  valor: string;
  dica?: string;
  cor: string;
  ligado: boolean;
  setLigado: (ligado: boolean) => void;
  ultimo: boolean;
}> = ({ rotulo, valor, dica, cor, ligado, setLigado, ultimo }) => (
  <Tooltip
    title={ultimo && ligado ? "Deixe outra série ligada antes" : (dica ?? "")}
  >
    <ToggleButton
      value={rotulo}
      selected={ligado}
      onChange={() => !(ultimo && ligado) && setLigado(!ligado)}
      aria-label={`${rotulo}: ${ligado ? "no gráfico" : "fora do gráfico"}`}
      sx={{
        minWidth: 110,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 0,
        px: 1.25,
        py: 0.5,
        textTransform: "none",
        textAlign: "left",
        borderRadius: "10px",
        border: "1px solid var(--fnc-tx-borda)",
        color: "var(--fnc-tx-texto)",
        opacity: ligado ? 1 : 0.4,
        transition: "opacity 150ms",
        "&.Mui-selected, &.Mui-selected:hover": {
          bgcolor:
            "color-mix(in srgb, var(--fnc-tx-superficie) 70%, transparent)",
          color: "var(--fnc-tx-texto)",
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
        <Box
          aria-hidden
          sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: cor }}
        />
        <Typography
          variant="caption"
          sx={{ color: "var(--fnc-tx-apoio)", fontSize: 11, lineHeight: 1.4 }}
        >
          {rotulo}
        </Typography>
      </Stack>
      <Typography
        sx={{
          fontSize: 13,
          fontWeight: 700,
          lineHeight: 1.3,
          fontVariantNumeric: "tabular-nums",
          overflowWrap: "anywhere",
        }}
      >
        {valor}
      </Typography>
    </ToggleButton>
  </Tooltip>
);

// Curva das linhas do "Entradas e saídas", escolhida no card (pedido do usuário). A suavizada é a
// monotoneX, que não passa dos pontos reais (curvas como natural/catmullRom inventam picos antes
// do lançamento). Degrau: o valor fica até o próximo lançamento, como saldo e sobra de verdade.
type TipoCurva = "linear" | "stepAfter" | "monotoneX";
const CURVAS: OpcaoFormato<TipoCurva>[] = [
  { valor: "linear", rotulo: "Linear", icone: "show_chart" },
  { valor: "stepAfter", rotulo: "Degrau", icone: "stacked_line_chart" },
  { valor: "monotoneX", rotulo: "Suavizada", icone: "waves" },
];

// Agrupar os gráficos no tempo, independente do tamanho do período (pedido do usuário)
const AGRUPAMENTOS: OpcaoFormato<Agrupamento>[] = [
  {
    valor: "auto",
    rotulo: "Automático (por dia até 2 meses)",
    icone: "auto_mode",
  },
  { valor: "dia", rotulo: "Por dia", icone: "calendar_view_day" },
  { valor: "mes", rotulo: "Por mês", icone: "calendar_month" },
];

const FORMATOS_ENTRADAS_SAIDAS: OpcaoFormato<"linha" | "barra">[] = [
  { valor: "linha", rotulo: "Linhas", icone: "show_chart" },
  { valor: "barra", rotulo: "Barras", icone: "bar_chart" },
];

type PropPizzaCategorias = {
  id: string;
  titulo: string;
  movimentacoes: Movimentacao[];
  tipo: number; // TIPO_MOVIMENTACAO
  carregando: boolean;
  moeda: (valor: number) => string;
  filtros: ReactNode; // barra de filtros, no gráfico maximizado
  // valor de cada categoria ao lado do nome, na legenda (pedido do usuário); vale para as duas roscas
  verValores: boolean;
  setVerValores: (ver: boolean) => void;
};

// Rosca com o total do tipo por categoria, cada fatia na cor da categoria (a mesma dos chips).
// O percentual só nas fatias grandes o bastante; o valor exato no tooltip.
const PizzaCategorias: React.FC<PropPizzaCategorias> = ({
  id,
  titulo,
  movimentacoes,
  tipo,
  carregando,
  moeda,
  filtros,
  verValores,
  setVerValores,
}) => {
  const { semCategoria } = useCoresGrafico();
  const celular = useMediaQuery(CONSULTA_CELULAR);
  const fatias = useMemo(
    () => agruparPorCategoria(movimentacoes, tipo, semCategoria),
    [movimentacoes, tipo, semCategoria],
  );
  // total real do tipo, não a soma das fatias (que repete quem tem várias categorias);
  // a % da fatia é a parte do total que tem aquela categoria
  const total = movimentacoes
    .filter((m) => m.tipo === tipo)
    .reduce((soma, m) => soma + m.valor, 0);
  const percentual = (valor: number) => `${Math.round((valor / total) * 100)}%`;
  // a legenda (e o tooltip) mostram a porcentagem ao lado do nome: "Mercado 42%";
  // fatia que arredonda para 0% some (o total do topo continua com ela)
  const comPercentual = fatias
    .filter((f) => percentual(f.value) !== "0%")
    .map((f) => ({
      ...f,
      label: `${f.label} ${percentual(f.value)}${verValores ? ` · ${moeda(f.value)}` : ""}`,
    }));

  return (
    <CardGrafico
      id={id}
      titulo={titulo}
      filtros={filtros}
      resumo={
        <Stack
          direction="row"
          // em tela estreita os ícones descem em vez de vazar do card
          sx={{ alignItems: "center", flexWrap: "wrap", gap: 1.5, minWidth: 0 }}
        >
          <Typography sx={textoResumo}>Total {moeda(total)}</Typography>
          {/* na linha do Total, que ele mostra/oculta por categoria (pedido do usuário) */}
          <BotaoSerie
            rotulo="Valores das categorias"
            dica={
              verValores
                ? "Ocultar o valor das categorias"
                : "Mostrar o valor ao lado de cada categoria"
            }
            icone="paid"
            cor="var(--fnc-tx-texto)" // branco no escuro, escuro no claro (pedido do usuário)
            ligado={verValores}
            setLigado={setVerValores}
          />
        </Stack>
      }
    >
      {(maximizado) => (
        <PieChart
          height={maximizado ? undefined : 240}
          loading={carregando}
          localeText={ptBRLocaleText}
          series={[
            {
              data: comPercentual,
              innerRadius: "55%",
              paddingAngle: 1,
              cornerRadius: 4,
              valueFormatter: (item) => moeda(item.value),
              arcLabel: (item) => percentual(item.value),
              arcLabelMinAngle: 25,
              highlightScope: { fade: "global", highlight: "item" },
            },
          ]}
          slotProps={{
            ...TOOLTIP_NO_BODY,
            // maximizado, a legenda rola em vez de crescer: com muitas categorias ela tomava
            // mais da metade da altura (relato do usuário). No celular fica embaixo, com altura
            // limitada (à direita deixaria a rosca estreita); no resto, à direita numa coluna
            legend:
              maximizado && celular
                ? {
                    direction: "horizontal",
                    position: { vertical: "bottom", horizontal: "center" },
                    sx: { maxHeight: "18vh", overflowY: "auto" },
                  }
                : maximizado
                  ? {
                      direction: "vertical",
                      position: { vertical: "middle", horizontal: "end" },
                      sx: {
                        flexWrap: "nowrap",
                        maxHeight: "100%",
                        overflowY: "auto",
                      },
                    }
                  : {
                      direction: "horizontal",
                      position: { vertical: "bottom", horizontal: "center" },
                    },
          }}
          sx={{
            ...ESTILO_GRAFICO,
            [`& .${pieClasses.arcLabel}`]: { fill: "white", fontWeight: 600 },
          }}
        />
      )}
    </CardGrafico>
  );
};

// Dashboard da conta: gráficos do período (o mesmo ?inicio=&fim= da tela de transações).
const Dashboard: React.FC = () => {
  const { conta, versaoContas } = useContext(ContaContext);
  // a rota (ContaDaRota) só mostra esta tela com a conta carregada
  const contaAtual = conta!;
  const { ocultos, alternarOcultos } = useValoresOcultos();
  const [formato, setFormato] = useState<"linha" | "barra">("linha");
  // séries do "Entradas e saídas" (sobra e saldo ficam salvos, em useFlagSalva, mais abaixo)
  const [verEntradas, setVerEntradas] = useState(true);
  const [verSaidas, setVerSaidas] = useState(true);
  const { user } = useContext(AuthContext);

  const { filtros, alterarFiltros: alterarFiltrosUrl } = useFiltrosUrl();
  // filtro de categorias lembrado por conta (pedido do usuário): salvo a cada mudança e,
  // ao abrir sem categorias na URL, aplicado uma vez
  const chaveCategorias = `dashboardCategorias:${contaAtual.idConta}`;
  const alterarFiltros = (mudanca: Partial<FiltrosMovimentacao>) => {
    if (mudanca.categorias)
      salvar(chaveCategorias, JSON.stringify(mudanca.categorias));
    alterarFiltrosUrl(mudanca);
  };
  const restaurouCategorias = useRef("");
  useEffect(() => {
    if (restaurouCategorias.current === chaveCategorias) return;
    restaurouCategorias.current = chaveCategorias;
    if (filtros.categorias.length) return; // a URL manda (link com filtros)
    const salvas = lerJson(chaveCategorias);
    if (
      Array.isArray(salvas) &&
      salvas.length &&
      salvas.every(Number.isInteger)
    )
      alterarFiltrosUrl({ categorias: salvas });
  }, [chaveCategorias, filtros.categorias.length, alterarFiltrosUrl]);
  const { inicio, fim, tipo } = filtros;
  const { categorias, buscarCategorias } = useCategorias(contaAtual.idConta);
  // categorias ignoradas nos gráficos, lembradas por conta (lista de ids no localStorage)
  const { ids: ignoradas, salvarOrdem: salvarIgnoradas } =
    useOrdemSalva<number>(`dashboardIgnoradas:${contaAtual.idConta}`);
  // atalhos na barra: toda categoria já ignorada fica lá até o X, mesmo desmarcada (pedido do usuário)
  const { ids: atalhosIgnoradas, salvarOrdem: salvarAtalhos } =
    useOrdemSalva<number>(`dashboardAtalhosIgnoradas:${contaAtual.idConta}`);
  // ignoradas que escondem a movimentação toda, mesmo com outras categorias (opção por categoria,
  // pedido do usuário); só valem enquanto a categoria está ignorada
  const { ids: inteirasSalvas, salvarOrdem: salvarInteiras } =
    useOrdemSalva<number>(`dashboardIgnoradasInteiras:${contaAtual.idConta}`);
  const ignorar = (ids: number[]) => {
    salvarIgnoradas(ids);
    // deixar de ignorar tira também o "inteira": ao ignorar de novo, começa só ignorada
    salvarInteiras(inteirasSalvas.filter((id) => ids.includes(id)));
    // inclui as ignoradas de agora: as salvas antes dos atalhos não estavam na lista e sumiam ao desmarcar
    salvarAtalhos([...new Set([...atalhosIgnoradas, ...ignoradas, ...ids])]);
  };
  const inteiras = useMemo(
    () => inteirasSalvas.filter((id) => ignoradas.includes(id)),
    [inteirasSalvas, ignoradas],
  );
  // com o filtro de tipo, só a pizza e a linha daquele tipo aparecem
  const mostraEntradas = tipo !== "saida";
  const mostraSaidas = tipo !== "entrada";

  const { dados, erro, carregando, buscar } = useBuscaApi<GetMovimentacoes>(
    rotaMovimentacoes(contaAtual.idConta, filtros),
    "Não foi possível carregar as movimentações.",
  );
  // o que a API devolve (mesma rota da tabela da tela da conta), sem as categorias ignoradas
  const movimentacoes = useMemo(
    () =>
      semCategoriasIgnoradas(
        dados?.conteudo.movimentacaos ?? [],
        ignoradas,
        inteiras,
      ),
    [dados, ignoradas, inteiras],
  );
  // as que "Ignorar categorias" tirou inteiras (regra do dashboard: ficaram sem nenhuma categoria)
  const escondidas = useMemo(
    () =>
      escondidasPor(dados?.conteudo.movimentacaos ?? [], ignoradas, inteiras),
    [dados, ignoradas, inteiras],
  );
  // saldo da conta ao fim de cada ponto: com períodos por mês faz uma requisição por mês,
  // por isso só com a opção ligada no card (pedido do usuário)
  const [mostrarSaldo, setMostrarSaldo] = useFlagSalva("dashboardSaldo");
  const [agrupamento, setAgrupamento] = useOpcaoSalva<Agrupamento>(
    "dashboardAgrupamento",
    AGRUPAMENTOS.map((a) => a.valor),
    "auto",
  );
  const [curva, setCurva] = useOpcaoSalva<TipoCurva>(
    "dashboardCurva",
    CURVAS.map((c) => c.valor),
    "linear",
  );
  // sobra (entradas − saídas de cada ponto): também começa desligada (pedido do usuário)
  const [mostrarSobra, setMostrarSobra] = useFlagSalva("dashboardSobra");
  const [valoresCategorias, setValoresCategorias] = useFlagSalva(
    "dashboardValoresCategorias",
    true,
  );
  // contasAlteradas (ex.: categorias editadas pela barra lateral): rebusca categorias e
  // movimentações; a versão vista evita repetir a busca quando só os filtros mudam
  const versaoVista = useRef(versaoContas);
  useEffect(() => {
    if (versaoContas === versaoVista.current) return;
    versaoVista.current = versaoContas;
    buscarCategorias();
    buscar();
  }, [versaoContas, buscarCategorias, buscar]);

  // botão Recarregar: busca de novo movimentações, categorias e o saldo de cada mês
  const [recargas, setRecargas] = useState(0);
  const recarregar = () => {
    buscar();
    buscarCategorias();
    setRecargas((n) => n + 1);
  };
  // no card "Entradas e saídas": o filtro de tipo manda; com Tipo = Todas, vale o seletor do card
  const ambosTipos = mostraEntradas && mostraSaidas;
  const linhaSaldo = mostrarSaldo;
  const saldo = useSaldosNoPeriodo(
    contaAtual.idConta,
    filtros,
    linhaSaldo,
    ignoradas,
    inteiras,
    agrupamento,
    recargas,
  );

  const pontos = useMemo(() => {
    const agrupados = agruparPorPeriodo(
      movimentacoes,
      inicio,
      fim,
      agrupamento,
    );
    // início e fim de cada dia ou mês: o duplo clique abre a tela da conta nesse período
    const { porMes, pontos: limites } = limitesDosPontos(
      inicio,
      fim,
      agrupamento,
    );
    const resultado = [];
    let acumulada = 0;
    for (let i = 0; i < agrupados.length; i++) {
      const ponto = agrupados[i];
      // por dia, acumula desde o início do período; por mês, só o do mês (pedidos do usuário)
      const doPonto = ponto.entradas - ponto.saidas;
      acumulada = emCentavos(porMes ? doPonto : acumulada + doPonto);
      resultado.push({
        ...ponto,
        sobra: acumulada,
        saldo: saldo.saldos?.[i] ?? null,
        inicioPonto: limites[i]?.inicio ?? inicio,
        fimPonto: limites[i]?.fim ?? fim,
      });
    }
    return resultado;
  }, [movimentacoes, inicio, fim, agrupamento, saldo.saldos]);
  const total = (chave: "entradas" | "saidas") =>
    pontos.reduce((soma, p) => soma + p[chave], 0);
  const sobra = total("entradas") - total("saidas");
  // o filtro de tipo esconde a série do outro tipo e a sobra (que precisa dos dois)
  const linhaEntradas = mostraEntradas && verEntradas;
  const linhaSaidas = mostraSaidas && verSaidas;
  const linhaSobra = ambosTipos && mostrarSobra;
  const marcadas = [linhaEntradas, linhaSaidas, linhaSobra, linhaSaldo].filter(
    Boolean,
  ).length;
  // só os dias (ou meses) com movimentação nas séries visíveis; os totais continuam com todos
  const [soComMovimento, setSoComMovimento] = useFlagSalva(
    "dashboardSoComMovimento",
  );
  // com só sobra ou só saldo, vale qualquer movimentação do ponto
  const algumaLinha = linhaEntradas || linhaSaidas;
  const pontosGrafico = soComMovimento
    ? pontos.filter((p) =>
        algumaLinha
          ? (linhaEntradas && p.entradas) || (linhaSaidas && p.saidas)
          : p.entradas || p.saidas,
      )
    : pontos;

  const moeda = (valor: number | null) => exibirMoeda(valor ?? 0, ocultos);
  const marcaEixo = (valor: number) =>
    ocultos ? "••••" : formatarMoedaCompacta(valor);

  const cores = useCoresGrafico();
  // saldo ao fim do período: com a linha ligada, o último ponto dela (mesma conta do gráfico);
  // senão, sem consulta extra, o da requisição normal menos as escondidas do período
  const saldoFinal =
    saldo.saldos?.at(-1) ??
    (dados
      ? saldosSemEscondidas(
          [fim],
          [dados.conteudo.resumo.saldoRealProjetado],
          escondidas,
        )[0]
      : null);
  const cardsSeries = [
    mostraEntradas && {
      rotulo: "Entradas",
      valor: moeda(total("entradas")),
      cor: cores.entrada,
      ligado: linhaEntradas,
      setLigado: setVerEntradas,
    },
    mostraSaidas && {
      rotulo: "Saídas",
      valor: moeda(total("saidas")),
      cor: cores.saida,
      ligado: linhaSaidas,
      setLigado: setVerSaidas,
    },
    ambosTipos && {
      rotulo: "Sobra",
      valor: moeda(sobra),
      dica: "No gráfico: por dia, entradas menos saídas desde o início do período; por mês, só as do mês",
      cor: cores.sobra,
      ligado: linhaSobra,
      setLigado: setMostrarSobra,
    },
    {
      rotulo: "Saldo da conta",
      valor: moeda(saldoFinal),
      dica: "No último dia do período. No gráfico, faz mais consultas em períodos longos",
      cor: cores.saldo,
      ligado: linhaSaldo,
      setLigado: setMostrarSaldo,
    },
  ].filter((card) => card !== false);
  const linhaZero = <LinhaZero />;
  // o mesmo gráfico em linhas ou barras: só o eixo X e os marcadores mudam (sobra e saldo também)
  const series = [
    linhaEntradas && {
      dataKey: "entradas",
      label: "Entradas",
      color: cores.entrada,
      valueFormatter: moeda,
    },
    linhaSaidas && {
      dataKey: "saidas",
      label: "Saídas",
      color: cores.saida,
      valueFormatter: moeda,
    },
    linhaSobra && {
      dataKey: "sobra",
      label: "Sobra",
      color: cores.sobra,
      valueFormatter: moeda,
    },
    // saldo no mesmo eixo das entradas e saídas: com um eixo próprio à direita, o ponto do saldo
    // ficava na altura de outro valor do eixo da esquerda e enganava (relato do usuário)
    linhaSaldo && {
      dataKey: "saldo",
      label: "Saldo da conta",
      color: cores.saldo,
      valueFormatter: (valor: number | null) =>
        valor === null ? null : moeda(valor),
    },
  ].filter((serie) => serie !== false);
  const eixoValores = {
    position: "left" as const,
    valueFormatter: marcaEixo,
    width: 72,
    // mais marcas no eixo (o padrão deixava só 3 ou 4 valores; pedido do usuário). É uma meta:
    // o MUI arredonda para valores "redondos", então podem vir um pouco mais ou menos
    tickNumber: 8,
  };
  // Duplo clique num dia (ou mês) abre numa nova aba a tela da conta naquele período, com os
  // outros filtros da URL (pedido do usuário). O gráfico só avisa o clique: dois no mesmo ponto
  // em até 400 ms contam como duplo.
  const ultimoClique = useRef({ indice: -1, quando: 0 });
  const aoClicarNoEixo = (_: unknown, dados: { dataIndex: number } | null) => {
    if (!dados) return;
    const agora = Date.now();
    const duplo =
      ultimoClique.current.indice === dados.dataIndex &&
      agora - ultimoClique.current.quando < 400;
    ultimoClique.current = {
      indice: dados.dataIndex,
      quando: duplo ? 0 : agora,
    };
    const ponto = pontosGrafico[dados.dataIndex];
    if (!duplo || !ponto) return;
    const parametros = paraParametros({
      ...filtros,
      inicio: ponto.inicioPonto,
      fim: ponto.fimPonto,
    });
    window.open(
      `/${contaAtual.idConta}/contabancaria?${parametros}`,
      "_blank",
      "noopener",
    );
  };

  const propsGrafico = {
    onAxisClick: aoClicarNoEixo,
    loading: carregando || saldo.carregando,
    localeText: ptBRLocaleText,
    dataset: pontosGrafico,
    yAxis: [eixoValores],
    grid: { horizontal: true },
    slotProps: TOOLTIP_NO_BODY,
    sx: ESTILO_GRAFICO,
  };

  // filtros e cenários: no topo da tela e no gráfico maximizado (pedido do usuário)
  const botaoRecarregar = (
    <Tooltip title="Recarregar">
      <span>
        <IconButton
          aria-label="Recarregar"
          disabled={carregando || saldo.carregando}
          onClick={recarregar}
          sx={{ ...estiloBotaoSecundario, width: 44 }}
        >
          <Icon>refresh</Icon>
        </IconButton>
      </span>
    </Tooltip>
  );
  // no gráfico maximizado o cabeçalho da tela fica escondido: o Recarregar vai na barra,
  // entre os filtros e os cenários (pedido do usuário)
  const barra = (comRecarregar: boolean) => (
    <Stack
      direction="row"
      sx={{ flexWrap: "wrap", alignItems: "flex-end", gap: 1.5 }}
    >
      <FiltrosConta
        categorias={categorias}
        filtros={filtros}
        alterarFiltros={alterarFiltros}
        ignoradas={ignoradas}
        setIgnoradas={ignorar}
        atalhosIgnoradas={atalhosIgnoradas}
        setAtalhosIgnoradas={salvarAtalhos}
        inteiras={inteiras}
        setInteiras={salvarInteiras}
      />
      {comRecarregar && botaoRecarregar}
      <CenariosDashboard
        key={contaAtual.idConta}
        idConta={contaAtual.idConta}
        filtros={filtros}
        ignoradas={ignoradas}
        inteiras={inteiras}
        aplicar={(cenario) => {
          alterarFiltros(filtrosDoCenario(cenario)); // uma escrita só na URL
          ignorar(cenario.ignoradas);
          salvarInteiras(cenario.inteiras ?? []); // depois do ignorar, que também grava as inteiras
          // atalhos só do cenário: os do cenário anterior saíam da barra só pelo X (relato do usuário)
          salvarAtalhos(cenario.ignoradas);
        }}
      />
    </Stack>
  );
  const barraFiltros = barra(false);
  const filtrosMaximizado = barra(true);
  // controles e gráfico de Entradas e saídas
  // na linha do título, cada um da largura do conteúdo (pedidos do usuário); os que não cabem descem
  const seriesEntradasSaidas = (
    <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1 }}>
      {cardsSeries.map((card) => (
        <CardSerie key={card.rotulo} {...card} ultimo={marcadas === 1} />
      ))}
    </Stack>
  );
  const iconesEntradasSaidas = (
    <>
      {/* só no modo linha; ao voltar das barras, a última escolha continua */}
      {formato === "linha" && (
        <SeletorFormato
          opcoes={CURVAS}
          valor={curva}
          setValor={setCurva}
          rotulo="Tipo de curva"
        />
      )}
      <SeletorFormato
        opcoes={FORMATOS_ENTRADAS_SAIDAS}
        valor={formato}
        setValor={setFormato}
      />
      {/* junto do "Só dias com movimentação" (pedido do usuário) */}
      <SeletorFormato
        opcoes={AGRUPAMENTOS}
        valor={agrupamento}
        setValor={setAgrupamento}
        rotulo="Agrupar os gráficos"
      />
      <BotaoSerie
        rotulo="Só dias com movimentação"
        dica="Mostrar só os dias (ou meses) que tiveram movimentação"
        icone="event_available"
        cor="var(--fnc-tx-texto)" // branco no escuro, escuro no claro (pedido do usuário)
        ligado={soComMovimento}
        setLigado={setSoComMovimento}
      />
    </>
  );
  // sem altura: ocupa a altura do contêiner (tela cheia)
  const graficoEntradasSaidas = (altura?: number) => (
    <>
      {saldo.erro && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {saldo.erro}
        </Alert>
      )}
      {/* entradas e saídas num eixo só, à esquerda: mesma escala, comparáveis pela altura */}
      {formato === "linha" ? (
        <LineChart
          {...propsGrafico}
          height={altura}
          // linhas mais grossas: no padrão (2px) ficavam difíceis de ver (pedido do usuário)
          sx={{
            ...ESTILO_GRAFICO,
            [`& .${lineClasses.line}`]: { strokeWidth: 3 },
          }}
          xAxis={[{ scaleType: "point", dataKey: "rotulo" }]}
          series={series.map((serie) => ({
            ...serie,
            curve: curva,
            showMark: false, // o tooltip mostra o valor de cada dia
            connectNulls: true, // saldo de mês sem resposta: liga os vizinhos
          }))}
          hideLegend
        >
          {linhaZero}
        </LineChart>
      ) : (
        <BarChart
          {...propsGrafico}
          height={altura}
          xAxis={[{ scaleType: "band", dataKey: "rotulo" }]}
          series={series}
          borderRadius={4}
          hideLegend
        >
          {linhaZero}
        </BarChart>
      )}
    </>
  );

  // Gráficos na ordem que o usuário escolheu arrastando (salva por usuário). Com o filtro de
  // tipo, os escondidos mantêm o lugar: a troca de posição é feita na lista completa.
  // Pizzas lado a lado (meia largura); sozinha pelo filtro de tipo, largura toda.
  const duasPizzas = mostraSaidas && mostraEntradas;
  const graficos: {
    id: IdGrafico;
    visivel: boolean;
    largo: boolean;
    elemento: ReactNode;
  }[] = [
    // primeiro por padrão (sem ordem salva; pedido do usuário)
    {
      id: "entradas-saidas",
      visivel: true,
      largo: true,
      elemento: (
        <CardGrafico
          id="titulo-entradas-saidas"
          titulo="Entradas e saídas"
          filtros={filtrosMaximizado}
          resumo={seriesEntradasSaidas}
          icones={iconesEntradasSaidas}
        >
          {(maximizado) => graficoEntradasSaidas(maximizado ? undefined : 260)}
        </CardGrafico>
      ),
    },
    {
      id: "saidas",
      visivel: mostraSaidas,
      largo: !duasPizzas,
      elemento: (
        <PizzaCategorias
          id="titulo-pizza-saidas"
          titulo="Saídas por categoria"
          movimentacoes={movimentacoes}
          tipo={TIPO_MOVIMENTACAO.Despesa}
          carregando={carregando}
          moeda={moeda}
          filtros={filtrosMaximizado}
          verValores={valoresCategorias}
          setVerValores={setValoresCategorias}
        />
      ),
    },
    {
      id: "entradas",
      visivel: mostraEntradas,
      largo: !duasPizzas,
      elemento: (
        <PizzaCategorias
          id="titulo-pizza-entradas"
          titulo="Entradas por categoria"
          movimentacoes={movimentacoes}
          tipo={TIPO_MOVIMENTACAO.Receita}
          carregando={carregando}
          moeda={moeda}
          filtros={filtrosMaximizado}
          verValores={valoresCategorias}
          setVerValores={setValoresCategorias}
        />
      ),
    },
  ];
  const { ordenados, arrastando, propsArrastar } = useOrdemArrastavel(
    `ordemDashboard:${user?.id ?? "anonimo"}`,
    graficos,
    (g) => g.id,
  );
  const graficosVisiveis = ordenados.filter((g) => g.visivel);

  return (
    <Stack className="transacoes-container" spacing={3}>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center", gap: 2 }}
      >
        <TituloPagina
          titulo={
            <>
              Dashboard · <TrocaConta conta={contaAtual} tela="dashboard" />
            </>
          }
          subtitulo="Resumo do período"
        />
        <Stack direction="row" sx={{ gap: 1 }}>
          {botaoRecarregar}
          <BotaoOcultarValores ocultos={ocultos} onAlternar={alternarOcultos} />
          <BotaoWall conta={contaAtual} />
        </Stack>
      </Stack>

      {barraFiltros}

      {erro && <Alert severity="error">{erro}</Alert>}

      {/* duas colunas: os largos ocupam as duas; no celular, uma. Arraste um card para mudar a
          ordem. "dense" junta as duas pizzas lado a lado mesmo com um card largo entre elas */}
      <Box
        sx={{
          display: "grid",
          // minmax(0, …): o gráfico encolhe com a tela, sem estourar
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
          },
          gridAutoFlow: "dense",
          gap: 3,
        }}
        className="surgir-filhos"
      >
        {graficosVisiveis.map(({ id, largo, elemento }) => (
          <Box
            key={id}
            {...propsArrastar(id)}
            sx={{
              gridColumn: largo ? "1 / -1" : "auto",
              opacity: arrastando === id ? 0.4 : 1,
              transition: "opacity 0.15s ease",
            }}
          >
            {elemento}
          </Box>
        ))}
      </Box>
    </Stack>
  );
};

export default Dashboard;
