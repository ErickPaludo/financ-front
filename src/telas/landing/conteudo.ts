// Conteúdo da Landing, tirado do INVENTARIO_FUNCIONALIDADES.md (só o que está disponível ou experimental).
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import InsightsIcon from "@mui/icons-material/Insights";
import GroupIcon from "@mui/icons-material/Group";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import DevicesIcon from "@mui/icons-material/Devices";

/** Captura de tela nos dois modos: `<nome>.png` (escuro) e `<nome>-claro.png`. */
export type Captura = { escuro: string; claro: string; alt: string };

const ARQUIVOS = import.meta.glob<string>("../../assets/landing/screens/*.png", {
  eager: true,
  import: "default",
});

const captura = (nome: string, alt: string): Captura => {
  const arquivo = (sufixo: string) => {
    const url = ARQUIVOS[`../../assets/landing/screens/${nome}${sufixo}.png`];
    // o glob não acusa arquivo faltando: sem isto a imagem sumiria em silêncio
    if (!url) throw new Error(`Landing: falta a captura ${nome}${sufixo}.png`);
    return url;
  };
  return { escuro: arquivo(""), claro: arquivo("-claro"), alt };
};

const DASHBOARD = captura("dashboard", "Dashboard com gráficos de entradas, saídas e gastos por categoria");
const CONTAS = captura("contas", "Tela Minhas contas com patrimônio total e cards de conta");
const TRANSACOES = captura("transacoes", "Tela de transações com saldos, filtros e tabela de lançamentos");
const JUROS = captura("juros", "Simulador de juros compostos com valor inicial, aporte, taxa e resultado");

/** Telas de PC do carrossel do topo. */
export const CARROSSEL = [DASHBOARD, CONTAS, TRANSACOES];

export const TELAS = [
  {
    captura: CONTAS,
    titulo: "Visão geral das contas",
    texto: "Patrimônio, saldo projetado e pendências de todas as contas, com os cards na ordem que você preferir.",
  },
  {
    captura: TRANSACOES,
    titulo: "Encontre qualquer lançamento",
    texto: "Filtre por período, categoria, status e tipo, com atalhos como Este mês e Mês passado.",
  },
  {
    captura: JUROS,
    titulo: "Simulador de juros compostos",
    texto: "Veja quanto seu dinheiro pode render e quanto disso vem dos juros, não dos seus aportes.",
  },
];

export const TELAS_CELULAR = [
  captura("celular-contas", "Minhas contas no celular"),
  captura("celular-movimentacoes", "Transações da conta no celular"),
  captura("celular-movimentacoes-expandidas", "Lista de transações em cards no celular"),
  captura("celular-dashboard", "Dashboard no celular"),
];

type Beneficio = { texto: string; experimental?: boolean };

export const PILARES: { Icone: typeof AccountBalanceIcon; titulo: string; beneficios: Beneficio[] }[] = [
  {
    Icone: AccountBalanceIcon,
    titulo: "Seu dinheiro num relance",
    beneficios: [
      { texto: "Patrimônio, saldo projetado e pendências numa tela só" },
      { texto: "Aviso quando o saldo vai ficar negativo, antes do aperto" },
      { texto: "Escolha quais contas somam no patrimônio" },
      { texto: "Contas favoritas e atalho para a última que você abriu" },
    ],
  },
  {
    Icone: ReceiptLongIcon,
    titulo: "Lance uma vez, não todo mês",
    beneficios: [
      { texto: "Contas fixas e parcelas lançadas de uma vez, por até 48 meses" },
      { texto: "Transferência entre contas com um clique" },
      { texto: "Edite ou conclua vários lançamentos de uma vez" },
      { texto: "Importe extrato ou fatura em CSV", experimental: true },
      { texto: "Exporte em planilha ou PDF", experimental: true },
    ],
  },
  {
    Icone: InsightsIcon,
    titulo: "Gráficos que respondem perguntas",
    beneficios: [
      { texto: "Entradas × saídas por dia ou por mês" },
      { texto: "Quanto sobrou no mês e como o saldo evolui" },
      { texto: "Gastos e receitas por categoria" },
      { texto: "Clique num ponto do gráfico e veja os lançamentos por trás dele" },
    ],
  },
  {
    Icone: GroupIcon,
    titulo: "Dinheiro de todos, regras claras",
    beneficios: [
      { texto: "Contas compartilhadas para casal, família ou sócios" },
      { texto: "Cada pessoa com o acesso certo: Mestre, Administrador ou Visualizador" },
      { texto: "Convide pessoas e defina até quando o acesso vale" },
      { texto: "Veja quem cadastrou e quem concluiu cada lançamento" },
    ],
  },
  {
    Icone: TrendingUpIcon,
    titulo: "Planeje o próximo passo",
    beneficios: [
      { texto: "Simule juros compostos a partir do seu saldo real" },
      { texto: "Salve simulações com nome e compare planos" },
      { texto: "Calculadora sempre à mão, sem sair da tela" },
      { texto: "Leve seus cenários salvos para outro navegador", experimental: true },
    ],
  },
  {
    Icone: DevicesIcon,
    titulo: "Do seu jeito, em qualquer aparelho",
    beneficios: [
      { texto: "Modo claro e escuro, seguindo o aparelho" },
      { texto: "Esconda os valores com um toque quando estiver em público" },
      { texto: "Instale no celular como aplicativo" },
      { texto: "Tabelas com as colunas e a ordem que você quiser" },
    ],
  },
];

export const NUMEROS = [
  { valor: "48 meses", rotulo: "de repetição de lançamentos" },
  { valor: "3 níveis", rotulo: "de acesso em contas compartilhadas" },
  { valor: "R$ 0", rotulo: "para começar a usar" },
  { valor: "1 toque", rotulo: "para esconder os valores" },
];
