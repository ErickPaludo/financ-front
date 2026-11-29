import {
  CHAVE_CENARIOS,
  comCenario,
  lerCenarios,
  type Cenario,
} from "../painel-juros/cenarios.ts";
import {
  lerCenariosDashboard,
  type CenarioDashboard,
} from "../../telas/dashboard/cenariosDashboard.ts";

// Arquivo JSON com os cenários salvos (Juros compostos e Dashboard), para levar a outro
// navegador (função experimental; pedido do usuário). Os do Dashboard vão por id da conta,
// porque as categorias de cada cenário são daquela conta.
export type ArquivoCenarios = {
  tipo: typeof TIPO;
  versao: 1;
  juros: Cenario[];
  dashboard: Record<string, CenarioDashboard[]>;
};

const TIPO = "financ-cenarios";
const PREFIXO_DASHBOARD = "cenariosDashboard:";

export const quantidadeCenarios = (a: ArquivoCenarios) =>
  a.juros.length +
  Object.values(a.dashboard).reduce((soma, lista) => soma + lista.length, 0);

// Chaves e valores do localStorage -> arquivo (só os cenários válidos).
export function montarArquivo(
  salvos: Record<string, string | null>,
): ArquivoCenarios {
  const dashboard: Record<string, CenarioDashboard[]> = {};
  for (const [chave, valor] of Object.entries(salvos)) {
    if (!chave.startsWith(PREFIXO_DASHBOARD)) continue;
    const lista = lerCenariosDashboard(valor);
    if (lista.length) dashboard[chave.slice(PREFIXO_DASHBOARD.length)] = lista;
  }
  return {
    tipo: TIPO,
    versao: 1,
    juros: lerCenarios(salvos[CHAVE_CENARIOS] ?? null),
    dashboard,
  };
}

// Texto do arquivo escolhido -> arquivo válido, ou a mensagem de erro para a tela.
// Cenários inválidos ficam de fora sem barrar o resto (o arquivo pode ter sido editado).
export function lerArquivo(texto: string): ArquivoCenarios | string {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return "O arquivo não é um JSON válido.";
  }
  const x = bruto as Record<string, unknown> | null;
  if (!x || x.tipo !== TIPO)
    return "Este arquivo não é uma exportação de cenários do Financ.";
  if (x.versao !== 1)
    return "Este arquivo é de uma versão mais nova do Financ.";

  const dashboard: Record<string, CenarioDashboard[]> = {};
  if (x.dashboard && typeof x.dashboard === "object")
    for (const [idConta, lista] of Object.entries(x.dashboard)) {
      if (!/^\d+$/.test(idConta)) continue;
      const validos = lerCenariosDashboard(JSON.stringify(lista));
      if (validos.length) dashboard[idConta] = validos;
    }
  return {
    tipo: TIPO,
    versao: 1,
    juros: lerCenarios(JSON.stringify(x.juros ?? [])),
    dashboard,
  };
}

// O que gravar no localStorage: junta aos já salvos; mesmo nome substitui o antigo (comCenario).
export function gravacoesDaImportacao(
  arquivo: ArquivoCenarios,
  salvos: Record<string, string | null>,
): [string, string][] {
  const gravacoes: [string, string][] = [];
  if (arquivo.juros.length) {
    const juntos = arquivo.juros.reduce(
      comCenario,
      lerCenarios(salvos[CHAVE_CENARIOS] ?? null),
    );
    gravacoes.push([CHAVE_CENARIOS, JSON.stringify(juntos)]);
  }
  for (const [idConta, lista] of Object.entries(arquivo.dashboard)) {
    const chave = PREFIXO_DASHBOARD + idConta;
    const juntos = lista.reduce(
      comCenario,
      lerCenariosDashboard(salvos[chave] ?? null),
    );
    gravacoes.push([chave, JSON.stringify(juntos)]);
  }
  return gravacoes;
}
