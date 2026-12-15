import { useRef, useState } from "react";
import {
  Box,
  Checkbox,
  Icon,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Typography,
} from "@mui/material";

import CampoTexto from "../campo-texto/CampoTexto";
import CampoBusca from "../campo-texto/CampoBusca";

interface PropCheckBoxList<T extends object> {
  itens: T[];
  chaveId: keyof T;
  chaveTexto: keyof T;
  selecionados: number[];
  setSelecionados: (ids: number[]) => void;
  rotulo?: string;
  placeholder?: string;
  // o primeiro item (ex.: "Sem categoria") fica fora do "Selecionar tudo"
  ignorarPrimeiroItem?: boolean;
  texto?: string; // texto do campo no lugar dos nomes selecionados (ex.: "2 selecionadas")
  limpavel?: boolean; // X que limpa a seleção (padrão: sim)
}

// Seleção múltipla com busca. O campo é um CampoTexto (só leitura) e a lista abre num
// Popover do MUI: segue o tema da página (claro/escuro) e o da gaveta, quando dentro dela.
function CheckBoxList<T extends object>({
  itens,
  chaveId,
  chaveTexto,
  selecionados,
  setSelecionados,
  rotulo,
  placeholder = "Selecione...",
  ignorarPrimeiroItem = false,
  texto,
  limpavel = true,
}: PropCheckBoxList<T>) {
  // elemento do campo onde a lista abre; null = fechada
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [busca, setBusca] = useState("");
  const campoBusca = useRef<HTMLInputElement>(null);
  // marcados no momento de abrir: ordenar pela seleção ao vivo faria o item pular a cada clique
  const [marcadosAoAbrir, setMarcadosAoAbrir] = useState<number[]>([]);

  const abrir = (e: React.MouseEvent<HTMLElement>) => {
    setMarcadosAoAbrir(selecionados);
    setAncora(e.currentTarget);
  };

  const fechar = () => {
    setAncora(null);
    setBusca(""); // ao fechar, a busca volta vazia
  };

  const alternar = (id: number) =>
    setSelecionados(
      selecionados.includes(id)
        ? selecionados.filter((s) => s !== id)
        : [...selecionados, id],
    );

  const idsSelecionaveis = (ignorarPrimeiroItem ? itens.slice(1) : itens).map(
    (item) => item[chaveId] as number,
  );
  const todosSelecionados =
    idsSelecionaveis.length > 0 &&
    idsSelecionaveis.every((id) => selecionados.includes(id));
  const algumSelecionado = selecionados.some((id) =>
    idsSelecionaveis.includes(id),
  );

  const alternarTodos = () =>
    setSelecionados(todosSelecionados ? [] : idsSelecionaveis);

  const resumo = () => {
    if (selecionados.length === 0) return "";
    if (todosSelecionados) return "Todos selecionados";
    const nomes = itens
      .filter((item) => selecionados.includes(item[chaveId] as number))
      .map((item) => String(item[chaveTexto]));
    return nomes.length <= 2
      ? nomes.join(", ")
      : `${nomes[0]}, ${nomes[1]} +${nomes.length - 2}`;
  };

  // marcados primeiro, cada grupo na ordem original; o primeiro item fixo (ex.: "Sem categoria") não sai do topo
  const fixos = ignorarPrimeiroItem ? itens.slice(0, 1) : [];
  const marcadoAoAbrir = (item: T) =>
    marcadosAoAbrir.includes(item[chaveId] as number) ? 0 : 1;
  const ordenados = [
    ...fixos,
    ...itens
      .slice(fixos.length)
      .sort((a, b) => marcadoAoAbrir(a) - marcadoAoAbrir(b)),
  ];

  const itensFiltrados = ordenados.filter((item) =>
    String(item[chaveTexto]).toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <>
      <CampoTexto
        label={rotulo}
        placeholder={placeholder}
        valor={texto ?? resumo()}
        setValor={() => {}} // só leitura: o valor vem da seleção
        onClick={abrir}
        slotProps={{
          input: {
            readOnly: true,
            sx: { cursor: "pointer", "& input": { cursor: "pointer" } },
            endAdornment: (
              <InputAdornment position="end">
                {limpavel && selecionados.length > 0 && (
                  <IconButton
                    size="small"
                    aria-label="Limpar seleção"
                    onClick={(e) => {
                      e.stopPropagation(); // não abre a lista
                      setSelecionados([]);
                    }}
                  >
                    <Icon fontSize="small">close</Icon>
                  </IconButton>
                )}
                <Icon>{ancora ? "expand_less" : "expand_more"}</Icon>
              </InputAdornment>
            ),
          },
          htmlInput: { "aria-haspopup": "listbox", "aria-expanded": !!ancora },
        }}
      />

      <Popover
        open={!!ancora}
        anchorEl={ancora}
        onClose={fechar}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          // o autoFocus sozinho não basta: o Popover move o foco para a caixa ao abrir.
          // Focar no fim da animação deixa digitar a pesquisa sem clicar no campo.
          transition: { onEntered: () => campoBusca.current?.focus() },
          paper: {
            // com campo estreito, a lista não fica mais estreita que 260px
            sx: {
              width: Math.max(ancora?.offsetWidth ?? 0, 260),
              maxHeight: 360,
              mt: 0.5,
            },
          },
        }}
      >
        {/* busca fixa no topo enquanto a lista rola */}
        <Box
          sx={{
            p: 1,
            position: "sticky",
            top: 0,
            zIndex: 1,
            bgcolor: "background.paper",
          }}
        >
          <CampoBusca
            autoFocus
            inputRef={campoBusca}
            placeholder="Pesquisar..."
            valor={busca}
            setValor={setBusca}
          />
        </Box>

        <List dense disablePadding role="listbox" aria-multiselectable>
          {!busca && itens.length > 0 && (
            <ListItemButton onClick={alternarTodos}>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Checkbox
                  edge="start"
                  size="small"
                  checked={todosSelecionados}
                  indeterminate={algumSelecionado && !todosSelecionados}
                  tabIndex={-1}
                  disableRipple
                />
              </ListItemIcon>
              <ListItemText primary="Selecionar tudo" />
            </ListItemButton>
          )}

          {itensFiltrados.length === 0 && (
            <Typography
              sx={{ p: 2, textAlign: "center", fontSize: 13 }}
              color="text.secondary"
            >
              Nenhum item encontrado
            </Typography>
          )}

          {itensFiltrados.map((item) => {
            const id = item[chaveId] as number;
            const marcado = selecionados.includes(id);
            return (
              <ListItemButton
                key={id}
                role="option"
                aria-selected={marcado}
                selected={marcado}
                onClick={() => alternar(id)}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Checkbox
                    edge="start"
                    size="small"
                    checked={marcado}
                    tabIndex={-1}
                    disableRipple
                  />
                </ListItemIcon>
                <ListItemText primary={String(item[chaveTexto])} />
              </ListItemButton>
            );
          })}
        </List>
      </Popover>
    </>
  );
}

export default CheckBoxList;
