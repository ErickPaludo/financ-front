import { useImperativeHandle, useState, type Ref } from "react";
import {
  Button,
  Divider,
  List,
  Popover,
  Stack,
  Typography,
} from "@mui/material";

import type { Categoria } from "../../../../models/categorias/Categoria";
import CampoBusca from "../../../../props/campo-texto/CampoBusca";
import ItemBarra from "../../../../componentes/barra-lateral/item-barra/ItemBarra";
import { normalizarNome } from "../../../../utils/formatacao";
import {
  comEstado,
  ESTADOS_CATEGORIA,
  estadoDaCategoria,
  ID_SEM_CATEGORIA,
  SELECAO_VAZIA,
  type EstadoCategoria,
  type SelecaoCategorias,
} from "./estadosCategoria";
import LinhaCategoria from "./linha-categoria/LinhaCategoria";
import ModosCategoria from "./modos-categoria/ModosCategoria";

const mesmos = (a: number[], b: number[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

type PropAtalhoCategorias = {
  itens: Categoria[]; // "Sem categoria" (id 0) primeiro: só pode ser filtrada, como no painel
  selecao: SelecaoCategorias;
  setCategorias: (ids: number[]) => void;
  setIgnoradas?: (ids: number[]) => void; // sem ele, só filtra
  setInteiras?: (ids: number[]) => void; // sem ele, sem "Bloquear" (só o Dashboard)
  ref?: Ref<{ abrir: (ancora: HTMLElement) => void }>; // abrir de fora (ex.: o "+N" dos chips)
};

// Atalho na barra dos filtros, ao lado das setas do período (pedido do usuário): escolhe o modo no
// topo (Mostrar só, Ocultar ou Bloquear) e clica nas categorias; clicar de novo no mesmo modo tira,
// em outro modo troca. Aplica ao fechar, numa vez só (marcar várias não busca a cada clique)
const AtalhoCategorias: React.FC<PropAtalhoCategorias> = ({
  itens,
  selecao,
  setCategorias,
  setIgnoradas,
  setInteiras,
  ref,
}) => {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [rascunho, setRascunho] = useState(selecao);
  // seleção ao abrir: as em uso vêm primeiro (pedido do usuário), e a ordem só muda ao reabrir,
  // para a linha não pular sob o mouse (como no CheckBoxList)
  const [aoAbrir, setAoAbrir] = useState(selecao);
  const [modo, setModo] = useState<EstadoCategoria>("filtrar");
  const [busca, setBusca] = useState("");
  const [soMarcadas, setSoMarcadas] = useState(false);

  const abrir = (elemento: HTMLElement) => {
    setRascunho(selecao);
    setAoAbrir(selecao);
    setBusca("");
    setSoMarcadas(false);
    setAncora(elemento);
  };
  useImperativeHandle(ref, () => ({ abrir }));

  const modos: EstadoCategoria[] = [
    "filtrar",
    ...(setIgnoradas ? (["ignorar"] as const) : []),
    ...(setIgnoradas && setInteiras ? (["bloquear"] as const) : []),
  ];

  const fechar = () => {
    setAncora(null);
    if (!mesmos(rascunho.categorias, selecao.categorias))
      setCategorias(rascunho.categorias);
    const ignoradasMudaram = !mesmos(rascunho.ignoradas, selecao.ignoradas);
    if (ignoradasMudaram) setIgnoradas?.(rascunho.ignoradas);
    // depois: o setIgnoradas do Dashboard também grava as inteiras
    if (ignoradasMudaram || !mesmos(rascunho.inteiras, selecao.inteiras))
      setInteiras?.(rascunho.inteiras);
  };

  const emUso = (c: Categoria) => !!estadoDaCategoria(c.idCategoria, aoAbrir);
  const ordenados = [
    ...itens.filter(emUso),
    ...itens.filter((c) => !emUso(c)),
  ];
  const linhas = ordenados.map((c) => ({
    id: c.idCategoria,
    nome: c.nome,
    estado: estadoDaCategoria(c.idCategoria, rascunho),
  }));
  const marcadas = linhas.filter((l) => l.estado).length;
  const vendoMarcadas = soMarcadas && marcadas > 0; // tirou a última: volta para todas
  const termo = normalizarNome(busca);
  const visiveis = linhas.filter(
    (l) =>
      normalizarNome(l.nome).includes(termo) && (!vendoMarcadas || l.estado),
  );

  return (
    <>
      <ItemBarra
        compacta
        texto="Categorias"
        icone="sell"
        selecionado={!!ancora}
        onClick={(e) => abrir(e.currentTarget)}
      />

      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={fechar}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          paper: {
            // só a lista rola: os modos e o rodapé ficam sempre à vista
            sx: {
              display: "flex",
              flexDirection: "column",
              width: 360,
              maxHeight: "min(600px, calc(100dvh - 32px))",
              overflow: "hidden",
              mt: 0.5,
            },
          },
        }}
      >
        <Stack spacing={1.5} sx={{ p: 1.5, flexShrink: 0 }}>
          <ModosCategoria modos={modos} modo={modo} setModo={setModo} />
          <CampoBusca
            autoFocus
            placeholder="Pesquisar categoria"
            rotuloAcessivel="Pesquisar categoria"
            valor={busca}
            setValor={setBusca}
          />
        </Stack>
        <Divider />

        <List disablePadding sx={{ flex: "1 1 auto", overflowY: "auto" }}>
          {visiveis.length === 0 && (
            <Typography
              sx={{
                p: 2,
                textAlign: "center",
                fontSize: 13,
                color: "text.secondary",
              }}
            >
              Nenhuma categoria encontrada
            </Typography>
          )}
          {visiveis.map(({ id, nome, estado }) => {
            const naoAceitaModo =
              id === ID_SEM_CATEGORIA && modo !== "filtrar";
            return (
              <LinhaCategoria
                key={id}
                nome={nome}
                estado={estado}
                bloqueio={
                  naoAceitaModo && !estado
                    ? `Só em "${ESTADOS_CATEGORIA.filtrar.rotulo}"`
                    : undefined
                }
                onClick={() =>
                  setRascunho((r) =>
                    comEstado(
                      r,
                      id,
                      estado === modo || naoAceitaModo ? null : modo,
                    ),
                  )
                }
              />
            );
          })}
        </List>

        <Divider />
        <Stack
          direction="row"
          sx={{ p: 0.5, flexShrink: 0, justifyContent: "space-between" }}
        >
          <Button
            disabled={marcadas === 0}
            aria-pressed={vendoMarcadas}
            onClick={() => setSoMarcadas(!vendoMarcadas)}
            sx={{ color: "text.primary" }}
          >
            {vendoMarcadas ? "Ver todas" : `Ver marcadas (${marcadas})`}
          </Button>
          <Button
            disabled={marcadas === 0}
            onClick={() => setRascunho(SELECAO_VAZIA)}
            sx={{ color: "text.secondary" }}
          >
            Limpar tudo
          </Button>
        </Stack>
      </Popover>
    </>
  );
};

export default AtalhoCategorias;
