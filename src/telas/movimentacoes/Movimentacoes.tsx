import { useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  FormControlLabel,
  Icon,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router-dom";

import Conecta from "../../services/api/apiConnect";
import {
  buscarContas,
  buscarContaUsuario,
} from "../../services/contas/contaUsuarioService";
import {
  comSinal,
  type GetMovimentacoes,
} from "../../models/movimentacoes/GetMovimentacoes";
import { ContaContext } from "../../contexts/ContaContext";
import { AuthContext } from "../../contexts/AuthContext";
import { useCategorias } from "../../hooks/useCategorias";
import { useValoresOcultos } from "../../hooks/useValoresOcultos";
import { useExperimentais } from "../../hooks/useExperimentais";
import BotaoOcultarValores from "../../componentes/botao-ocultar-valores/BotaoOcultarValores";
import Modal from "../../componentes/modal/Modal";
import TituloPagina from "../../componentes/titulo-pagina/TituloPagina";
import TrocaConta from "../../componentes/troca-conta/TrocaConta";
import Categorias from "../categorias/Categorias";
import CadMov from "./cad-mov/CadMov";
import CadTransferencia from "./cad-transferencia/CadTransferencia";
import ImportarCsv from "./importar-csv/ImportarCsv";
import CadConvite from "../../componentes/painel-convites/CadConvite";
import TabelaMovimentacao from "./tabela/TabelaMovimentacao";
import FaixaResumo, {
  DIVISORIAS,
  SegmentoResumo,
} from "../../componentes/faixa-resumo/FaixaResumo";
import FiltrosConta from "./filtros/FiltrosConta";
import { useFiltrosUrl } from "./useFiltrosUrl";
import { rotaMovimentacoes } from "./filtrosUrl";
import { realProjetadoSem, resumoSem } from "./resumo";
import {
  exportarCsv,
  exportarPdf,
} from "../../services/movimentacoes/exportacao/exportacaoService";
import logoAzul from "../../assets/pldprojects-logo-azul.svg";
import MsgBox from "../../props/msg-box/MsgBox";
import {
  formatarDataHora,
  exibirMoeda,
  formatarMoeda,
  normalizarNome,
  valorComSinal,
} from "../../utils/formatacao";
import { nomePermissao, PERMISSAO } from "../../utils/permissao";
import {
  CONSULTA_CELULAR,
  estiloBotaoSecundario,
  estiloVidro,
} from "../../estilos";
import ArrowOutward from "@mui/icons-material/ArrowOutward";
import SouthEast from "@mui/icons-material/SouthEast";
import TrendingUp from "@mui/icons-material/TrendingUp";
import TrendingDown from "@mui/icons-material/TrendingDown";
import SouthWest from "@mui/icons-material/SouthWest";
import NorthEast from "@mui/icons-material/NorthEast";
import "./Movimentacoes.css";

// "Nova transação": no cabeçalho e, no modo extrato, no topo do card da tabela
const estiloBotaoPrincipal = {
  borderRadius: "10px",
  bgcolor: "var(--fnc-tx-destaque)",
  color: "var(--fnc-tx-sobre-destaque)",
  boxShadow: "none",
};

// cor do valor com sinal; oculto fica neutro, para não entregar o sinal
const corDoSaldo = (valor: number, ocultos: boolean) =>
  ocultos
    ? "var(--fnc-tx-texto)"
    : valor < 0
      ? "var(--fnc-tx-despesa)"
      : "var(--fnc-tx-receita)";

// só para leitor de tela (o mesmo do visuallyHidden do MUI)
const SO_LEITOR = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;

type LadoLinha = { valor: number; leitor: string };

// mesmos dados de um segmento da faixa (rótulo, valor, detalhe): linha no celular, segmento do sm para cima
type Segmento = React.ComponentProps<typeof SegmentoResumo>;

// linha de resumo: rótulo com o detalhe embaixo, valor à direita (resumo do celular e
// "Ver detalhes" em qualquer largura); divisórias como as da FaixaResumo
const LinhaResumo: React.FC<Segmento> = ({
  rotulo,
  valor,
  corValor,
  detalhe,
  titulo,
}) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1.5,
      p: "12px 16px",
      minWidth: 0,
      boxShadow: DIVISORIAS,
    }}
  >
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontSize: 12, color: "var(--fnc-tx-apoio)" }}>
        {rotulo}
      </Typography>
      <Typography
        noWrap // o que não couber vira reticências; o valor da direita nunca encolhe
        title={titulo}
        sx={{
          fontSize: 11,
          color: "var(--fnc-tx-apoio)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {detalhe}
      </Typography>
    </Box>
    <Typography
      sx={{
        fontSize: 17,
        fontWeight: 600,
        whiteSpace: "nowrap",
        flexShrink: 0,
        fontVariantNumeric: "tabular-nums",
        color: corValor ?? "var(--fnc-tx-texto)",
      }}
    >
      {valor}
    </Typography>
  </Box>
);

// linha com entrada ↙ e saída ↗ e o líquido à direita (período e pendentes)
const linhaComSetas = (
  rotulo: string,
  entrada: LadoLinha,
  saida: LadoLinha,
  liquido: number,
  ocultos: boolean,
): Segmento => {
  const seta = (Seta: typeof SouthWest, cor: string) => (
    <Seta
      aria-hidden
      sx={{
        fontSize: 12,
        verticalAlign: "-1px",
        mr: 0.25,
        color: ocultos ? "var(--fnc-tx-apoio)" : cor,
      }}
    />
  );
  return {
    rotulo,
    valor: valorComSinal(liquido, ocultos),
    corValor: corDoSaldo(liquido, ocultos),
    titulo: ocultos
      ? undefined
      : `${formatarMoeda(entrada.valor)} ${entrada.leitor} · ${formatarMoeda(saida.valor)} ${saida.leitor}`,
    detalhe: (
      <>
        {seta(SouthWest, "var(--fnc-tx-receita)")}
        {exibirMoeda(entrada.valor, ocultos)}
        <Box component="span" sx={SO_LEITOR}>
          {` ${entrada.leitor}`}
        </Box>{" "}
        {seta(NorthEast, "var(--fnc-tx-despesa)")}
        {exibirMoeda(saida.valor, ocultos)}
        <Box component="span" sx={SO_LEITOR}>
          {` ${saida.leitor}`}
        </Box>
      </>
    ),
  };
};

// Resumo do topo só no celular (xs): saldo em cima, as linhas de período e pendentes e,
// com "Ver detalhes", as do detalhe. Recebe os valores já calculados pela tela; do sm para
// cima continua a FaixaResumo.
const ResumoMobile: React.FC<{
  cor: string; // da conta (GET de Contas): linha do topo
  ocultos: boolean;
  saldoAtual: number;
  projetado: number;
  variacao: number;
  entradaPeriodo: number;
  saidaPeriodo: number;
  resultadoPeriodo: number;
  aReceber: number;
  aPagar: number;
  liquidoPendente: number;
  detalhes: Segmento[]; // "Ver detalhes" ligado: as mesmas linhas da faixa de detalhes
}> = ({
  cor,
  ocultos,
  saldoAtual,
  projetado,
  variacao,
  entradaPeriodo,
  saidaPeriodo,
  resultadoPeriodo,
  aReceber,
  aPagar,
  liquidoPendente,
  detalhes,
}) => {
  const negativa = variacao < 0;
  return (
    <Paper
      elevation={0}
      sx={{
        display: { xs: "block", sm: "none" },
        flexShrink: 0,
        bgcolor: "var(--fnc-tx-superficie)",
        backgroundImage: "none",
        border: "1px solid var(--fnc-tx-borda)",
        borderRadius: "14px",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          p: 2,
          // um pouco mais escuro que o card
          bgcolor: "color-mix(in srgb, var(--fnc-tx-superficie) 88%, black)",
          borderTop: `3px solid ${cor}`,
          boxShadow: DIVISORIAS, // a linha de baixo separa o saldo da primeira linha
        }}
      >
        <Typography sx={{ fontSize: 12, color: "var(--fnc-tx-apoio)" }}>
          Saldo atual
        </Typography>
        <Typography
          sx={{
            fontSize: 28,
            fontWeight: 600,
            lineHeight: 1.3,
            fontVariantNumeric: "tabular-nums",
            color: "var(--fnc-tx-texto)",
          }}
        >
          {exibirMoeda(saldoAtual, ocultos)}
        </Typography>
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            gap: 1,
            flexWrap: "wrap", // só se não couber: melhor descer o chip que cortar um valor
            fontSize: 12,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <Box component="span" sx={{ color: "var(--fnc-tx-apoio)" }}>
            Projetado
          </Box>
          <Box
            component="span"
            sx={{
              fontWeight: 600,
              color: ocultos
                ? "var(--fnc-tx-texto)"
                : "var(--fnc-tx-grafico-saldo)",
            }}
          >
            {exibirMoeda(projetado, ocultos)}
          </Box>
          <Box
            component="span"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              p: "2px 7px",
              borderRadius: "999px",
              fontWeight: 600,
              color: ocultos
                ? "var(--fnc-tx-apoio)"
                : negativa
                  ? "var(--fnc-tx-despesa)"
                  : "var(--fnc-tx-receita)",
              bgcolor: ocultos
                ? "color-mix(in srgb, var(--fnc-tx-apoio) 15%, transparent)"
                : negativa
                  ? "var(--fnc-tx-despesa-fundo)"
                  : "var(--fnc-tx-receita-fundo)",
            }}
          >
            {negativa ? (
              <TrendingDown aria-hidden sx={{ fontSize: 14 }} />
            ) : (
              <TrendingUp aria-hidden sx={{ fontSize: 14 }} />
            )}
            {valorComSinal(variacao, ocultos)}
            <Box component="span" sx={SO_LEITOR}>
              {" em relação ao saldo atual"}
            </Box>
          </Box>
        </Stack>
      </Box>
      <LinhaResumo
        {...linhaComSetas(
          "Resultado do período",
          { valor: entradaPeriodo, leitor: "entrada" },
          { valor: saidaPeriodo, leitor: "saída" },
          resultadoPeriodo,
          ocultos,
        )}
      />
      <LinhaResumo
        {...linhaComSetas(
          "Pendentes",
          { valor: aReceber, leitor: "a receber" },
          { valor: aPagar, leitor: "a pagar" },
          liquidoPendente,
          ocultos,
        )}
      />
      {detalhes.map((segmento) => (
        <LinhaResumo key={segmento.rotulo} {...segmento} />
      ))}
    </Paper>
  );
};

// valor em destaque no rodapé da tabela
const ValorRodape: React.FC<{ rotulo: string; valor: string; cor: string }> = ({
  rotulo,
  valor,
  cor,
}) => (
  <span>
    {rotulo}:{" "}
    <Box
      component="strong"
      sx={{ fontVariantNumeric: "tabular-nums", color: cor }}
    >
      {valor}
    </Box>
  </span>
);

// valores iguais aos da URL (filtrosUrl.ts)

const Movimentacoes: React.FC = () => {
  const { conta, setConta, setContaUsuario, usuario, contasAlteradas } =
    useContext(ContaContext);
  const { user } = useContext(AuthContext);
  // a rota (ContaDaRota) só mostra esta tela com a conta carregada
  const contaAtual = conta!;
  const idConta = contaAtual.idConta;
  const { search } = useLocation();
  const idUsuario = user?.id;

  const [movimentacoes, setMovimentacoes] = useState<GetMovimentacoes>();
  // filtros da última busca que voltou: diferente dos atuais = a tabela está carregando
  const [filtrosCarregados, setFiltrosCarregados] = useState<string>();
  const [cadMovAberto, setCadMovAberto] = useState(false);
  const [conviteAberto, setConviteAberto] = useState(false);
  const [transferenciaAberta, setTransferenciaAberta] = useState(false);
  const [importarAberto, setImportarAberto] = useState(false);
  const [categoriasAberto, setCategoriasAberto] = useState(false);
  const { categorias, buscarCategorias } = useCategorias(idConta);

  // filtros na URL: recarregar ou compartilhar o link mantém o período, categorias, status e tipo
  const { filtros, alterarFiltros } = useFiltrosUrl();
  const {
    inicio: dataInicial,
    fim: dataFinal,
    categorias: categoriasSelecionadas,
    status,
    tipo,
  } = filtros;
  const [mostraDetalhes, setMostraDetalhes] = useState(false);
  const [busca, setBusca] = useState("");
  const [ignoradas, setIgnoradas] = useState<number[]>([]);
  const { ocultos, alternarOcultos } = useValoresOcultos();
  // Importar e Exportar ainda são experimentais: só aparecem com a opção ligada no painel do usuário
  const { ativas: experimentais } = useExperimentais();
  const [modoSimples, setModoSimples] = useState(false);
  const [recarregando, setRecarregando] = useState(false);
  const ultimaBusca = useRef(0);

  const chaveFiltros = JSON.stringify([
    dataInicial,
    dataFinal,
    categoriasSelecionadas,
    status,
    tipo,
  ]);

  // atualiza saldos da conta (o card de resumo e a barra lateral leem do contexto)
  const buscarConta = useCallback(
    () =>
      buscarContas(idConta).then((resposta) => {
        if (resposta.sucesso && resposta.dados)
          setConta(resposta.dados.conteudo.contas[0]);
      }),
    [idConta, setConta],
  );

  const buscarUsuarioDaConta = useCallback(
    () =>
      buscarContaUsuario(idConta, idUsuario).then((resposta) => {
        if (resposta.sucesso && resposta.dados)
          setContaUsuario(resposta.dados.conteudo[0]);
      }),
    [idConta, idUsuario, setContaUsuario],
  );

  const buscarMovimentacoes = useCallback(() => {
    const busca = ++ultimaBusca.current;
    return buscarConta()
      .then(() =>
        Conecta<GetMovimentacoes>(rotaMovimentacoes(idConta, filtros), "GET"),
      )
      .then((resposta) => {
        // os filtros mudam na hora (datas, atalhos): resposta de uma busca antiga não sobrescreve a nova
        if (busca !== ultimaBusca.current) return;
        if (resposta.sucesso && resposta.dados)
          setMovimentacoes(resposta.dados);
        setFiltrosCarregados(chaveFiltros);
      });
  }, [buscarConta, idConta, filtros, chaveFiltros]);

  useEffect(() => {
    buscarUsuarioDaConta();
    buscarMovimentacoes();
  }, [buscarUsuarioDaConta, buscarMovimentacoes]);

  // botão de recarregar: busca de novo conta, permissões, categorias e movimentações
  const recarregar = () => {
    setRecarregando(true);
    Promise.all([
      buscarUsuarioDaConta(),
      buscarCategorias(),
      buscarMovimentacoes(),
    ]).finally(() => setRecarregando(false));
  };

  // busca por texto e categorias ignoradas só na tela: a API não filtra nenhum dos dois
  const termo = normalizarNome(busca);
  const linhas = (movimentacoes?.conteudo.movimentacaos ?? []).filter(
    (mov) =>
      (!termo ||
        normalizarNome(mov.titulo).includes(termo) ||
        normalizarNome(mov.observacao ?? "").includes(termo)) &&
      // basta uma categoria ignorada para sumir (pedido do usuário; o dashboard só tira a categoria)
      !mov.categorias.some((c) => ignoradas.includes(c.idCategoria)),
  );
  // resumo da API sem o que a busca e as categorias ignoradas esconderam
  const todas = movimentacoes?.conteudo.movimentacaos ?? [];
  const resumo =
    movimentacoes &&
    resumoSem(
      movimentacoes.conteudo.resumo,
      todas.filter((mov) => !linhas.includes(mov)),
    );
  // "Real e projetado da conta" desconta só as ignoradas (pedido do usuário), não a busca
  const realProjetado = realProjetadoSem(
    movimentacoes?.conteudo.resumo.saldoRealProjetado ?? 0,
    todas.filter((mov) =>
      mov.categorias.some((c) => ignoradas.includes(c.idCategoria)),
    ),
  );
  // soma das transações listadas: receitas menos despesas
  const saldoPeriodo = linhas.reduce((soma, mov) => soma + comSinal(mov), 0);
  // diferença entre o real + projetado (sem as ignoradas) e o saldo atual
  const variacao = realProjetado - contaAtual.saldoAtual;
  const liquidoPendente = contaAtual.entradaPendente - contaAtual.saidaPendente;
  // projetado: concluídas + pendentes do período (como o antigo "Geral período")
  const entradaPeriodo = resumo?.entrada.projetado ?? 0;
  const saidaPeriodo = resumo?.saida.projetado ?? 0;
  const resultadoPeriodo = entradaPeriodo - saidaPeriodo;
  // detalhes também em moeda (pedido do usuário)
  const numero = (valor: number) => exibirMoeda(valor, ocultos);
  const detalhePendentes = `${numero(contaAtual.entradaPendente)} a receber · ${numero(contaAtual.saidaPendente)} a pagar`;
  const detalhePeriodo = `${numero(entradaPeriodo)} entrou · ${numero(saidaPeriodo)} saiu`;
  const restoProjetado = resumo?.saldoProjetado ?? 0;
  const detalheEntradas = `${numero(resumo?.entrada.pendentes ?? 0)} pendentes · ${numero(resumo?.entrada.projetado ?? 0)} projetado`;
  const detalheSaidas = `${numero(resumo?.saida.pendentes ?? 0)} pendentes · ${numero(resumo?.saida.projetado ?? 0)} projetado`;
  // valor projetado: azul, o do "Saldo da conta" do dashboard (pedido do usuário)
  const valorProjetado = (valor: number) => (
    <Box
      component="span"
      sx={{
        fontWeight: 600,
        color: ocultos ? undefined : "var(--fnc-tx-grafico-saldo)",
      }}
    >
      {numero(valor)}
    </Box>
  );
  // pendentes na cor do lado (verde nas entradas, vermelho nas saídas; pedido do usuário)
  const detalheRealizadas = (
    pendentes: number,
    projetado: number,
    cor: string,
  ) => (
    <>
      <Box component="span" sx={{ color: ocultos ? undefined : cor }}>
        {numero(pendentes)}
      </Box>{" "}
      pendentes · {valorProjetado(projetado)} projetado
    </>
  );
  // "X a receber · Y a pagar": só os números coloridos, verde e vermelho; ocultos ficam neutros
  const detalheColorido = (
    receita: number,
    rotuloReceita: string,
    despesa: number,
    rotuloDespesa: string,
  ) => (
    <>
      <Box
        component="span"
        sx={{ color: ocultos ? undefined : "var(--fnc-tx-receita)" }}
      >
        {numero(receita)}
      </Box>{" "}
      {rotuloReceita} ·{" "}
      <Box
        component="span"
        sx={{ color: ocultos ? undefined : "var(--fnc-tx-despesa)" }}
      >
        {numero(despesa)}
      </Box>{" "}
      {rotuloDespesa}
    </>
  );
  // "Ver detalhes": linhas na faixa (sm para cima) e no ResumoMobile (celular)
  const segmentosDetalhes: Segmento[] = [
    {
      rotulo: "Resto período",
      valor: exibirMoeda(resumo?.saldoRealizado ?? 0, ocultos),
      corValor: corDoSaldo(resumo?.saldoRealizado ?? 0, ocultos),
      detalhe: <>{valorProjetado(restoProjetado)} projetado</>,
      titulo: ocultos
        ? undefined
        : `${formatarMoeda(restoProjetado)} projetado`,
    },
    {
      rotulo: "Entradas realizadas",
      valor: exibirMoeda(resumo?.entrada.concluidos ?? 0, ocultos),
      corValor: ocultos ? undefined : "var(--fnc-tx-receita)",
      detalhe: detalheRealizadas(
        resumo?.entrada.pendentes ?? 0,
        resumo?.entrada.projetado ?? 0,
        "var(--fnc-tx-receita)",
      ),
      titulo: ocultos ? undefined : detalheEntradas,
    },
    {
      rotulo: "Saídas realizadas",
      valor: exibirMoeda(resumo?.saida.concluidos ?? 0, ocultos),
      corValor: ocultos ? undefined : "var(--fnc-tx-despesa)",
      detalhe: detalheRealizadas(
        resumo?.saida.pendentes ?? 0,
        resumo?.saida.projetado ?? 0,
        "var(--fnc-tx-despesa)",
      ),
      titulo: ocultos ? undefined : detalheSaidas,
    },
  ];
  const ehMestre = usuario?.permissao === PERMISSAO.Mestre;
  const podeEditar = usuario?.permissao !== PERMISSAO.Visualizador;
  const textoMaximizar = modoSimples ? "Restaurar" : "Maximizar (extrato)";

  // exporta as transações da tela (com filtros, busca e ignoradas)
  const dadosExportacao = {
    conta: contaAtual.titulo,
    inicio: filtros.inicio,
    fim: filtros.fim,
    movimentacoes: linhas,
  };
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState(false);
  const baixarPdf = () => {
    setGerandoPdf(true);
    exportarPdf(dadosExportacao, logoAzul)
      .catch(() => setErroPdf(true))
      .finally(() => setGerandoPdf(false));
  };
  const [ancoraExportar, setAncoraExportar] = useState<HTMLElement | null>(
    null,
  );

  // recarregar e maximizar: na barra da tabela e no rodapé do painel de filtros
  const botoesTela = (cor: string) => (
    <>
      <Tooltip title="Recarregar">
        <span>
          <IconButton
            aria-label="Recarregar"
            disabled={recarregando}
            sx={{ color: cor }}
            onClick={recarregar}
          >
            <Icon>refresh</Icon>
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={textoMaximizar}>
        <IconButton
          aria-label={textoMaximizar}
          aria-pressed={modoSimples}
          sx={{ color: cor }}
          // mantém os filtros: mudar qualquer um dispararia outra busca
          onClick={() => {
            // quem rola é o <main> do LayoutPrincipal (não a janela); ao maximizar, volta ao topo
            if (!modoSimples)
              document
                .querySelector("main")
                ?.scrollTo({ top: 0, behavior: "smooth" });
            setModoSimples(!modoSimples);
          }}
        >
          <Icon>{modoSimples ? "fullscreen_exit" : "fullscreen"}</Icon>
        </IconButton>
      </Tooltip>
    </>
  );

  return (
    <Stack
      className="transacoes-container"
      spacing={3}
      // ocupa a altura do <main>: o card da tabela fica com o resto e a página não rola
      // (sem o padding-bottom de .transacoes-container, que passaria da altura)
      sx={{ height: "100%", "&.transacoes-container": { pb: 0 } }}
    >
      {!modoSimples && (
        <>
          <Stack
            direction={{ xs: "column", md: "row" }}
            sx={{
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", md: "center" },
              gap: 2,
            }}
          >
            <TituloPagina
              titulo={
                <>
                  Transações ·{" "}
                  <TrocaConta conta={contaAtual} tela="contabancaria" />
                </>
              }
              subtitulo={
                <>
                  Acesso: {usuario && nomePermissao(usuario.permissao)}
                  {usuario?.expiracao &&
                    ` · Expiração: ${formatarDataHora(usuario.expiracao)}`}
                </>
              }
            />

            <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1.5 }}>
              <BotaoOcultarValores
                ocultos={ocultos}
                onAlternar={alternarOcultos}
              />
              {/* leva os filtros da URL junto, como o link da barra lateral */}
              <Tooltip title="Dashboard">
                <IconButton
                  component={RouterLink}
                  to={`/${idConta}/dashboard${search}`}
                  aria-label="Dashboard"
                  sx={{ ...estiloBotaoSecundario, width: 44 }}
                >
                  <Icon>insights</Icon>
                </IconButton>
              </Tooltip>
              {podeEditar && ehMestre && (
                <Button
                  sx={{ ...estiloBotaoSecundario, px: 2.5 }}
                  onClick={() => setCategoriasAberto(true)}
                >
                  Categorias
                </Button>
              )}
              {podeEditar && (
                <Button
                  startIcon={<Icon>swap_horiz</Icon>}
                  onClick={() => setTransferenciaAberta(true)}
                  sx={{ ...estiloBotaoSecundario, px: 2.5 }}
                >
                  Transferir
                </Button>
              )}
              {podeEditar && experimentais && (
                <Button
                  startIcon={<Icon>upload_file</Icon>}
                  onClick={() => setImportarAberto(true)}
                  sx={{ ...estiloBotaoSecundario, px: 2.5 }}
                >
                  Importar CSV
                </Button>
              )}
              {experimentais && (
                <Button
                  startIcon={<Icon>download</Icon>}
                  endIcon={<Icon>expand_more</Icon>}
                  onClick={(e) => setAncoraExportar(e.currentTarget)}
                  disabled={!linhas.length || gerandoPdf}
                  aria-haspopup="menu"
                  aria-expanded={!!ancoraExportar}
                  sx={{ ...estiloBotaoSecundario, px: 2.5 }}
                >
                  {gerandoPdf ? "Gerando PDF..." : "Exportar"}
                </Button>
              )}
              {erroPdf && (
                <MsgBox
                  tipo="aviso"
                  titulo="Não foi possível gerar o PDF"
                  descricao="Verifique a conexão e tente de novo."
                  aoResponder={() => setErroPdf(false)}
                />
              )}
              <Menu
                anchorEl={ancoraExportar}
                open={!!ancoraExportar}
                onClose={() => setAncoraExportar(null)}
              >
                {[
                  {
                    rotulo: "CSV (Excel)",
                    icone: "table_view",
                    acao: () => exportarCsv(dadosExportacao),
                  },
                  { rotulo: "PDF", icone: "picture_as_pdf", acao: baixarPdf },
                ].map(({ rotulo, icone, acao }) => (
                  <MenuItem
                    key={rotulo}
                    onClick={() => {
                      setAncoraExportar(null);
                      acao();
                    }}
                  >
                    <Icon fontSize="small" sx={{ mr: 1.5 }}>
                      {icone}
                    </Icon>
                    {rotulo}
                  </MenuItem>
                ))}
              </Menu>
              {podeEditar && (
                <Button
                  variant="contained"
                  startIcon={<Icon>add</Icon>}
                  onClick={() => setCadMovAberto(true)}
                  sx={{ ...estiloBotaoPrincipal, height: 44, px: 2.5 }}
                >
                  Nova transação
                </Button>
              )}
            </Stack>
          </Stack>

          {/* faixa única no lugar dos cards: menos altura, mais espaço para a tabela (pedido do usuário) */}
          {/* a cor exata da conta (GET de Contas): escurecer (corParaTextoBranco) só serve para
              texto branco em cima, e deixava laranja/rosa avermelhados */}
          <ResumoMobile
            cor={contaAtual.cor}
            ocultos={ocultos}
            saldoAtual={contaAtual.saldoAtual}
            projetado={realProjetado}
            variacao={variacao}
            entradaPeriodo={entradaPeriodo}
            saidaPeriodo={saidaPeriodo}
            resultadoPeriodo={resultadoPeriodo}
            aReceber={contaAtual.entradaPendente}
            aPagar={contaAtual.saidaPendente}
            liquidoPendente={liquidoPendente}
            detalhes={mostraDetalhes ? segmentosDetalhes : []}
          />
          {/* do sm para cima, a faixa de sempre; no celular, o ResumoMobile (pedido do usuário) */}
          <Box sx={{ display: { xs: "none", sm: "block" }, flexShrink: 0 }}>
            <FaixaResumo colunas={3} corLateral={contaAtual.cor}>
              {/* o projetado numa linha abaixo do saldo: mesma altura dos outros (pedido do usuário) */}
              <SegmentoResumo
                rotulo="Saldo atual"
                valor={exibirMoeda(contaAtual.saldoAtual, ocultos)}
                titulo={
                  ocultos
                    ? undefined
                    : `Projetado ${formatarMoeda(realProjetado)}, ${valorComSinal(variacao)} em relação ao saldo atual`
                }
                detalhe={
                  <>
                    Projetado {valorProjetado(realProjetado)}
                    {!ocultos && (
                      <>
                        {" · "}
                        <Box
                          component="span"
                          sx={{
                            display: "inline-flex",
                            alignItems: "center",
                            verticalAlign: "bottom",
                            gap: 0.25,
                            fontWeight: 600,
                            color: corDoSaldo(variacao, false),
                          }}
                        >
                          {variacao < 0 ? (
                            <SouthEast sx={{ fontSize: 15 }} />
                          ) : (
                            <ArrowOutward sx={{ fontSize: 15 }} />
                          )}
                          {valorComSinal(variacao)}
                        </Box>
                      </>
                    )}
                  </>
                }
              />
              <SegmentoResumo
                rotulo="Resultado do período"
                valor={valorComSinal(resultadoPeriodo, ocultos)}
                corValor={corDoSaldo(resultadoPeriodo, ocultos)}
                detalhe={detalheColorido(
                  entradaPeriodo,
                  "entrou",
                  saidaPeriodo,
                  "saiu",
                )}
                titulo={ocultos ? undefined : detalhePeriodo}
              />
              <SegmentoResumo
                rotulo="Pendentes"
                valor={valorComSinal(liquidoPendente, ocultos)}
                corValor={corDoSaldo(liquidoPendente, ocultos)}
                detalhe={detalheColorido(
                  contaAtual.entradaPendente,
                  "a receber",
                  contaAtual.saidaPendente,
                  "a pagar",
                )}
                titulo={ocultos ? undefined : detalhePendentes}
              />
              {mostraDetalhes && (
                // no mesmo card, uma linha abaixo da outra na largura toda, como no
                // ResumoMobile (pedido do usuário)
                <Box sx={{ gridColumn: "1 / -1" }}>
                  {segmentosDetalhes.map((segmento) => (
                    <LinhaResumo key={segmento.rotulo} {...segmento} />
                  ))}
                </Box>
              )}
            </FaixaResumo>
          </Box>

        </>
      )}

      <Modal
        aberto={cadMovAberto}
        titulo="Nova transação"
        comCalculadora
        onClose={() => setCadMovAberto(false)}
      >
        <CadMov
          onClose={() => {
            setCadMovAberto(false);
            // conta + movimentações: saldos dos cards e resumo do período (vem no GET) atualizam juntos
            buscarMovimentacoes();
          }}
        />
      </Modal>

      <Modal
        aberto={transferenciaAberta}
        titulo="Transferência entre contas"
        comCalculadora
        onClose={() => setTransferenciaAberta(false)}
      >
        <CadTransferencia
          onClose={() => {
            setTransferenciaAberta(false);
            buscarMovimentacoes(); // já busca a conta junto
            contasAlteradas(); // saldo da outra conta na barra lateral
          }}
        />
      </Modal>

      <Modal
        aberto={importarAberto}
        titulo="Importar CSV"
        onClose={() => setImportarAberto(false)}
      >
        <ImportarCsv
          onClose={() => {
            setImportarAberto(false);
            buscarMovimentacoes(); // já busca a conta junto
          }}
        />
      </Modal>

      <Modal
        aberto={categoriasAberto}
        titulo="Categorias"
        onClose={() => {
          setCategoriasAberto(false);
          buscarCategorias();
        }}
      >
        <Categorias
          idConta={idConta}
          buscaMovimentacoes={buscarMovimentacoes}
        />
      </Modal>

      <Modal
        aberto={conviteAberto}
        titulo="Novo convite"
        onClose={() => setConviteAberto(false)}
      >
        {/* o botão só aparece para o mestre desta conta: ela já vem escolhida */}
        <CadConvite
          contas={[contaAtual]}
          idContaInicial={idConta}
          onClose={() => setConviteAberto(false)}
        />
      </Modal>

      {/* card da tabela: filtros no topo, tabela e rodapé com o total do período.
          Vidro fosco: superfície translúcida que desfoca o fundo atrás dela. */}
      <Box
        sx={{
          ...estiloVidro,
          border: "1px solid var(--fnc-tx-borda)",
          borderRadius: "16px",
          overflow: "hidden",
          // preenche o que sobra da tela (a tabela rola por dentro); em tela baixa ou com os
          // detalhes abertos fica com no mínimo 360px, e aí a página rola
          display: "flex",
          flexDirection: "column",
          flex: "1 0 360px",
          // celular: os cards de saldo já tomam a tela; o card da tabela fica com quase a tela
          // inteira (menos a barra superior de 60px) e a página rola até ele
          [`@media ${CONSULTA_CELULAR}`]: { flexBasis: "calc(100dvh - 84px)" },
        }}
      >
        {/* no extrato o cabeçalho some: o botão de nova transação vai para o topo do card,
            com o fundo da barra de filtros logo abaixo (parecem uma área só) */}
        {modoSimples && podeEditar && (
          <Stack
            sx={{
              alignItems: "flex-end",
              px: 2.5,
              pt: 1.5,
              bgcolor:
                "color-mix(in srgb, var(--fnc-tx-barra-filtros) 60%, transparent)",
            }}
          >
            <Button
              variant="contained"
              startIcon={<Icon>add</Icon>}
              onClick={() => setCadMovAberto(true)}
              sx={{ ...estiloBotaoPrincipal, height: 36, px: 2 }}
            >
              Nova transação
            </Button>
          </Stack>
        )}
        <TabelaMovimentacao
          ocultarValores={ocultos}
          podeEditar={podeEditar}
          movimentacao={
            movimentacoes && {
              ...movimentacoes,
              conteudo: { ...movimentacoes.conteudo, movimentacaos: linhas },
            }
          }
          carregando={recarregando || filtrosCarregados !== chaveFiltros}
          buscaMovimentacoes={buscarMovimentacoes}
          filtros={
            <>
              <FiltrosConta
                categorias={categorias}
                filtros={filtros}
                alterarFiltros={alterarFiltros}
                busca={busca}
                setBusca={setBusca}
                ignoradas={ignoradas}
                setIgnoradas={setIgnoradas}
                rodape={
                  <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                    {botoesTela("inherit")}
                  </Stack>
                }
              />
              {/* no extrato os detalhes não aparecem (o cabeçalho some) */}
              {!modoSimples && (
                <FormControlLabel
                  control={
                    <Switch
                      size="small"
                      checked={mostraDetalhes}
                      onChange={(e) => setMostraDetalhes(e.target.checked)}
                    />
                  }
                  label="Ver detalhes"
                  sx={{
                    height: 36,
                    ml: 0,
                    mr: 1,
                    color: "var(--fnc-tx-texto)",
                    "& .MuiFormControlLabel-label": { fontSize: 14 },
                    // celular: fica na linha de baixo, à esquerda, com os ícones à direita
                    [`@media ${CONSULTA_CELULAR}`]: { flexGrow: 1 },
                  }}
                />
              )}
            </>
          }
          // recarregar e maximizar no mesmo grupo dos ícones da tabela: ficam sempre na mesma linha
          acoes={botoesTela("var(--fnc-tx-texto)")}
        />

        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
            px: 2.5,
            py: 2,
            borderTop: "1px solid var(--fnc-tx-divisoria)",
            fontSize: 13,
            color: "var(--fnc-tx-apoio)",
          }}
        >
          <span>
            {linhas.length} {linhas.length === 1 ? "transação" : "transações"}
          </span>
          {modoSimples && (
            <ValorRodape
              rotulo="Gastos no período"
              valor={exibirMoeda(resumo?.saida.projetado ?? 0, ocultos)}
              cor="var(--fnc-tx-despesa)"
            />
          )}
          <ValorRodape
            rotulo="Saldo do período"
            valor={valorComSinal(saldoPeriodo, ocultos)}
            cor={corDoSaldo(saldoPeriodo, ocultos)}
          />
          {modoSimples && (
            <ValorRodape
              rotulo="Saldo atual"
              valor={exibirMoeda(contaAtual.saldoAtual, ocultos)}
              cor="var(--fnc-tx-texto)"
            />
          )}
        </Stack>
      </Box>
    </Stack>
  );
};

export default Movimentacoes;
