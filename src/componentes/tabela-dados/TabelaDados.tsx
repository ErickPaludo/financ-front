import { useMemo, useState, type Key, type ReactNode } from "react";
import {
  Button,
  Checkbox,
  CircularProgress,
  Divider,
  Icon,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Popover,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
  Typography,
  useMediaQuery,
  type SxProps,
  type Theme,
} from "@mui/material";

import {
  lerPreferencias,
  moverItem,
  ordenarLinhas,
  salvarPreferencias,
  normalizarPreferencias,
  type Ordenacao,
  type PreferenciasTabela,
} from "./preferenciasTabela";
import { CONSULTA_CELULAR } from "../../estilos";
import LinhasSeparadas from "./LinhasSeparadas";
import { lerSalvo, salvar as gravar } from "../../utils/armazenamento";

export type ColunaTabela<T> = {
  titulo: string;
  chave: keyof T & string;
  // o que aparece na célula; sem ele, o valor do campo como está
  exibir?: (linha: T) => ReactNode;
  // valor usado na ordenação; sem ele, o valor do campo
  ordenarPor?: (linha: T) => unknown;
  oculta?: boolean; // começa escondida (o usuário pode mostrar pelo menu "Colunas")
  alinhar?: "right"; // ex.: valores em dinheiro
  // nas linhas separadas, colunas do mesmo grupo ficam uma abaixo da outra (no lugar da primeira)
  grupo?: string;
};

// sx somado por cima do visual padrão de cada parte
type EstilosTabela = Partial<
  Record<"barra" | "container" | "tabela" | "linhas", SxProps<Theme>>
>;

const somar = (base: SxProps<Theme>, extra?: SxProps<Theme>) =>
  [base, ...(Array.isArray(extra) ? extra : [extra])] as SxProps<Theme>;

// Checkbox em cada linha + "selecionar tudo" (as linhas da tela). Chaves de chaveLinha.
export type SelecaoTabela = {
  selecionadas: Key[];
  setSelecionadas: (chaves: Key[]) => void;
};

type PropTabelaDados<T> = {
  titulo?: string;
  linhas: T[];
  colunas: ColunaTabela<T>[];
  onClicarLinha?: (linha: T, elemento: HTMLElement) => void;
  chaveLinha?: (linha: T, indice: number) => Key;
  // com id, ordem/visibilidade/ordenação das colunas podem ser salvas no localStorage
  idPreferencias?: string;
  mensagemVazia?: string;
  carregando?: boolean; // enquanto a API não responde: bola de carregamento no lugar das linhas
  // conteúdo à esquerda dos botões de colunas (ex.: filtros)
  barra?: ReactNode;
  estilos?: EstilosTabela;
  ordenacaoPadrao?: Ordenacao;
  // mostra o botão que alterna entre a tabela e as linhas separadas (LinhasSeparadas)
  permitirLinhas?: boolean;
  soLinhas?: boolean; // sempre em linhas separadas, sem o botão de alternar
  // direção ao escolher uma coluna nova no "Ordenar por" das linhas separadas
  direcaoInicial?: "asc" | "desc";
  // botões extras da tela, no mesmo grupo dos ícones da tabela (não se separam ao quebrar a linha)
  acoes?: ReactNode;
  selecao?: SelecaoTabela;
  // botões no início de cada linha, depois da caixa de seleção (ex.: menu de 3 pontos); fora das colunas, não some nem ordena
  acoesLinha?: (linha: T) => ReactNode;
};

// Tabela com colunas reordenáveis (arrastando o cabeçalho ou pelo menu "Colunas"),
// ordenação ao clicar no cabeçalho e escolha das colunas visíveis.
// As cores vêm das variáveis --fnc-* (cores.ts, telas) para seguir o modo da tela.
function TabelaDados<T extends object>({
  titulo,
  linhas,
  colunas,
  onClicarLinha,
  chaveLinha = (_, i) => i,
  idPreferencias,
  mensagemVazia = "Nenhum dado encontrado.",
  carregando = false,
  barra,
  estilos,
  ordenacaoPadrao = null,
  permitirLinhas = false,
  soLinhas = false,
  direcaoInicial = "asc",
  acoes,
  selecao,
  acoesLinha,
}: PropTabelaDados<T>) {
  const chaves = colunas.map((c) => c.chave as string);
  const [prefs, setPrefs] = useState<PreferenciasTabela>(() => {
    const padrao = {
      ocultas: colunas.filter((c) => c.oculta).map((c) => c.chave as string),
      ordenacao: ordenacaoPadrao,
    };
    return idPreferencias
      ? lerPreferencias(idPreferencias, chaves, padrao)
      : normalizarPreferencias(null, chaves, padrao);
  });
  const [salvas, setSalvas] = useState(() => JSON.stringify(prefs));
  const [aviso, setAviso] = useState<string | null>(null);
  const [ancoraColunas, setAncoraColunas] = useState<HTMLElement | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [linhasLigadas, setLinhasLigadas] = useState(
    () => lerSalvo(`linhasSeparadas:${idPreferencias}`) === "true",
  );

  const porChave = new Map(colunas.map((c) => [c.chave as string, c]));
  const visiveis = prefs.ordem
    .filter((c) => !prefs.ocultas.includes(c))
    .map((c) => porChave.get(c)!);

  const linhasOrdenadas = useMemo(() => {
    const o = prefs.ordenacao;
    const coluna = o && colunas.find((c) => c.chave === o.chave);
    if (!o || !coluna) return linhas;
    const valor = coluna.ordenarPor ?? ((l: T) => l[coluna.chave]);
    return ordenarLinhas(linhas, valor, o.direcao);
  }, [linhas, colunas, prefs.ordenacao]);

  // seleção: só conta o que está na tela (uma linha que saiu pelo filtro não fica "marcada" escondida)
  const chavesTela = linhasOrdenadas.map(chaveLinha);
  const marcadas = selecao
    ? chavesTela.filter((c) => selecao.selecionadas.includes(c))
    : [];
  const todasMarcadas =
    chavesTela.length > 0 && marcadas.length === chavesTela.length;
  const alternarTodas = () =>
    selecao?.setSelecionadas(todasMarcadas ? [] : chavesTela);
  const alternarLinha = (chave: Key) =>
    selecao?.setSelecionadas(
      marcadas.includes(chave)
        ? marcadas.filter((c) => c !== chave)
        : [...marcadas, chave],
    );
  const colunasExtras = (selecao ? 1 : 0) + (acoesLinha ? 1 : 0);

  const alterado = JSON.stringify(prefs) !== salvas;
  // com a barra superior (celular) a tabela não cabe: força as linhas separadas (sem mudar a preferência)
  const telaEstreita = useMediaQuery(CONSULTA_CELULAR);
  const emLinhas =
    soLinhas || (permitirLinhas && (telaEstreita || linhasLigadas));

  // o formato é gravado assim que muda (não espera o "Salvar" das colunas)
  const alternarLinhas = () => {
    setLinhasLigadas(!linhasLigadas);
    if (idPreferencias)
      gravar(`linhasSeparadas:${idPreferencias}`, String(!linhasLigadas));
  };
  // colunas na ordem da tela e todas visíveis
  const colunasOriginais =
    prefs.ordem.join() === chaves.join() && prefs.ocultas.length === 0;

  const alternarOrdenacao = (chave: string) => {
    const o = prefs.ordenacao;
    const ordenacao =
      o?.chave !== chave
        ? { chave, direcao: "asc" as const }
        : o.direcao === "asc"
          ? { chave, direcao: "desc" as const }
          : null; // terceiro clique volta à ordem original
    setPrefs({ ...prefs, ordenacao });
  };

  const mover = (chave: string, para: number) =>
    setPrefs({
      ...prefs,
      ordem: moverItem(prefs.ordem, prefs.ordem.indexOf(chave), para),
    });

  const alternarVisivel = (chave: string) =>
    setPrefs({
      ...prefs,
      ocultas: prefs.ocultas.includes(chave)
        ? prefs.ocultas.filter((c) => c !== chave)
        : [...prefs.ocultas, chave],
    });

  const salvar = () => {
    if (!idPreferencias) return;
    if (salvarPreferencias(idPreferencias, prefs)) {
      setSalvas(JSON.stringify(prefs));
      setAviso("Preferências da tabela salvas");
    } else setAviso("O navegador bloqueou o salvamento");
  };

  return (
    // minHeight 0: dentro de um card de altura limitada, encolhe e a tabela rola por dentro
    <Stack
      spacing={1}
      sx={{ flex: 1, minWidth: 0, minHeight: 0, width: "100%" }}
    >
      <Stack
        direction="row"
        spacing={1}
        useFlexGap // espaço por gap: com flexWrap no estilo, a linha de baixo não herda margem
        sx={somar(
          {
            alignItems: "center",
            justifyContent: "flex-end",
            color: "var(--fnc-texto)",
          },
          estilos?.barra,
        )}
      >
        {barra}
        {titulo && (
          <Typography
            component="h2"
            sx={{ flex: 1, fontSize: 20, fontWeight: 600, color: "inherit" }}
          >
            {titulo}
          </Typography>
        )}
        {/* quebra por dentro (alinhado à direita) se não couber, em vez de vazar da barra */}
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", justifyContent: "flex-end", minWidth: 0 }}
        >
          {acoes}
          {permitirLinhas && !soLinhas && !telaEstreita && (
            <Tooltip
              title={emLinhas ? "Ver como tabela" : "Ver em linhas separadas"}
            >
              <IconButton
                color="inherit"
                aria-label={
                  emLinhas ? "Ver como tabela" : "Ver em linhas separadas"
                }
                onClick={alternarLinhas}
              >
                <Icon>{emLinhas ? "table_rows" : "view_agenda"}</Icon>
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title="Escolher e reordenar colunas">
            <IconButton
              color="inherit"
              aria-label="Colunas"
              aria-haspopup="dialog"
              onClick={(e) => setAncoraColunas(e.currentTarget)}
            >
              <Icon>tune</Icon>
            </IconButton>
          </Tooltip>
          {idPreferencias && (
            <Tooltip title="Salvar preferências da tabela">
              {/* span: o Tooltip precisa de um elemento ativo mesmo com o botão desabilitado */}
              <span>
                <IconButton
                  // primária só com alteração não salva
                  color={alterado ? "primary" : "inherit"}
                  aria-label="Salvar preferências da tabela"
                  disabled={!alterado}
                  onClick={salvar}
                  sx={{ "&.Mui-disabled": { color: "inherit", opacity: 0.4 } }}
                >
                  <Icon>save</Icon>
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Stack>
      </Stack>

      <Popover
        open={Boolean(ancoraColunas)}
        anchorEl={ancoraColunas}
        onClose={() => setAncoraColunas(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <List dense aria-label="Colunas da tabela" sx={{ minWidth: 260 }}>
          {prefs.ordem.map((chave, i) => {
            const visivel = !prefs.ocultas.includes(chave);
            const nome = porChave.get(chave)!.titulo;
            return (
              <ListItem
                key={chave}
                secondaryAction={
                  <>
                    <IconButton
                      size="small"
                      aria-label={`Mover ${nome} para cima`}
                      disabled={i === 0}
                      onClick={() => mover(chave, i - 1)}
                    >
                      <Icon fontSize="small">arrow_upward</Icon>
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label={`Mover ${nome} para baixo`}
                      disabled={i === prefs.ordem.length - 1}
                      onClick={() => mover(chave, i + 1)}
                    >
                      <Icon fontSize="small">arrow_downward</Icon>
                    </IconButton>
                  </>
                }
                sx={{ pr: 11 }}
              >
                <Checkbox
                  edge="start"
                  size="small"
                  checked={visivel}
                  // a última coluna visível não pode ser escondida
                  disabled={visivel && visiveis.length === 1}
                  onChange={() => alternarVisivel(chave)}
                  slotProps={{ input: { "aria-label": `Mostrar ${nome}` } }}
                />
                <ListItemText primary={nome} />
              </ListItem>
            );
          })}
        </List>
        <Divider />
        {/* volta as colunas para a ordem da tela e mostra todas; "Salvar" grava, como as outras mudanças */}
        <Button
          fullWidth
          startIcon={<Icon>restart_alt</Icon>}
          disabled={colunasOriginais}
          onClick={() => setPrefs({ ...prefs, ordem: chaves, ocultas: [] })}
          sx={{
            justifyContent: "flex-start",
            px: 2,
            borderRadius: 0,
            // no escuro o azul primário quase some sobre o fundo do menu: usa a cor do texto
            color: (t) =>
              t.palette.mode === "dark" ? t.palette.text.primary : undefined,
          }}
        >
          Redefinir colunas
        </Button>
      </Popover>

      {emLinhas ? (
        <LinhasSeparadas
          linhas={linhasOrdenadas}
          colunas={visiveis}
          onClicarLinha={onClicarLinha}
          acoesLinha={acoesLinha}
          chaveLinha={chaveLinha}
          mensagemVazia={mensagemVazia}
          carregando={carregando}
          sx={estilos?.linhas}
          ordenacao={prefs.ordenacao}
          ordenacaoPadrao={ordenacaoPadrao}
          setOrdenacao={(ordenacao) => setPrefs({ ...prefs, ordenacao })}
          direcaoInicial={direcaoInicial}
          selecao={
            selecao && {
              marcadas,
              todasMarcadas,
              alternarTodas,
              alternarLinha,
            }
          }
        />
      ) : (
        <TableContainer
          sx={somar(
            {
              maxHeight: 500,
              bgcolor: "var(--fnc-superficie)",
              border: "1px solid var(--fnc-borda-suave)",
              borderRadius: 1,
            },
            estilos?.container,
          )}
        >
          <Table
            stickyHeader
            sx={somar(
              {
                // largura mínima: em telas pequenas a tabela rola em vez de espremer
                minWidth: 700,
                "& .MuiTableCell-root": {
                  borderColor: "var(--fnc-borda-suave)",
                  color: "var(--fnc-texto-superficie)",
                  textAlign: "center",
                  fontSize: 13,
                  whiteSpace: "nowrap",
                },
                "& .MuiTableCell-alignRight": { textAlign: "right" },
                // conteúdo em Stack (flex) ignora o textAlign: alinha igual ao cabeçalho
                "& .MuiTableBody-root .MuiTableCell-root > .MuiStack-root": {
                  justifyContent: "center",
                },
                "& .MuiTableBody-root .MuiTableCell-alignRight > .MuiStack-root":
                  {
                    justifyContent: "flex-end",
                  },
                // a seta de ordenação fica fora do fluxo, senão o título centralizado
                // desloca para a esquerda pelo espaço reservado a ela
                "& .MuiTableHead-root .MuiTableCell-root:not(.MuiTableCell-alignRight) .MuiTableSortLabel-root":
                  { position: "relative" },
                "& .MuiTableHead-root .MuiTableCell-root:not(.MuiTableCell-alignRight) .MuiTableSortLabel-icon":
                  { position: "absolute", left: "100%" },
                "& .MuiTableHead-root .MuiTableCell-root": {
                  bgcolor: "var(--fnc-cabecalho)",
                  color: "var(--fnc-apagado)",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  cursor: "grab",
                },
                // o TableSortLabel usa as cores do tema; aqui segue a do cabeçalho
                "& .MuiTableSortLabel-root, & .MuiTableSortLabel-root:hover, & .MuiTableSortLabel-root.Mui-active, & .MuiTableSortLabel-root.Mui-active .MuiTableSortLabel-icon":
                  { color: "inherit" },
              },
              estilos?.tabela,
            )}
          >
            <TableHead>
              <TableRow>
                {selecao && (
                  <TableCell padding="checkbox" sx={{ cursor: "default" }}>
                    <Checkbox
                      size="small"
                      checked={todasMarcadas}
                      indeterminate={marcadas.length > 0 && !todasMarcadas}
                      disabled={chavesTela.length === 0}
                      onChange={alternarTodas}
                      sx={{ color: "inherit" }}
                      slotProps={{ input: { "aria-label": "Selecionar tudo" } }}
                    />
                  </TableCell>
                )}
                {acoesLinha && (
                  <TableCell
                    padding="checkbox"
                    aria-label="Ações"
                    sx={{ cursor: "default" }}
                  />
                )}
                {visiveis.map((coluna) => {
                  const o = prefs.ordenacao;
                  const ativa = o?.chave === coluna.chave;
                  return (
                    <TableCell
                      key={coluna.chave}
                      align={coluna.alinhar}
                      draggable
                      sortDirection={ativa ? o!.direcao : false}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        setArrastando(coluna.chave);
                      }}
                      onDragOver={(e) => arrastando && e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (arrastando)
                          mover(arrastando, prefs.ordem.indexOf(coluna.chave));
                        setArrastando(null);
                      }}
                      onDragEnd={() => setArrastando(null)}
                      sx={{
                        opacity: arrastando === coluna.chave ? 0.5 : 1,
                      }}
                    >
                      <TableSortLabel
                        active={ativa}
                        direction={ativa ? o!.direcao : "asc"}
                        onClick={() => alternarOrdenacao(coluna.chave)}
                      >
                        {coluna.titulo}
                      </TableSortLabel>
                    </TableCell>
                  );
                })}
              </TableRow>
            </TableHead>
            <TableBody className="surgir-filhos">
              {!carregando &&
                linhasOrdenadas.map((linha, indice) => (
                  <TableRow
                    key={chaveLinha(linha, indice)}
                    hover={Boolean(onClicarLinha)}
                    onClick={
                      onClicarLinha &&
                      ((e: React.MouseEvent<HTMLElement>) =>
                        onClicarLinha(linha, e.currentTarget))
                    }
                    sx={{
                      cursor: onClicarLinha ? "pointer" : undefined,
                      "&.MuiTableRow-hover:hover": {
                        bgcolor: "var(--fnc-linha-hover)",
                      },
                      "&:last-child td": { borderBottom: 0 },
                    }}
                  >
                    {selecao && (
                      // o clique na caixa não abre a linha
                      <TableCell
                        padding="checkbox"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          size="small"
                          checked={marcadas.includes(chaveLinha(linha, indice))}
                          onChange={() =>
                            alternarLinha(chaveLinha(linha, indice))
                          }
                          sx={{ color: "inherit" }}
                          slotProps={{
                            input: { "aria-label": "Selecionar linha" },
                          }}
                        />
                      </TableCell>
                    )}
                    {acoesLinha && (
                      <TableCell
                        padding="checkbox"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {acoesLinha(linha)}
                      </TableCell>
                    )}
                    {visiveis.map((coluna) => (
                      <TableCell key={coluna.chave} align={coluna.alinhar}>
                        {coluna.exibir
                          ? coluna.exibir(linha)
                          : (linha[coluna.chave] as ReactNode)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              {carregando && (
                <TableRow>
                  <TableCell
                    colSpan={visiveis.length + colunasExtras}
                    sx={{ py: 4 }}
                  >
                    <CircularProgress
                      size={32}
                      aria-label="Carregando dados da tabela"
                      sx={{ display: "block", mx: "auto", color: "inherit" }}
                    />
                  </TableCell>
                </TableRow>
              )}
              {!carregando && linhas.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={visiveis.length + colunasExtras}
                    sx={{ py: 4 }}
                  >
                    {mensagemVazia}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Snackbar
        open={Boolean(aviso)}
        autoHideDuration={3000}
        onClose={() => setAviso(null)}
        message={aviso}
      />
    </Stack>
  );
}

export default TabelaDados;
