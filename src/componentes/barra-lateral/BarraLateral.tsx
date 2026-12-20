import { useContext, useEffect, useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  ButtonBase,
  Collapse,
  Divider,
  Drawer,
  Icon,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { CONSULTA_CELULAR } from "../../estilos";
import { AuthContext } from "../../contexts/AuthContext";
import { ContaContext } from "../../contexts/ContaContext";
import type { ContaBancaria } from "../../models/contas-usuarios/GetContasBancarias";
import {
  buscarContaUsuario,
  buscarContas,
} from "../../services/contas/contaUsuarioService";
import { PERMISSAO } from "../../utils/permissao";
import Modal from "../modal/Modal";
import Categorias from "../../telas/categorias/Categorias";
import Conecta from "../../services/api/apiConnect";
import type { ConviteResponse } from "../../models/convite/ConviteResponse";
import MsgBox from "../../props/msg-box/MsgBox";
import TituloSecao from "../titulo-secao/TituloSecao";
import PainelMembros from "../painel-membros/PainelMembros";
import PainelUsuario from "../painel-usuario/PainelUsuario";
import PainelConvites from "../painel-convites/PainelConvites";
import PainelNovidades from "../painel-novidades/PainelNovidades";
import SimuladorJuros from "../painel-juros/SimuladorJuros";
import PainelLateral from "../painel-lateral/PainelLateral";
import { iniciais } from "../../utils/formatacao";
import { useUltimaConta } from "../../hooks/useUltimaConta";
import { useCalculadora } from "../../hooks/useCalculadora";
import { useAssistenteWall } from "../../hooks/useAssistenteWall";
import { useExperimentais } from "../../hooks/useExperimentais";
import { CoresClaro, CoresEscuro, coresDaBarra } from "../../cores";
import type { ModoCor } from "../../tema";
import logoAzul from "../../assets/pldprojects-logo-azul.svg";
import { ehTelaDaConta } from "../../utils/rotas";
import logoBranca from "../../assets/pldprojects-logo-azul-clara.svg";
import { lerSalvo, salvar } from "../../utils/armazenamento";

const LARGURA = 260;
const LARGURA_RECOLHIDA = 68;
const ALTURA_ITEM = 34; // itens do menu
const ALTURA_SUBITEM = 30; // subtópicos da conta atual
const TAMANHO_AVATAR = 40; // logo e avatar do usuário
const ALTURA_TOPO_MOBILE = 60; // .pagina-central desconta essa altura no celular

// Iguais nos dois modos: texto sobre o azul primário e "Deslogar" (no menu, fora da barra).
const COR_SOBRE_GRADIENTE = "#fff";
const COR_PERIGO = "#ff4b4b";

type Item = {
  rota: string;
  titulo: string;
  icone: string;
  // telas da conta: leva junto os filtros da URL (?inicio=&fim=...), para transações e dashboard
  // mostrarem o mesmo período e buscarem as mesmas movimentações
  manterFiltros?: boolean;
};

// Subpainéis que abrem ao lado da barra (um por vez, no mesmo PainelLateral).
type Painel = "membros" | "convites" | "usuario" | "novidades" | "juros";
type ConfigPainel = {
  rotulo: string; // nome do painel para leitores de tela
  Conteudo: React.FC<{ onClose: () => void }>;
  daConta: boolean; // só na tela da conta selecionada
  largura?: number; // padrão do PainelLateral (340)
};
const PAINEIS: Record<Painel, ConfigPainel> = {
  membros: {
    rotulo: "Membros da conta",
    Conteudo: PainelMembros,
    daConta: true,
  },
  convites: { rotulo: "Convites", Conteudo: PainelConvites, daConta: false },
  novidades: { rotulo: "Novidades", Conteudo: PainelNovidades, daConta: false },
  juros: {
    rotulo: "Juros compostos",
    Conteudo: SimuladorJuros,
    daConta: false,
    largura: 920,
  },
  usuario: {
    rotulo: "Opções do usuário",
    Conteudo: PainelUsuario,
    daConta: false,
  },
};

// tela da conta selecionada: só nela a conta e suas opções aparecem no Menu
const FECHAR_SUBTOPICOS_MS = 3000;

type OpcoesBotao = {
  selecionado?: boolean;
  cor?: string; // ex.: vermelho do "Sair"
  subitem?: boolean; // recuado, abaixo da conta atual
  // vira link de verdade: o botão direito mostra "Abrir em nova guia" e Ctrl/meio-clique abrem outra aba
  rota?: string;
  destaque?: boolean; // ponto no ícone (ex.: novidades não vistas)
  contagem?: number; // número no ícone (ex.: convites pendentes); 0 não aparece
};

// versão do app cujas novidades o usuário já abriu
const CHAVE_VERSAO_VISTA = "versaoVista";

type PropBarraLateral = {
  modo: ModoCor;
  onAlternarModo: () => void;
  onSairDaConta: () => void;
  onDeslogar: () => void;
};

// Menu do app: barra lateral recolhível no desktop, barra superior + gaveta no celular.
const BarraLateral: React.FC<PropBarraLateral> = ({
  modo,
  onAlternarModo,
  onSairDaConta,
  onDeslogar,
}) => {
  const { user } = useContext(AuthContext);
  const cores = useTheme().palette.mode === "dark" ? CoresEscuro : CoresClaro;
  const { pathname: rotaAtual, search: filtrosUrl } = useLocation();
  // no modo claro a barra é branca em todas as telas; só mudam as cores
  const barra = coresDaBarra(cores === CoresClaro);

  const nomeUsuario = user?.nomeCompleto || "Usuário";
  const { conta, setConta, versaoContas, contasAlteradas } =
    useContext(ContaContext);
  const ehCelular = useMediaQuery(CONSULTA_CELULAR);
  const { calculadoraAberta, alternarCalculadora } = useCalculadora();
  const { chatsWall, abrirWall } = useAssistenteWall();
  // o Wall é experimental (pedido do usuário)
  const { ativas: experimentais } = useExperimentais();
  const [recolhida, setRecolhida] = useState(false);
  const [mobileAberto, setMobileAberto] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [convitesPendentes, setConvitesPendentes] = useState(0);
  const [categoriasAberto, setCategoriasAberto] = useState(false);
  // só o mestre da conta aberta gerencia as categorias (id da conta verificada junto)
  const [mestreDe, setMestreDe] = useState<number | null>(null);
  // subpainel aberto ao lado da barra (um por vez)
  const [painel, setPainel] = useState<Painel | null>(null);
  // lido ao montar (login ou recarregar): versão nova destaca o botão Novidades
  const [novidadesNaoVistas, setNovidadesNaoVistas] = useState(
    () => lerSalvo(CHAVE_VERSAO_VISTA) !== __APP_VERSION__,
  );
  // Subtópicos da conta atual (Dashboard, Membros): fechados, mas ao entrar na tela da
  // conta abrem para mostrar as opções e fecham sozinhos depois de 3s, se ninguém clicar neles.
  const [subtopicosAbertos, setSubtopicosAbertos] = useState(() =>
    ehTelaDaConta(rotaAtual),
  );
  const [fecharSozinho, setFecharSozinho] = useState(() =>
    ehTelaDaConta(rotaAtual),
  );
  // ajuste durante o render (não em efeito): entrou na tela de uma conta → abre e agenda o fechamento
  const [rotaAnterior, setRotaAnterior] = useState(rotaAtual);
  if (rotaAtual !== rotaAnterior) {
    setRotaAnterior(rotaAtual);
    if (ehTelaDaConta(rotaAtual)) {
      setSubtopicosAbertos(true);
      setFecharSozinho(true);
    }
  }
  useEffect(() => {
    if (!fecharSozinho) return;
    const temporizador = setTimeout(() => {
      setSubtopicosAbertos(false);
      setFecharSozinho(false);
    }, FECHAR_SUBTOPICOS_MS);
    return () => clearTimeout(temporizador);
  }, [fecharSozinho, rotaAtual]);
  const alternarPainel = (qual: Painel) => {
    setPainel((atual) => (atual === qual ? null : qual));
    setMobileAberto(false);
  };
  // elemento onde o menu do usuário abre (o próprio cartão); null = fechado
  const [ancoraMenuUsuario, setAncoraMenuUsuario] =
    useState<HTMLElement | null>(null);

  // contas ativas do usuário (inativas não abrem, igual ao card da tela inicial)
  const [contasAtivas, setContasAtivas] = useState<ContaBancaria[]>([]);
  const favoritas = contasAtivas.filter((c) => c.contaFavorita);

  // a conta selecionada, só nas telas dela; fora delas, null
  const contaAberta = conta && ehTelaDaConta(rotaAtual) ? conta : null;
  const naConta = contaAberta !== null;
  const idContaAberta = contaAberta?.idConta;

  // a permissão não vem na lista de contas; o vínculo do contexto pode ser de outra conta
  useEffect(() => {
    if (idContaAberta === undefined || !user) return;
    let ativo = true;
    buscarContaUsuario(idContaAberta, user.id).then((resposta) => {
      if (ativo && resposta.dados?.conteudo[0]?.permissao === PERMISSAO.Mestre)
        setMestreDe(idContaAberta);
    });
    return () => {
      ativo = false;
    };
  }, [idContaAberta, user]);
  // painel visível (os da conta só na tela da conta; navegar pelo menu fecha, em aoNavegar)
  const painelVisivel =
    painel && (!PAINEIS[painel].daConta || naConta) ? painel : null;
  const painelAberto = painelVisivel !== null;
  // o último painel continua no Drawer ao fechar: o conteúdo não some durante a animação
  const [painelExibido, setPainelExibido] = useState(painelVisivel);
  if (painelVisivel && painelVisivel !== painelExibido)
    setPainelExibido(painelVisivel);
  const idUltimaConta = useUltimaConta(user?.id, contaAberta?.idConta ?? null);
  // dados atuais da lista: some se o usuário saiu da conta ou ela foi desativada
  const ultimaConta = contasAtivas.find((c) => c.idConta === idUltimaConta);

  const compacta = recolhida && !ehCelular;

  // Rebusca ao navegar e ao trocar a conta: favoritar acontece em outras telas.
  useEffect(() => {
    let ativo = true;
    buscarContas().then((resposta) => {
      if (ativo && resposta.sucesso && resposta.dados)
        setContasAtivas(
          resposta.dados.conteudo.contas.filter((c) => c.status === 0),
        );
    });
    return () => {
      ativo = false;
    };
  }, [rotaAtual, conta, versaoContas]);

  // Convites recebidos pendentes; responder no painel chama contasAlteradas, que rebusca.
  useEffect(() => {
    let ativo = true;
    Conecta<ConviteResponse>("/Convites", "GET").then((resposta) => {
      // 404 = nenhum convite
      if (ativo)
        setConvitesPendentes(
          (resposta.dados?.conteudo ?? []).filter(
            (i) => i.convite.aceito === null,
          ).length,
        );
    });
    return () => {
      ativo = false;
    };
  }, [rotaAtual, versaoContas]);

  // ao seguir um link do menu: fecha a gaveta do celular e o subpainel
  const aoNavegar = () => {
    setMobileAberto(false);
    setPainel(null);
  };

  const linkConta = (c: ContaBancaria, icone = "wallet") =>
    botao(
      c.titulo,
      icone,
      () => {
        setConta(c);
        aoNavegar();
      },
      { rota: `/${c.idConta}/contabancaria` },
    );

  const titulo = (texto: string) =>
    !compacta && <TituloSecao cor={barra.apoio}>{texto}</TituloSecao>;

  const botao = (
    texto: string,
    icone: string,
    onClick: () => void,
    {
      selecionado = false,
      cor,
      subitem = false,
      rota,
      destaque = false,
      contagem = 0,
    }: OpcoesBotao = {},
  ) => (
    <Tooltip key={texto} title={compacta ? texto : ""} placement="right">
      <ListItemButton
        {...(rota && { component: RouterLink, to: rota })}
        selected={selecionado}
        onClick={onClick}
        sx={{
          borderRadius: 1,
          mb: 0.25,
          height: subitem ? ALTURA_SUBITEM : ALTURA_ITEM,
          // recuo dos subitens da conta (na barra recolhida ficam só os ícones)
          pl: subitem && !compacta ? 4 : undefined,
          flexGrow: 0, // o padrão do MUI (1) esticava os itens dentro da List em coluna
          py: 0,
          justifyContent: compacta ? "center" : "flex-start",
          color: cor ?? barra.item,
          "&:hover": {
            bgcolor: barra.itemHover,
            color: cor ?? barra.itemHoverTexto,
          },
          "&.Mui-selected, &.Mui-selected:hover": {
            background: barra.itemAtivo,
            color: COR_SOBRE_GRADIENTE,
          },
        }}
      >
        <ListItemIcon
          sx={{ minWidth: 0, mr: compacta ? 0 : 1.5, color: "inherit" }}
        >
          <Badge
            variant={contagem ? "standard" : "dot"}
            badgeContent={contagem}
            max={99}
            color="error"
            invisible={!destaque && !contagem}
          >
            <Icon sx={{ fontSize: subitem ? 18 : undefined }}>{icone}</Icon>
          </Badge>
        </ListItemIcon>
        {!compacta && (
          <ListItemText
            primary={texto}
            sx={{ my: 0 }}
            slotProps={{
              primary: {
                noWrap: true,
                sx: { fontSize: subitem ? 12.5 : 13, fontWeight: 500 },
              },
            }}
          />
        )}
      </ListItemButton>
    </Tooltip>
  );

  const item = (
    { rota, titulo, icone, manterFiltros = false }: Item,
    subitem = false,
  ) =>
    botao(titulo, icone, aoNavegar, {
      // com um painel aberto, só o item dele fica selecionado (não a tela atrás)
      selecionado: rotaAtual === rota && !painelAberto,
      subitem,
      rota: manterFiltros ? rota + filtrosUrl : rota,
    });

  // Só o SVG, sem quadro: azul-escuro na barra branca, branco na barra escura.
  const logo = (tamanho: number) => (
    <Box
      component="img"
      src={modo === "claro" ? logoAzul : logoBranca}
      alt="" // decorativa: o nome Financ Hub está ao lado
      sx={{
        width: tamanho,
        height: tamanho,
        flexShrink: 0,
        objectFit: "contain",
        // o desenho pesa embaixo (centro de massa ~14% abaixo do centro do SVG): sobe para parecer centralizado
        transform: "translateY(-10%)",
      }}
    />
  );

  const conteudo = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <ButtonBase
        component={RouterLink}
        to="/"
        onClick={aoNavegar}
        aria-label="Financ Hub: ir para a tela inicial"
        sx={{
          height: 100,
          px: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: compacta ? "center" : "flex-start",
          gap: 1.5,
          textAlign: "left",
        }}
      >
        {logo(TAMANHO_AVATAR)}
        {!compacta && (
          <Box sx={{ overflow: "hidden" }}>
            <Typography
              noWrap
              sx={{ fontSize: 17, fontWeight: 700, color: barra.titulo }}
            >
              Financ Hub
            </Typography>
            <Typography noWrap sx={{ fontSize: 11, color: barra.apoio }}>
              Gestão Inteligente
            </Typography>
          </Box>
        )}
      </ButtonBase>

      <Divider sx={{ borderColor: barra.divisoria }} />

      <List
        component="nav"
        sx={{
          flex: 1,
          px: 1,
          pt: 2.5,
          pb: 1,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {titulo("Menu")}
        {item({ rota: "/", titulo: "Contas", icone: "account_balance" })}
        {contaAberta && (
          <>
            {/* o item abre a conta; a seta ao lado só oculta/mostra os subtópicos */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
              <Box
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {item({
                  rota: `/${contaAberta.idConta}/contabancaria`,
                  titulo: contaAberta.titulo,
                  icone: "wallet",
                  manterFiltros: true,
                })}
              </Box>
              {!compacta && (
                <Tooltip
                  title={
                    subtopicosAbertos
                      ? "Ocultar opções da conta"
                      : "Mostrar opções da conta"
                  }
                >
                  <IconButton
                    size="small"
                    aria-label={
                      subtopicosAbertos
                        ? "Ocultar opções da conta"
                        : "Mostrar opções da conta"
                    }
                    aria-expanded={subtopicosAbertos}
                    aria-controls="subtopicos-conta"
                    onClick={() => {
                      setFecharSozinho(false);
                      setSubtopicosAbertos((abertos) => !abertos);
                    }}
                    sx={{ mb: 0.25, color: barra.apoio }}
                  >
                    <Icon fontSize="small">
                      {subtopicosAbertos ? "expand_less" : "expand_more"}
                    </Icon>
                  </IconButton>
                </Tooltip>
              )}
            </Box>
            <Collapse
              in={subtopicosAbertos}
              id="subtopicos-conta"
              // clicou num subtópico: o usuário está usando, então não fecha sozinho
              onClickCapture={() => setFecharSozinho(false)}
            >
              <Box sx={{ display: "flex", flexDirection: "column" }}>
                {item(
                  {
                    rota: `/${contaAberta.idConta}/dashboard`,
                    titulo: "Dashboard",
                    icone: "insights",
                    manterFiltros: true,
                  },
                  true,
                )}
                {/* abre o subpainel de membros ao lado da barra */}
                {botao(
                  "Membros da conta",
                  "group",
                  () => alternarPainel("membros"),
                  {
                    selecionado: painel === "membros",
                    subitem: true,
                  },
                )}
                {/* chat do assistente no canto da tela; no celular a gaveta do menu fecha, senão cobriria o chat */}
                {experimentais &&
                  botao(
                    "Assistente Wall",
                    "smart_toy",
                    () => {
                      abrirWall(contaAberta);
                      setMobileAberto(false);
                    },
                    {
                      selecionado: chatsWall.some(
                        (c) =>
                          c.conta.idConta === contaAberta.idConta &&
                          !c.minimizado,
                      ),
                      subitem: true,
                    },
                  )}
                {/* abre a gaveta de categorias (saiu do cabeçalho da tela da conta; pedido do usuário) */}
                {mestreDe === contaAberta.idConta &&
                  botao(
                    "Categorias",
                    "sell",
                    () => {
                      setCategoriasAberto(true);
                      setMobileAberto(false);
                    },
                    { selecionado: categoriasAberto, subitem: true },
                  )}
              </Box>
            </Collapse>
          </>
        )}
        {/* abre o subpainel de convites ao lado da barra */}
        {botao("Convites", "mail", () => alternarPainel("convites"), {
          selecionado: painel === "convites",
          contagem: convitesPendentes,
        })}
        {titulo("Utilitarios")}
        {/* no celular a gaveta do menu fecha, senão cobriria a calculadora */}
        {botao(
          "Calculadora",
          "calculate",
          () => {
            alternarCalculadora();
            setMobileAberto(false);
          },
          { selecionado: calculadoraAberta },
        )}

        {botao(
          "Juros compostos",
          "trending_up",
          () => {
            alternarPainel("juros");
            setMobileAberto(false);
          },
          { selecionado: painelVisivel === "juros" },
        )}

        {/* fora das telas da conta: atalho para voltar à última conta aberta */}
        {ultimaConta && !naConta && (
          <>
            {titulo("Última acessada")}
            {compacta && (
              <Divider sx={{ my: 1, borderColor: barra.divisoria }} />
            )}
            {linkConta(ultimaConta, "history")}
          </>
        )}

        {favoritas.length > 0 && (
          <>
            {titulo("Favoritos")}
            {compacta && (
              <Divider sx={{ my: 1, borderColor: barra.divisoria }} />
            )}
            {favoritas.map((c) => linkConta(c))}
          </>
        )}

        {/* fim da barra: versão e, na tela da conta, a ação destrutiva longe das opções dela */}
        <Box sx={{ mt: "auto", pt: 1 }}>
          <Typography
            noWrap
            sx={{
              px: compacta ? 0 : 2,
              py: 0.5,
              fontSize: 11,
              color: barra.apoio,
            }}
          >
            v{__APP_VERSION__}
          </Typography>
          {botao(
            "Novidades",
            "new_releases",
            () => {
              alternarPainel("novidades");
              setNovidadesNaoVistas(false);
              salvar(CHAVE_VERSAO_VISTA, __APP_VERSION__); // sem storage, o destaque volta ao recarregar
            },
            {
              selecionado: painel === "novidades",
              destaque: novidadesNaoVistas,
            },
          )}
        </Box>
      </List>
      {/* Rodapé: cartão do usuário; ao clicar abre as opções do usuário */}
      <Box
        sx={{
          p: 1,
          bgcolor: barra.rodape,
          borderTop: `1px solid ${barra.divisoria}`,
        }}
      >
        <Tooltip
          title={
            compacta
              ? `${nomeUsuario}${user?.email ? ` · ${user.email}` : ""}`
              : ""
          }
          placement="right"
        >
          <ListItemButton
            onClick={(e) => setAncoraMenuUsuario(e.currentTarget)}
            aria-haspopup="menu"
            aria-expanded={Boolean(ancoraMenuUsuario)}
            aria-controls={ancoraMenuUsuario ? "menu-usuario" : undefined}
            aria-label="Opções do usuário"
            sx={{
              p: compacta ? 1 : 1.25,
              gap: 1.25,
              justifyContent: compacta ? "center" : "flex-start",
              // direto na barra: sem fundo próprio, só o realce ao passar o mouse
              borderRadius: 1,
              "&:hover": { bgcolor: barra.itemHover },
            }}
          >
            <Avatar
              sx={{
                bgcolor: cores.primaria.principal,
                color: COR_SOBRE_GRADIENTE,
                fontSize: 14,
                fontWeight: 700,
                width: TAMANHO_AVATAR,
                height: TAMANHO_AVATAR,
              }}
            >
              {iniciais(nomeUsuario)}
            </Avatar>
            {!compacta && (
              <>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    noWrap
                    title={nomeUsuario}
                    sx={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: barra.titulo,
                      lineHeight: 1.3,
                    }}
                  >
                    {nomeUsuario}
                  </Typography>
                  {user?.email && (
                    <Typography
                      noWrap
                      title={user.email}
                      sx={{
                        fontSize: 12,
                        color: barra.apoio,
                        lineHeight: 1.3,
                      }}
                    >
                      {user.email}
                    </Typography>
                  )}
                </Box>
                <Icon sx={{ color: barra.apoio }}>unfold_more</Icon>
              </>
            )}
          </ListItemButton>
        </Tooltip>

        <Menu
          id="menu-usuario"
          anchorEl={ancoraMenuUsuario}
          open={Boolean(ancoraMenuUsuario)}
          onClose={() => setAncoraMenuUsuario(null)}
          anchorOrigin={{
            vertical: "top",
            horizontal: compacta ? "right" : "center",
          }}
          transformOrigin={{
            vertical: "bottom",
            horizontal: compacta ? "left" : "center",
          }}
          slotProps={{ paper: { sx: { minWidth: 220, mb: 1 } } }}
        >
          <MenuItem
            selected={painel === "usuario"}
            onClick={() => {
              setAncoraMenuUsuario(null);
              alternarPainel("usuario");
            }}
          >
            <ListItemIcon>
              <Icon fontSize="small">manage_accounts</Icon>
            </ListItemIcon>
            <ListItemText>Opções de usuário</ListItemText>
          </MenuItem>
          <MenuItem
            onClick={() => {
              setAncoraMenuUsuario(null);
              onAlternarModo();
            }}
          >
            <ListItemIcon>
              <Icon fontSize="small">
                {modo === "escuro" ? "light_mode" : "dark_mode"}
              </Icon>
            </ListItemIcon>
            <ListItemText>
              {modo === "escuro" ? "Modo claro" : "Modo escuro"}
            </ListItemText>
          </MenuItem>
          <Divider />
          <MenuItem
            onClick={() => {
              setAncoraMenuUsuario(null);
              onDeslogar();
            }}
            sx={{ color: COR_PERIGO }}
          >
            <ListItemIcon sx={{ color: "inherit" }}>
              <Icon fontSize="small">logout</Icon>
            </ListItemIcon>
            <ListItemText>Deslogar</ListItemText>
          </MenuItem>
        </Menu>
      </Box>

      {confirmarSaida && (
        <MsgBox
          titulo="Sair da Conta"
          descricao="Deseja realmente sair da conta?"
          tipo="pergunta"
          aoResponder={(confirmou) => {
            if (confirmou) onSairDaConta();
            setConfirmarSaida(false);
          }}
        />
      )}
    </Box>
  );

  const largura = recolhida ? LARGURA_RECOLHIDA : LARGURA;
  const fecharPainel = () => setPainel(null);
  const configPainel = painelExibido && PAINEIS[painelExibido];
  const Conteudo = configPainel?.Conteudo;
  const paineis = (
    <PainelLateral
      aberto={painelAberto}
      onClose={fecharPainel}
      deslocamento={ehCelular ? 0 : largura}
      rotulo={configPainel?.rotulo ?? ""}
      largura={configPainel?.largura}
    >
      {/* key: trocar de painel remonta o conteúdo (cada um busca os seus dados) */}
      {Conteudo && <Conteudo key={painelExibido} onClose={fecharPainel} />}
    </PainelLateral>
  );
  // as telas da conta rebuscam categorias e movimentações em contasAlteradas
  const gavetaCategorias = contaAberta && (
    <Modal
      aberto={categoriasAberto}
      titulo="Categorias"
      onClose={() => {
        setCategoriasAberto(false);
        contasAlteradas();
      }}
    >
      <Categorias
        idConta={contaAberta.idConta}
        buscaMovimentacoes={contasAlteradas}
      />
    </Modal>
  );

  const fundoGaveta = {
    bgcolor: barra.fundo,
    backgroundImage: "none",
    // contorno marcado: separa a barra do fundo azul da área central
    borderRight: `1px solid ${barra.contorno}`,
  };

  if (ehCelular) {
    return (
      <>
        <AppBar
          position="static"
          elevation={0}
          sx={{
            ...fundoGaveta,
            color: barra.titulo, // o padrão do AppBar é branco, que some na barra clara
            borderRight: 0,
            borderBottom: fundoGaveta.borderRight,
          }}
        >
          <Toolbar
            sx={{ minHeight: `${ALTURA_TOPO_MOBILE}px !important`, gap: 1.25 }}
          >
            {logo(28)}
            <Typography
              component={RouterLink}
              to="/"
              onClick={aoNavegar}
              sx={{
                flex: 1,
                fontSize: 18,
                fontWeight: 700,
                color: "inherit",
                textDecoration: "none",
              }}
            >
              Financ Hub
            </Typography>
            <IconButton
              color="inherit"
              aria-label="Abrir menu"
              onClick={() => setMobileAberto(true)}
            >
              <Icon>menu</Icon>
            </IconButton>
          </Toolbar>
        </AppBar>
        <Drawer
          open={mobileAberto}
          onClose={() => setMobileAberto(false)}
          slotProps={{
            paper: { sx: { ...fundoGaveta, width: "85%", maxWidth: 300 } },
          }}
        >
          {conteudo}
        </Drawer>
        {paineis}
        {gavetaCategorias}
      </>
    );
  }

  return (
    // Só o fundo da barra (o paper) anima a largura, por cima da página. O espaço reservado no
    // layout muda num passo só: animar a largura dele refazia a página (e o blur do fundo) a cada
    // quadro e a animação travava. Ao recolher, libera o espaço na hora; ao expandir, só no fim (delay).
    <Box
      sx={{
        position: "relative",
        flexShrink: 0,
        width: largura,
        transition: recolhida ? "none" : "width 0s .3s",
      }}
    >
      <Drawer
        variant="permanent"
        sx={{
          width: "100%",
          height: "100%",
          "& .MuiDrawer-paper": {
            ...fundoGaveta,
            boxShadow: "4px 0 16px rgba(2, 8, 23, 0.3)",
            position: "relative",
            width: largura,
            overflowX: "hidden",
            transition: "width .3s",
          },
        }}
      >
        {conteudo}
      </Drawer>
      {/* escondido com um painel aberto: ficaria por cima dele */}
      {!painelAberto && (
        <IconButton
          size="small"
          onClick={() => setRecolhida((v) => !v)}
          aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
          title={recolhida ? "Expandir menu" : "Recolher menu"}
          sx={{
            position: "absolute",
            top: "50%",
            // acompanha a borda do paper, não a do espaço reservado (que muda num passo só)
            left: largura - 13,
            transition: "left .3s, background-color .2s",
            transform: "translateY(-50%)",
            zIndex: (t) => t.zIndex.drawer + 1,
            width: 26,
            height: 26,
            // mesmas cores da barra; destaque em azul primário, como o item ativo
            bgcolor: barra.fundo,
            border: `1px solid ${barra.divisoria}`,
            color: barra.item,
            "&:hover": {
              bgcolor: cores.primaria.principal,
              color: COR_SOBRE_GRADIENTE,
            },
          }}
        >
          <Icon sx={{ fontSize: 16 }}>
            {recolhida ? "chevron_right" : "chevron_left"}
          </Icon>
        </IconButton>
      )}
      {paineis}
      {gavetaCategorias}
    </Box>
  );
};

export default BarraLateral;
