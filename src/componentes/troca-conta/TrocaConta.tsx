import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  ButtonBase,
  CircularProgress,
  Icon,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from "@mui/material";

import type { ContaBancaria } from "../../models/contas-usuarios/GetContasBancarias";
import { buscarContas } from "../../services/contas/contaUsuarioService";

type PropTrocaConta = {
  conta: ContaBancaria;
  tela: "dashboard" | "contabancaria"; // a escolhida abre na mesma tela
};

// Nome da conta no título das telas da conta: clicar lista as contas ativas do usuário e abre a
// mesma tela na escolhida, na mesma guia.
const TrocaConta: React.FC<PropTrocaConta> = ({ conta, tela }) => {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const [contas, setContas] = useState<ContaBancaria[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const abrir = (elemento: HTMLElement) => {
    setAncora(elemento);
    setErro(null);
    // busca a cada abertura: a lista muda em outras telas (sair da conta, convites)
    buscarContas().then((resposta) => {
      if (resposta.sucesso && resposta.dados)
        setContas(resposta.dados.conteudo.contas.filter((c) => c.status === 0));
      else setErro(resposta.erro ?? "Não foi possível buscar as contas.");
    });
  };

  return (
    <>
      <ButtonBase
        aria-haspopup="menu"
        aria-expanded={Boolean(ancora)}
        aria-label={`Trocar conta (atual: ${conta.titulo})`}
        onClick={(e) => abrir(e.currentTarget)}
        sx={{
          font: "inherit",
          color: "inherit",
          letterSpacing: "inherit",
          borderRadius: "8px",
          px: 0.5,
          verticalAlign: "baseline",
          // o <button> centraliza o texto por padrão: no celular o nome quebra e ficava no meio
          textAlign: "left",
          justifyContent: "flex-start",
          "&:hover, &:focus-visible": { bgcolor: "action.hover" },
        }}
      >
        {conta.titulo}
        <Icon sx={{ ml: 0.25 }}>expand_more</Icon>
      </ButtonBase>
      <Menu
        anchorEl={ancora}
        open={Boolean(ancora)}
        onClose={() => setAncora(null)}
      >
        {erro ? (
          <MenuItem disabled>{erro}</MenuItem>
        ) : contas === null ? (
          <MenuItem disabled>
            <CircularProgress size={20} />
          </MenuItem>
        ) : (
          contas.map((c) => (
            // link: Ctrl/meio-clique e o botão direito abrem em nova guia
            <MenuItem
              key={c.idConta}
              component={RouterLink}
              to={`/${c.idConta}/${tela}`}
              selected={c.idConta === conta.idConta}
              onClick={() => setAncora(null)}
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
              <ListItemText>{c.titulo}</ListItemText>
            </MenuItem>
          ))
        )}
      </Menu>
    </>
  );
};

export default TrocaConta;
