import React, { useState } from "react";
import {
  Box,
  CircularProgress,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
  IconButton,
} from "@mui/material";

import type { ContaBancaria } from "../../models/contas-usuarios/GetContasBancarias";
import { buscarContas } from "../../services/contas/contaUsuarioService";
import { estiloBotaoSecundario } from "../../estilos";
import IconeWall from "./IconeWall";
import { useExperimentais } from "../../hooks/useExperimentais";
import { MAXIMO_CHATS, useAssistenteWall } from "../../hooks/useAssistenteWall";

// Botão do Wall ao lado do olho. Com `conta` (tela da conta) abre o chat dela; sem conta
// (tela inicial) pergunta qual conta numa lista das contas ativas.
const BotaoWall: React.FC<{ conta?: ContaBancaria }> = ({ conta }) => {
  const { chatsWall, abrirWall } = useAssistenteWall();
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [contas, setContas] = useState<ContaBancaria[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const { ativas: experimentais } = useExperimentais();

  const perguntarConta = (elemento: HTMLElement) => {
    setAncora(elemento);
    setErro(null);
    // busca a cada abertura: a lista muda em outras telas (sair da conta, convites)
    buscarContas().then((resposta) => {
      if (resposta.sucesso && resposta.dados)
        setContas(resposta.dados.conteudo.contas.filter((c) => c.status === 0));
      else setErro(resposta.erro ?? "Não foi possível buscar as contas.");
    });
  };

  const situacao = (idConta: number) =>
    chatsWall.some((c) => c.conta.idConta === idConta)
      ? "Chat aberto"
      : chatsWall.length >= MAXIMO_CHATS
        ? "Wall cansado: feche um chat antes"
        : undefined;

  // o Wall é experimental (pedido do usuário)
  if (!experimentais) return null;

  return (
    <>
      {/* botão do tamanho dos vizinhos com o jacaré e a legenda "Ei Wall!" embaixo (pedido do usuário) */}
      <Stack sx={{ alignItems: "center", gap: 0.25 }}>
        <Tooltip title="Assistente Wall">
          <IconButton
            aria-label={
              conta
                ? "Abrir assistente Wall desta conta"
                : "Abrir assistente Wall"
            }
            aria-haspopup={conta ? undefined : "menu"}
            onClick={(e) =>
              conta ? abrirWall(conta) : perguntarConta(e.currentTarget)
            }
            sx={{ ...estiloBotaoSecundario, width: 44, height: 44 }}
          >
            <IconeWall tamanho={28} />
          </IconButton>
        </Tooltip>
        <Typography
          aria-hidden
          sx={{
            fontSize: 9,
            lineHeight: 1,
            fontWeight: 600,
            whiteSpace: "nowrap",
            // no escuro, a mesma cor do ícone (pedido do usuário)
            color: (t) =>
              t.palette.mode === "dark" ? estiloBotaoSecundario.color : undefined,
          }}
        >
          Ei Wall!
        </Typography>
      </Stack>
      <Menu
        anchorEl={ancora}
        open={Boolean(ancora)}
        onClose={() => setAncora(null)}
      >
        <ListSubheader>Qual conta quer verificar?</ListSubheader>
        {erro ? (
          <MenuItem disabled>{erro}</MenuItem>
        ) : contas === null ? (
          <MenuItem disabled>
            <CircularProgress size={20} />
          </MenuItem>
        ) : (
          contas.map((c) => (
            <MenuItem
              key={c.idConta}
              onClick={() => {
                abrirWall(c);
                setAncora(null);
              }}
            >
              <ListItemIcon>
                <Box
                  aria-hidden
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    bgcolor: c.cor,
                  }}
                />
              </ListItemIcon>
              <ListItemText
                primary={c.titulo}
                secondary={situacao(c.idConta)}
              />
            </MenuItem>
          ))
        )}
      </Menu>
    </>
  );
};

export default BotaoWall;
