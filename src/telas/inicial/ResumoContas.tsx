import { useContext } from "react";
import { Box, Stack, Typography } from "@mui/material";
import BotaoOcultarValores from "../../componentes/botao-ocultar-valores/BotaoOcultarValores";
import BotaoWall from "../../componentes/assistente-wall/BotaoWall";

import type { ConteudoContas } from "../../models/contas-usuarios/GetContasBancarias";
import { AuthContext } from "../../contexts/AuthContext";
import { exibirMoeda } from "../../utils/formatacao";
import TituloPagina from "../../componentes/titulo-pagina/TituloPagina";
import FaixaResumo, {
  SegmentoResumo,
} from "../../componentes/faixa-resumo/FaixaResumo";

const saudacao = () => {
  const hora = new Date().getHours();
  // mantido como estava: com "&&" esta condição nunca é verdadeira
  if (hora >= 22 && hora <= 3)
    return "Vá dormir! Você é corno 🐂 , não morcego... 🦇🦇";
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
};

type PropResumoContas = {
  conteudo?: ConteudoContas; // sem dados ainda: mostra só o cabeçalho
  onNovaConta: () => void;
  ocultarValores: boolean;
  onAlternarOcultar: () => void;
};

// Topo da tela inicial: saudação, "Minhas contas", botões e o card de resumo do patrimônio.
const ResumoContas: React.FC<PropResumoContas> = ({
  conteudo,
  ocultarValores,
  onAlternarOcultar,
}) => {
  const { user } = useContext(AuthContext);
  const contas = conteudo?.contas ?? [];
  const noTotal = contas.filter((c) => c.somaSaldo).length;

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        useFlexGap
        sx={{
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Typography sx={{ fontSize: 13, color: "var(--fnc-tx-apoio)" }}>
            {saudacao()}
            {user?.primeiroNome && `, ${user.primeiroNome}`}
          </Typography>
          <TituloPagina titulo="Minhas contas" />
        </Box>

        <Stack direction="row" spacing={1.5}>
          <BotaoOcultarValores
            ocultos={ocultarValores}
            onAlternar={onAlternarOcultar}
          />
          {/* sem conta: o botão pergunta qual (pedido do usuário) */}
          <BotaoWall />
        </Stack>
      </Stack>

      {conteudo && (
        // a mesma faixa de resumo da tela da conta
        <FaixaResumo colunas={4}>
          <SegmentoResumo
            rotulo="Patrimônio total"
            valor={exibirMoeda(conteudo.saldoRealizado, ocultarValores)}
            detalhe={`${noTotal} de ${contas.length} contas no total`}
          />
          <SegmentoResumo
            rotulo="Projetado"
            valor={exibirMoeda(conteudo.saldoProjetado, ocultarValores)}
            corValor={
              conteudo.saldoProjetado < 0 && !ocultarValores
                ? "var(--fnc-tx-despesa)"
                : undefined
            }
          />
          <SegmentoResumo
            rotulo="↑ Receitas pendentes"
            valor={exibirMoeda(conteudo.entradaPendente, ocultarValores)}
            corValor="var(--fnc-tx-receita)"
          />
          <SegmentoResumo
            rotulo="↓ Despesas pendentes"
            valor={exibirMoeda(conteudo.saidaPendente, ocultarValores)}
            corValor="var(--fnc-tx-despesa)"
          />
        </FaixaResumo>
      )}
    </Stack>
  );
};

export default ResumoContas;
