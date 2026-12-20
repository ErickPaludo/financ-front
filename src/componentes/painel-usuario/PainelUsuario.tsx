import { useContext, useState, type ReactNode } from "react";
import dayjs from "dayjs";
import {
  Alert,
  Box,
  Button,
  Collapse,
  Icon,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Switch,
} from "@mui/material";

import Conecta from "../../services/api/apiConnect";
import { AuthContext } from "../../contexts/AuthContext";
import { useEncerrarSessao } from "../../hooks/useEncerrarSessao";
import { useEnvioFormulario } from "../../hooks/useEnvioFormulario";
import { useCoresBarra } from "../../hooks/useCoresBarra";
import { useExperimentais } from "../../hooks/useExperimentais";
import CampoTexto from "../../props/campo-texto/CampoTexto";
import { validarConfirmacaoSenha } from "../../props/campo-texto/validacoes";
import { iniciais } from "../../utils/formatacao";
import { baixarArquivo } from "../../utils/download";
import {
  gravacoesDaImportacao,
  lerArquivo,
  montarArquivo,
  quantidadeCenarios,
} from "./arquivoCenarios";
import { CabecalhoPainel } from "../painel-lateral/PainelLateral";
import TituloSecao from "../titulo-secao/TituloSecao";
import BotaoEnviar from "../../props/botao-enviar/BotaoEnviar";

const validarSenhaAtual = (senha: string) =>
  senha.trim() ? null : "Informe a senha atual.";

const validarSenhaNova = (senha: string) =>
  !senha.trim()
    ? "Informe a nova senha."
    : senha.length < 6
      ? "A nova senha deve ter pelo menos 6 caracteres."
      : null;

// opção expandida (uma por vez); novas opções entram aqui e num tópico abaixo
type Opcao = "senha" | "cenarios";

// Conteúdo do painel lateral de opções do usuário logado, separadas por tópico.
// Ao fechar o painel o conteúdo desmonta: opções recolhidas e campos de senha vazios.
const PainelUsuario: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { user } = useContext(AuthContext);
  const nome = user?.nomeCompleto || "Usuário";
  const [expandida, setExpandida] = useState<Opcao | null>(null);
  const { ativas: experimentais } = useExperimentais();
  const alternar = (opcao: Opcao) =>
    setExpandida((atual) => (atual === opcao ? null : opcao));

  return (
    <>
      <CabecalhoPainel
        avatar={iniciais(nome)}
        titulo={nome}
        subtitulo={user?.email}
        onClose={onClose}
      />

      <Box
        className="surgir-filhos"
        sx={{ flex: 1, overflowY: "auto", px: 1, py: 1.5 }}
      >
        <Topico titulo="Segurança">
          <OpcaoExpansivel
            icone="lock"
            titulo="Alterar senha"
            descricao="Você será deslogado depois da alteração"
            expandida={expandida === "senha"}
            onAlternar={() => alternar("senha")}
          >
            <FormularioSenha />
          </OpcaoExpansivel>
        </Topico>

        <Topico titulo="Experimental">
          <OpcaoExperimentais />
          {experimentais && (
            <OpcaoExpansivel
              icone="import_export"
              titulo="Exportar e importar cenários"
              descricao="Cenários de Juros compostos e do Dashboard, num arquivo JSON"
              expandida={expandida === "cenarios"}
              onAlternar={() => alternar("cenarios")}
            >
              <ArquivoCenarios />
            </OpcaoExpansivel>
          )}
        </Topico>
      </Box>
    </>
  );
};

// Grupo de opções com o título em caixa alta, como as seções do menu da barra lateral.
const Topico: React.FC<{ titulo: string; children: ReactNode }> = ({
  titulo,
  children,
}) => {
  const barra = useCoresBarra();
  return (
    <List
      disablePadding
      aria-label={titulo}
      subheader={
        <TituloSecao component="li" cor={barra.apoio}>
          {titulo}
        </TituloSecao>
      }
      sx={{ mb: 1.5 }}
    >
      {children}
    </List>
  );
};

type PropOpcaoExpansivel = {
  icone: string; // Material Icons
  titulo: string;
  descricao?: string;
  expandida: boolean;
  onAlternar: () => void;
  children: ReactNode; // o que aparece ao expandir (ex.: formulário)
};

// Linha de uma opção; clicar expande o conteúdo logo abaixo.
const OpcaoExpansivel: React.FC<PropOpcaoExpansivel> = ({
  icone,
  titulo,
  descricao,
  expandida,
  onAlternar,
  children,
}) => {
  const barra = useCoresBarra();
  return (
    <>
      <ListItemButton
        onClick={onAlternar}
        aria-expanded={expandida}
        sx={{
          borderRadius: 1,
          color: barra.item,
          bgcolor: expandida ? barra.itemHover : undefined,
          "&:hover": { bgcolor: barra.itemHover, color: barra.itemHoverTexto },
        }}
      >
        <ListItemIcon sx={{ minWidth: 0, mr: 1.5, color: "inherit" }}>
          <Icon>{icone}</Icon>
        </ListItemIcon>
        <ListItemText
          primary={titulo}
          secondary={descricao}
          slotProps={{
            primary: { sx: { fontSize: 14, fontWeight: 600 } },
            secondary: { sx: { fontSize: 12, color: barra.apoio } },
          }}
        />
        <Icon sx={{ color: barra.apoio }}>
          {expandida ? "expand_less" : "expand_more"}
        </Icon>
      </ListItemButton>
      <Collapse in={expandida} unmountOnExit>
        <Box sx={{ px: 1, pt: 1.5, pb: 1 }}>{children}</Box>
      </Collapse>
    </>
  );
};

// Liga/desliga as funções em teste (hoje: Importar CSV, Exportar e o assistente Wall).
const OpcaoExperimentais: React.FC = () => {
  const barra = useCoresBarra();
  const { ativas, alternarExperimentais } = useExperimentais();
  return (
    <ListItemButton
      onClick={alternarExperimentais}
      role="switch"
      aria-checked={ativas}
      sx={{
        borderRadius: 1,
        color: barra.item,
        "&:hover": { bgcolor: barra.itemHover, color: barra.itemHoverTexto },
      }}
    >
      <ListItemIcon sx={{ minWidth: 0, mr: 1.5, color: "inherit" }}>
        <Icon>science</Icon>
      </ListItemIcon>
      <ListItemText
        primary="Funções experimentais"
        secondary="Importar CSV, exportar em CSV ou PDF, exportar e importar cenários e o assistente Wall. Podem mudar ou ter erros"
        slotProps={{
          primary: { sx: { fontSize: 14, fontWeight: 600 } },
          secondary: { sx: { fontSize: 12, color: barra.apoio } },
        }}
      />
      {/* o clique é da linha inteira; o Switch só mostra o estado */}
      <Switch
        checked={ativas}
        tabIndex={-1}
        size="small"
        slotProps={{ input: { "aria-hidden": true } }}
        sx={{ pointerEvents: "none" }}
      />
    </ListItemButton>
  );
};

// Lê os pares chave/valor do localStorage (bloqueado: nada)
const lerStorage = () => {
  const salvos: Record<string, string | null> = {};
  try {
    for (const chave of Object.keys(localStorage))
      salvos[chave] = localStorage.getItem(chave);
  } catch {
    // aba anônima com storage bloqueado
  }
  return salvos;
};

// Exportar os cenários salvos num JSON e importar de volta (junta aos atuais; mesmo nome substitui).
const ArquivoCenarios: React.FC = () => {
  const [resultado, setResultado] = useState<{
    tipo: "success" | "error" | "info";
    texto: string;
  } | null>(null);

  const exportar = () => {
    const arquivo = montarArquivo(lerStorage());
    const total = quantidadeCenarios(arquivo);
    if (!total)
      return setResultado({
        tipo: "info",
        texto: "Nenhum cenário salvo para exportar.",
      });
    baixarArquivo(
      new Blob([JSON.stringify(arquivo, null, 2)], {
        type: "application/json",
      }),
      `cenarios financ ${dayjs().format("YYYY-MM-DD")}.json`,
    );
    setResultado({
      tipo: "success",
      texto: `${total} ${total === 1 ? "cenário exportado" : "cenários exportados"}.`,
    });
  };

  const importar = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    const lido = lerArquivo(await arquivo.text());
    if (typeof lido === "string")
      return setResultado({ tipo: "error", texto: lido });
    const total = quantidadeCenarios(lido);
    if (!total)
      return setResultado({
        tipo: "info",
        texto: "O arquivo não tem nenhum cenário válido.",
      });
    try {
      for (const [chave, valor] of gravacoesDaImportacao(lido, lerStorage()))
        localStorage.setItem(chave, valor);
    } catch {
      return setResultado({
        tipo: "error",
        texto:
          "Não foi possível salvar no navegador (armazenamento bloqueado ou cheio).",
      });
    }
    setResultado({
      tipo: "success",
      texto: `${total} ${total === 1 ? "cenário importado" : "cenários importados"}. Os de mesmo nome foram substituídos. Os do Dashboard aparecem ao abrir a conta deles.`,
    });
  };

  return (
    <Stack spacing={1.5}>
      <Button
        variant="contained"
        startIcon={<Icon>download</Icon>}
        onClick={exportar}
      >
        Exportar cenários
      </Button>
      <Button
        component="label"
        variant="outlined"
        startIcon={<Icon>upload_file</Icon>}
      >
        Importar cenários
        <input
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            importar(e.target.files?.[0]);
            e.target.value = ""; // escolher o mesmo arquivo de novo também dispara
          }}
        />
      </Button>
      {resultado && <Alert severity={resultado.tipo}>{resultado.texto}</Alert>}
    </Stack>
  );
};

// Alterar a senha; depois de alterar, a sessão é encerrada e volta ao login.
const FormularioSenha: React.FC = () => {
  const encerrarSessao = useEncerrarSessao();

  const [senhaAntiga, setSenhaAntiga] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [sucesso, setSucesso] = useState(false);

  const validarConfirmacao = (confirmacao: string) =>
    confirmacao.trim()
      ? validarConfirmacaoSenha(senhaNova)(confirmacao)
      : "Confirme a nova senha.";

  const alterarSenha = async () => {
    // os erros aparecem nos próprios campos
    if (
      validarSenhaAtual(senhaAntiga) ||
      validarSenhaNova(senhaNova) ||
      validarConfirmacao(confirmarSenha)
    )
      return;

    const resposta = await Conecta<null>("/Usuarios/alterar_senha", "POST", {
      senhaAntiga,
      senhaNova,
    });
    if (!resposta.sucesso) return resposta.erro ?? "Erro ao alterar senha.";

    // a senha mudou: a sessão atual é encerrada
    setSucesso(true);
    await encerrarSessao();
  };

  const envio = useEnvioFormulario(alterarSenha);

  return (
    <Stack component="form" onSubmit={envio.enviar} noValidate spacing={2}>
      {/* o CampoTexto de senha já tem o botão de mostrar/ocultar */}
      <CampoTexto
        label="Senha atual"
        valor={senhaAntiga}
        setValor={setSenhaAntiga}
        type="password"
        autoComplete="current-password"
        placeholder="Digite sua senha atual"
        validar={validarSenhaAtual}
        mostrarErro={envio.tentouEnviar}
      />
      <CampoTexto
        label="Nova senha"
        valor={senhaNova}
        setValor={setSenhaNova}
        type="password"
        autoComplete="new-password"
        placeholder="Digite a nova senha"
        validar={validarSenhaNova}
        mostrarErro={envio.tentouEnviar}
      />
      <CampoTexto
        label="Confirmar nova senha"
        valor={confirmarSenha}
        setValor={setConfirmarSenha}
        type="password"
        autoComplete="new-password"
        placeholder="Confirme a nova senha"
        validar={validarConfirmacao}
        mostrarErro={envio.tentouEnviar}
      />

      {envio.erro && <Alert severity="error">{envio.erro}</Alert>}
      {sucesso && (
        <Alert severity="success">Senha alterada! Redirecionando...</Alert>
      )}

      <BotaoEnviar
        enviando={envio.enviando}
        startIcon={<Icon>key</Icon>}
        rotulo="Alterar senha"
        rotuloEnviando="Salvando..."
      />
    </Stack>
  );
};

export default PainelUsuario;
