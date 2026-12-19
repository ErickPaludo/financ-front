import { Alert, Box, Icon, IconButton, Stack, Tooltip } from "@mui/material";

import type { ContaBancaria } from "../../../../models/contas-usuarios/GetContasBancarias";
import { useContasMestre } from "../../../../hooks/useContasMestre";
import SeletorConta from "../../../../props/seletor-conta/SeletorConta";
import SeletorCategorias from "../../../../props/seletor-categorias/SeletorCategorias";

type PropContasTransferencia = {
  contaAtual: ContaBancaria;
  saiDaAtual: boolean;
  setSaiDaAtual: (sai: boolean) => void;
  outra: ContaBancaria | null;
  setOutra: (conta: ContaBancaria) => void;
  categoriasOutra: number[];
  setCategoriasOutra: (ids: number[]) => void;
};

// Contas da transferência no cadastro de transação: a aberta fica fixa; a outra é uma em que o
// usuário é mestre ou administrador. Só monta com "Transferência" escolhida (busca as permissões).
const ContasTransferencia: React.FC<PropContasTransferencia> = ({
  contaAtual,
  saiDaAtual,
  setSaiDaAtual,
  outra,
  setOutra,
  categoriasOutra,
  setCategoriasOutra,
}) => {
  const outras = useContasMestre(true)?.filter(
    (c) => c.idConta !== contaAtual.idConta,
  );

  const campoAtual = (
    <SeletorConta
      contas={[contaAtual]}
      valor={contaAtual.idConta}
      setValor={() => {}}
      rotulo={saiDaAtual ? "Sai de (despesa)" : "Entra em (receita)"}
      bloqueado
    />
  );
  const campoOutra = (
    <Stack spacing={1.5}>
      <SeletorConta
        contas={outras ?? []}
        valor={outra?.idConta ?? null}
        setValor={(id) => {
          const escolhida = outras?.find((c) => c.idConta === id);
          if (!escolhida) return;
          setOutra(escolhida);
          setCategoriasOutra([]); // as categorias marcadas eram da conta anterior
        }}
        rotulo={
          !outras
            ? "Carregando contas..."
            : saiDaAtual
              ? "Entra em (receita)"
              : "Sai de (despesa)"
        }
      />
      {outra && (
        <SeletorCategorias
          key={outra.idConta}
          idConta={outra.idConta}
          selecionadas={categoriasOutra}
          setSelecionadas={setCategoriasOutra}
        />
      )}
    </Stack>
  );

  return (
    <>
      {outras?.length === 0 && (
        <Alert severity="info">
          Você não é mestre nem administrador de outra conta ativa.
        </Alert>
      )}
      {saiDaAtual ? campoAtual : campoOutra}
      <Box sx={{ display: "flex", justifyContent: "center", my: -0.5 }}>
        <Tooltip title="Inverter contas">
          <IconButton
            aria-label="Inverter contas"
            onClick={() => setSaiDaAtual(!saiDaAtual)}
          >
            <Icon>swap_vert</Icon>
          </IconButton>
        </Tooltip>
      </Box>
      {saiDaAtual ? campoOutra : campoAtual}
    </>
  );
};

export default ContasTransferencia;
