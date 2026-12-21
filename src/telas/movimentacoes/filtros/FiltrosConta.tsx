import { useRef, useState, type ReactNode } from "react";
import {
  Box,
  Button,
  Chip,
  Divider,
  Icon,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import type { Categoria } from "../../../models/categorias/Categoria";
import Modal from "../../../componentes/modal/Modal";
import CheckBoxList from "../../../props/check-box-list/CheckBoxList";
import InputSelect from "../../../props/input-select/InputSelect";
import { estiloBotaoSecundario } from "../../../estilos";
import { formatarData, periodoDoMes } from "../../../utils/formatacao";
import FiltroPeriodo from "../filtro-periodo/FiltroPeriodo";
import {
  atalhosPeriodo,
  mesmoPeriodo,
  moverPeriodo,
} from "../filtro-periodo/periodo";
import {
  OPCOES_STATUS,
  OPCOES_TIPO,
  type FiltrosMovimentacao,
} from "../filtrosUrl";
import CampoBusca from "../../../props/campo-texto/CampoBusca";
import AtalhoCategorias from "./atalho-categorias/AtalhoCategorias";
import { ESTADOS_CATEGORIA } from "./atalho-categorias/estadosCategoria";
import LinhaChips from "./linha-chips/LinhaChips";

const SEM_CATEGORIA: Categoria = {
  idCategoria: 0,
  nome: "Sem categoria",
  cor: "",
};

// estados do chip de atalho de uma categoria ignorável (Dashboard)
const ESTADOS_ATALHO = [
  {
    valor: "aparece",
    icone: "visibility",
    rotulo: "Mostrar",
    descricao: "A categoria conta normalmente",
  },
  {
    valor: "ignorada",
    icone: ESTADOS_CATEGORIA.ignorar.icone,
    rotulo: ESTADOS_CATEGORIA.ignorar.rotulo,
    descricao: ESTADOS_CATEGORIA.ignorar.descricao,
  },
  {
    valor: "bloqueada",
    icone: ESTADOS_CATEGORIA.bloquear.icone,
    rotulo: ESTADOS_CATEGORIA.bloquear.rotulo,
    descricao: ESTADOS_CATEGORIA.bloquear.descricao,
  },
] as const;

type PropFiltrosConta = {
  categorias: Categoria[];
  filtros: FiltrosMovimentacao;
  alterarFiltros: (mudanca: Partial<FiltrosMovimentacao>) => void;
  // busca por texto (só na tela, a API não filtra texto); sem setBusca o campo não aparece
  busca?: string;
  setBusca?: (busca: string) => void;
  // categorias ignoradas (vale na hora, sem ir à API); sem setIgnoradas o campo não aparece
  ignoradas?: number[];
  setIgnoradas?: (ids: number[]) => void;
  // com o setter, as ignoradas viram atalhos na barra: o clique liga/desliga e o chip fica;
  // o X tira o atalho (pedido do usuário)
  atalhosIgnoradas?: number[];
  setAtalhosIgnoradas?: (ids: number[]) => void;
  // ignoradas que escondem a transação toda, mesmo com outras categorias; sem o setter a opção
  // não aparece (só o Dashboard; pedido do usuário)
  inteiras?: number[];
  setInteiras?: (ids: number[]) => void;
  rodape?: ReactNode; // fim do painel, depois de um Divider (ex.: "Ver detalhes" e botões da tela)
};

// filtros que valem só na tela, na hora (não vão para a URL nem para a API)
type FiltrosLocais = Pick<
  PropFiltrosConta,
  "busca" | "setBusca" | "ignoradas" | "setIgnoradas"
>;

type FiltroAplicado = {
  chave: string;
  rotulo: string;
  limpar?: () => void; // sem ele, é o valor padrão (só informa)
};

const filtrosAplicados = (
  filtros: FiltrosMovimentacao,
  alterarFiltros: (mudanca: Partial<FiltrosMovimentacao>) => void,
  itensCategoria: Categoria[],
  { busca = "", setBusca, ignoradas = [], setIgnoradas }: FiltrosLocais,
): FiltroAplicado[] => {
  const nomeCategoria = (id: number) =>
    itensCategoria.find((c) => c.idCategoria === id)?.nome ?? `Categoria ${id}`;
  const padrao = periodoDoMes();
  const periodo = { inicio: filtros.inicio, fim: filtros.fim };
  const atalho = atalhosPeriodo().find((a) => mesmoPeriodo(a.periodo, periodo));
  const rotuloOpcao = (opcoes: typeof OPCOES_STATUS, valor: string) =>
    opcoes.find((o) => o.valor === valor)?.rotulo ?? valor;

  return [
    {
      chave: "periodo",
      rotulo:
        atalho?.rotulo ??
        `${formatarData(filtros.inicio)} – ${formatarData(filtros.fim)}`,
      limpar: mesmoPeriodo(periodo, padrao)
        ? undefined
        : () => alterarFiltros(padrao),
    },
    ...(busca.trim()
      ? [
          {
            chave: "busca",
            rotulo: `Busca: ${busca.trim()}`,
            limpar: () => setBusca?.(""),
          },
        ]
      : []),
    ...filtros.categorias.map((id) => ({
      chave: `categoria-${id}`,
      rotulo: nomeCategoria(id),
      limpar: () =>
        alterarFiltros({
          categorias: filtros.categorias.filter((c) => c !== id),
        }),
    })),
    ...ignoradas.map((id) => ({
      chave: `ignorada-${id}`,
      rotulo: `Ignorando: ${nomeCategoria(id)}`,
      limpar: () => setIgnoradas?.(ignoradas.filter((i) => i !== id)),
    })),
    ...(filtros.status !== "todas"
      ? [
          {
            chave: "status",
            rotulo: `Status: ${rotuloOpcao(OPCOES_STATUS, filtros.status)}`,
            limpar: () => alterarFiltros({ status: "todas" }),
          },
        ]
      : []),
    ...(filtros.tipo !== "todas"
      ? [
          {
            chave: "tipo",
            rotulo: `Tipo: ${rotuloOpcao(OPCOES_TIPO, filtros.tipo)}`,
            limpar: () => alterarFiltros({ tipo: "todas" }),
          },
        ]
      : []),
  ];
};

const chips = (lista: FiltroAplicado[]) =>
  lista.map((f) => (
    <Chip
      key={f.chave}
      label={f.rotulo}
      size="small"
      onDelete={f.limpar} // pelo teclado: foco no chip + Delete/Backspace
      title={f.rotulo} // texto inteiro quando o chip corta com "…"
      sx={{ maxWidth: "100%" }}
    />
  ));

const SETAS = [
  { direcao: -1, rotulo: "Período anterior", icone: "chevron_left" },
  { direcao: 1, rotulo: "Próximo período", icone: "chevron_right" },
] as const;

// Filtros das telas da conta (transações e dashboard): na barra, o botão "Filtros" e os chips
// dos filtros aplicados (o X remove na hora); o botão abre o painel na gaveta Modal.
const FiltrosConta: React.FC<PropFiltrosConta> = ({
  categorias,
  filtros,
  alterarFiltros,
  rodape,
  ...locais
}) => {
  const [aberto, setAberto] = useState(false);
  const atalhoCategorias = useRef<{ abrir: (ancora: HTMLElement) => void }>(
    null,
  );
  // menu do chip de atalho: escolher o estado da categoria (pedido do usuário: o ciclo de cliques
  // passava de bloqueada para "aparece" e o cenário salvo perdia a categoria)
  const [menuAtalho, setMenuAtalho] = useState<{
    ancora: HTMLElement;
    id: number;
  } | null>(null);
  const itensCategoria = [SEM_CATEGORIA, ...categorias];
  const {
    ignoradas = [],
    setIgnoradas,
    atalhosIgnoradas = [],
    setAtalhosIgnoradas,
    inteiras = [],
    setInteiras,
  } = locais;
  const comAtalhos = !!setIgnoradas && !!setAtalhosIgnoradas;
  // com atalhos, os chips das ignoradas saem da lista comum e vão para os atalhos
  const aplicados = filtrosAplicados(
    filtros,
    alterarFiltros,
    itensCategoria,
    comAtalhos ? { ...locais, ignoradas: [] } : locais,
  );
  const ativos =
    aplicados.filter((f) => f.limpar).length +
    (comAtalhos ? ignoradas.length : 0);
  // as ignoradas salvas antes dos atalhos também aparecem
  const atalhos = [...new Set([...atalhosIgnoradas, ...ignoradas])];
  // desmarcar no painel (ou "Limpar tudo") tira também o atalho; só o clique no chip o mantém
  // (relato do usuário: desmarcou todas e os chips continuavam na barra)
  const setIgnoradasPainel =
    comAtalhos && setIgnoradas
      ? (ids: number[]) => {
          const removidas = ignoradas.filter((i) => !ids.includes(i));
          setIgnoradas(ids);
          setAtalhosIgnoradas(
            [...new Set([...atalhos, ...ids])].filter(
              (i) => !removidas.includes(i),
            ),
          );
        }
      : setIgnoradas;
  const nomeCategoria = (id: number) =>
    itensCategoria.find((c) => c.idCategoria === id)?.nome ?? `Categoria ${id}`;

  return (
    <>
      <Stack
        direction="row"
        // base de 240px: sem esse espaço (celular), os botões ao lado descem para a linha de
        // baixo em vez de espremer o "Filtros" e empurrar os chips para baixo dele
        sx={{
          flex: "1 1 240px",
          minWidth: 0,
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1,
        }}
      >
        <Button
          startIcon={<Icon>filter_list</Icon>}
          aria-haspopup="dialog"
          onClick={() => setAberto(true)}
          // altura fixa: o texto não pode quebrar nem o botão encolher (no celular vazava)
          sx={{
            ...estiloBotaoSecundario,
            height: 36,
            px: 2,
            flexShrink: 0,
            whiteSpace: "nowrap",
          }}
        >
          Filtros{ativos > 0 && ` (${ativos})`}
        </Button>
        {/* mesmas setas do painel, mas valem na hora (sem "Pesquisar") */}
        <Stack direction="row" sx={{ flexShrink: 0 }}>
          {SETAS.map(({ direcao, rotulo, icone }) => (
            <Tooltip key={direcao} title={rotulo}>
              <IconButton
                aria-label={rotulo}
                onClick={() =>
                  alterarFiltros(
                    moverPeriodo(
                      { inicio: filtros.inicio, fim: filtros.fim },
                      direcao,
                    ),
                  )
                }
              >
                <Icon>{icone}</Icon>
              </IconButton>
            </Tooltip>
          ))}
        </Stack>
        <AtalhoCategorias
          ref={atalhoCategorias}
          itens={itensCategoria}
          selecao={{
            categorias: filtros.categorias,
            ignoradas,
            inteiras,
          }}
          setCategorias={(categorias) => alterarFiltros({ categorias })}
          setIgnoradas={setIgnoradasPainel}
          setInteiras={locais.setInteiras}
        />
        <LinhaChips
          verTodos={(ancora) => atalhoCategorias.current?.abrir(ancora)}
        >
          {chips(aplicados)}
          {comAtalhos &&
            atalhos.map((id) => {
              // ignorada = desabilitada: apagada e riscada; sem `disabled` do MUI, que bloquearia o clique.
              // O clique abre o menu dos estados: olho = aparece, olho riscado = só a categoria some,
              // bloqueado = some a transação inteira (pedido do usuário)
              const ativo = ignoradas.includes(id);
              const inteira = ativo && inteiras.includes(id);
              const nome = nomeCategoria(id);
              return (
                <Chip
                  key={`atalho-ignorada-${id}`}
                  label={nome}
                  title={`${nome}: ${
                    inteira
                      ? "bloqueada, nenhuma transação com ela aparece, mesmo com outras categorias"
                      : ativo
                        ? "oculta, a transação aparece só nas outras categorias dela"
                        : "aparece"
                  }. Clique para mudar.`}
                  aria-label={`${nome}${inteira ? " (bloqueada)" : ativo ? " (oculta)" : ""}`}
                  size="small"
                  icon={
                    <Icon>
                      {inteira
                        ? "block"
                        : ativo
                          ? "visibility_off"
                          : "visibility"}
                    </Icon>
                  }
                  aria-haspopup="menu"
                  onClick={(e) =>
                    setMenuAtalho({ ancora: e.currentTarget, id })
                  }
                  onDelete={() => {
                    if (ativo) setIgnoradas(ignoradas.filter((i) => i !== id));
                    setAtalhosIgnoradas(atalhos.filter((i) => i !== id));
                  }}
                  sx={{
                    maxWidth: "100%",
                    ...(ativo && {
                      opacity: 0.5,
                      "& .MuiChip-label": { textDecoration: "line-through" },
                    }),
                  }}
                />
              );
            })}
        </LinhaChips>
      </Stack>

      {menuAtalho && (
        <Menu
          open
          anchorEl={menuAtalho.ancora}
          onClose={() => setMenuAtalho(null)}
        >
          {ESTADOS_ATALHO.filter(
            (e) => e.valor !== "bloqueada" || setInteiras,
          ).map((estado) => {
            const { id } = menuAtalho;
            const atual = !ignoradas.includes(id)
              ? "aparece"
              : inteiras.includes(id)
                ? "bloqueada"
                : "ignorada";
            return (
              <MenuItem
                key={estado.valor}
                selected={estado.valor === atual}
                onClick={() => {
                  setMenuAtalho(null);
                  if (estado.valor === atual) return;
                  const sem = ignoradas.filter((i) => i !== id);
                  if (estado.valor === "aparece") return setIgnoradas?.(sem);
                  // a ordem importa: o setIgnoradas do Dashboard também grava as inteiras
                  if (atual === "aparece") setIgnoradas?.([...ignoradas, id]);
                  setInteiras?.(
                    estado.valor === "bloqueada"
                      ? [...inteiras, id]
                      : inteiras.filter((i) => i !== id),
                  );
                }}
              >
                <ListItemIcon>
                  <Icon>{estado.icone}</Icon>
                </ListItemIcon>
                <ListItemText
                  primary={estado.rotulo}
                  secondary={estado.descricao}
                />
              </MenuItem>
            );
          })}
        </Menu>
      )}

      <Modal
        aberto={aberto}
        onClose={() => setAberto(false)}
        titulo="Filtros"
        comCalculadora
      >
        <PainelFiltros
          itensCategoria={itensCategoria}
          filtros={filtros}
          {...locais}
          setIgnoradas={setIgnoradasPainel}
          // "Limpar tudo" tira também os atalhos de ignoradas da barra, inclusive os já
          // desligados (relato do usuário: os que vieram de um cenário continuavam na barra)
          atalhosParaLimpar={comAtalhos ? atalhos.length : 0}
          limparAtalhos={() => setAtalhosIgnoradas?.([])}
          rodape={rodape}
          onPesquisar={(rascunho) => {
            // sem mudança, não busca de novo
            if (JSON.stringify(rascunho) !== JSON.stringify(filtros))
              alterarFiltros(rascunho);
            setAberto(false);
          }}
        />
      </Modal>
    </>
  );
};

type PropPainelFiltros = Omit<
  PropFiltrosConta,
  "categorias" | "alterarFiltros"
> & {
  itensCategoria: Categoria[];
  onPesquisar: (rascunho: FiltrosMovimentacao) => void;
  atalhosParaLimpar?: number; // atalhos de ignoradas na barra (só o Dashboard tem)
  limparAtalhos?: () => void;
};

// Conteúdo da gaveta: edita um rascunho, e só "Pesquisar" aplica (uma busca na API, em vez de
// uma a cada seta ou data). Busca por texto e categorias ignoradas valem na hora: só na tela, sem ir à API.
// A gaveta remonta o conteúdo a cada abertura, então o rascunho sempre começa nos filtros atuais.
const PainelFiltros: React.FC<PropPainelFiltros> = ({
  itensCategoria,
  filtros: filtrosAtuais,
  rodape,
  onPesquisar,
  atalhosParaLimpar = 0,
  limparAtalhos,
  ...locais
}) => {
  const {
    busca = "",
    setBusca,
    ignoradas = [],
    setIgnoradas,
    inteiras = [],
    setInteiras,
  } = locais;
  const [filtros, setFiltros] = useState(filtrosAtuais);
  const alterarFiltros = (mudanca: Partial<FiltrosMovimentacao>) =>
    setFiltros((atual) => ({ ...atual, ...mudanca }));
  const padrao = periodoDoMes();
  const ativos = filtrosAplicados(
    filtros,
    alterarFiltros,
    itensCategoria,
    locais,
  ).filter((f) => f.limpar);
  const qtdCategorias = filtros.categorias.length;

  const limparTudo = () => {
    alterarFiltros({
      ...padrao,
      categorias: [],
      status: "todas",
      tipo: "todas",
    });
    setBusca?.("");
    setIgnoradas?.([]);
    limparAtalhos?.(); // depois: o setIgnoradas também mexe nos atalhos
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
          {ativos.length === 0
            ? "Nenhum filtro ativo"
            : `${ativos.length} ${ativos.length === 1 ? "filtro ativo" : "filtros ativos"}`}
        </Typography>
        <Button
          variant="text"
          disabled={ativos.length === 0 && atalhosParaLimpar === 0}
          onClick={limparTudo}
        >
          Limpar tudo
        </Button>
      </Stack>

      <FiltroPeriodo
        dataInicial={filtros.inicio}
        dataFinal={filtros.fim}
        onChange={(inicio, fim) => alterarFiltros({ inicio, fim })}
      />

      {setBusca && (
        <CampoBusca
          label="Buscar"
          placeholder="Título ou observação"
          valor={busca}
          setValor={setBusca}
          size="small"
        />
      )}

      <CheckBoxList<Categoria>
        itens={itensCategoria}
        chaveId="idCategoria"
        chaveTexto="nome"
        selecionados={filtros.categorias}
        setSelecionados={(selecionadas) =>
          alterarFiltros({ categorias: selecionadas })
        }
        ignorarPrimeiroItem
        rotulo="Categorias"
        texto={
          qtdCategorias === 0
            ? "Todas"
            : `${qtdCategorias} ${qtdCategorias === 1 ? "selecionada" : "selecionadas"}`
        }
        limpavel={false}
      />

      {setIgnoradas && (
        <CheckBoxList<Categoria>
          rotulo="Ignorar categorias"
          placeholder="Nenhuma"
          itens={itensCategoria.slice(1)} // sem o "Sem categoria"
          chaveId="idCategoria"
          chaveTexto="nome"
          selecionados={ignoradas}
          setSelecionados={setIgnoradas}
        />
      )}

      {setInteiras && ignoradas.length > 0 && (
        <Stack spacing={0.5}>
          <CheckBoxList<Categoria>
            rotulo="Ignorar a transação inteira"
            placeholder="Nenhuma"
            itens={itensCategoria.filter((c) =>
              ignoradas.includes(c.idCategoria),
            )}
            chaveId="idCategoria"
            chaveTexto="nome"
            selecionados={inteiras}
            setSelecionados={setInteiras}
          />
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            Normalmente, uma transação com uma categoria ignorada e outra
            continua nos gráficos, só na outra. Marque aqui as ignoradas que
            devem esconder a transação toda.
          </Typography>
        </Stack>
      )}

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
        <InputSelect
          rotulo="Status"
          opcoes={OPCOES_STATUS}
          valor={filtros.status}
          setValor={(valor) =>
            alterarFiltros({
              status: valor as FiltrosMovimentacao["status"],
            })
          }
        />
        <InputSelect
          rotulo="Tipo"
          opcoes={OPCOES_TIPO}
          valor={filtros.tipo}
          setValor={(valor) =>
            alterarFiltros({ tipo: valor as FiltrosMovimentacao["tipo"] })
          }
        />
      </Box>

      {ativos.length > 0 && (
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
          {chips(ativos)}
        </Stack>
      )}

      <Button
        variant="contained"
        startIcon={<Icon>search</Icon>}
        onClick={() => onPesquisar(filtros)}
        sx={{ height: 44 }}
      >
        Pesquisar
      </Button>

      {rodape && (
        <>
          <Divider />
          {rodape}
        </>
      )}
    </Stack>
  );
};

export default FiltrosConta;
