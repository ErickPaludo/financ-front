import { useContext, useEffect, useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import {
  AppBar,
  Box,
  ButtonBase,
  Collapse,
  Divider,
  Drawer,
  Icon,
  IconButton,
  List,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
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
import { useUltimaConta } from "../../hooks/useUltimaConta";
import { useCalculadora } from "../../hooks/useCalculadora";
import { useAssistenteWall } from "../../hooks/useAssistenteWall";
import IconeWall from "../assistente-wall/IconeWall";
import { useExperimentais } from "../../hooks/useExperimentais";
import type { ModoCor } from "../../tema";
import { useCoresBarra } from "../../hooks/useCoresBarra";
import ItemBarra, { type OpcoesItemBarra } from "./item-barra/ItemBarra";
import LogoBarra from "./logo-barra/LogoBarra";
import CartaoUsuario from "./cartao-usuario/CartaoUsuario";
import { COR_SOBRE_GRADIENTE, TAMANHO_AVATAR } from "./constantesBarra";
import { ehTelaDaConta } from "../../utils/rotas";
import { lerSalvo, salvar } from "../../utils/armazenamento";

const LARGURA = 260;
// recolhida, o nome fica abaixo do ícone (pedido do usuário): 76px para caber "Calculadora"
const LARGURA_RECOLHIDA = 76;
const ALTURA_TOPO_MOBILE = 60; // .pagina-central desconta essa altura no celular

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
  const { pathname: rotaAtual, search: filtrosUrl } = useLocation();
  // no modo claro a barra é branca em todas as telas; só mudam as cores
  const barra = useCoresBarra();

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
    icone: React.ReactNode,
    onClick: () => void,
    opcoes: OpcoesItemBarra = {},
  ) => (
    <ItemBarra
      key={texto}
      texto={texto}
      icone={icone}
      onClick={onClick}
      compacta={compacta}
      {...opcoes}
    />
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
        <LogoBarra modo={modo} tamanho={TAMANHO_AVATAR} />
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
                    "Ei Wall!",
                    <IconeWall tamanho={18} />,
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
      <CartaoUsuario
        compacta={compacta}
        modo={modo}
        opcoesAbertas={painel === "usuario"}
        aoAbrirOpcoes={() => alternarPainel("usuario")}
        aoAlternarModo={onAlternarModo}
        aoDeslogar={onDeslogar}
      />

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
            <LogoBarra modo={modo} tamanho={28} />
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
              bgcolor: "primary.main",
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
