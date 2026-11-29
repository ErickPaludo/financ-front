# Refatoração: código sem uso e reaproveitamento (29/11/2026)

Varredura em `src/`, `scripts/` e `public/` para achar o que não era usado e o que estava repetido entre as telas. Nenhuma mudança de comportamento, a não ser os textos dos botões das confirmações (ver abaixo).

## Removido

| O quê | Onde | Por quê |
|---|---|---|
| `passaNosFiltros` | `src/telas/movimentacoes/filtrosUrl.ts` | Servia para incluir na tabela a transação recém-cadastrada sem buscar de novo. Desde que a tela passou a rebuscar depois do cadastro, só o teste a chamava. |
| Teste de `passaNosFiltros` | `scripts/testa-filtros-url.ts` | Acompanha a função removida. |
| Import `Movimentacao` | `filtrosUrl.ts` e `testa-filtros-url.ts` | Ficou sem uso depois da remoção. |
| Agente `juros-compostos-ui` | `.claude/agents/` | Tarefa concluída. Nunca foi para o git. |
| Arquivo de referência `JurosCompostos.tsx` | `.claude/referencias/` | Só servia de modelo para o agente. Era a causa dos 2 erros do `npm run lint`. |

Verificados e **sem nada para remover**: arquivos importados (todos alcançados a partir de `main.tsx`, menos `painel-agendadas`), classes CSS, variáveis `--fnc-*`, cores de `cores.ts`, imagens de `src/assets` e `public/`, e as dependências do `package.json`.

`src/componentes/painel-agendadas/` continua no projeto: está desativada, mas é mantida para ser religada (decisão do usuário).

## Reaproveitado

### Confirmações agora usam o `MsgBox`
- **Sair da conta** (`src/telas/inicial/card-conta/CardConta.tsx`): era um `Dialog` montado à mão.
- **Excluir cenário** (`src/componentes/painel-juros/SimuladorJuros.tsx`): era um `Dialog` montado à mão.

Mudança visível: os botões passam a ser **Sim / Não**, como nas outras confirmações do app (antes: Cancelar/Sair e Cancelar/Excluir).

### Campo de nome do cenário usa o `CampoTexto`
`SimuladorJuros.tsx`: o `TextField` do diálogo de salvar/renomear virou `CampoTexto`, com o aviso de nome repetido pelo `validar`.

### Novo `SeletorCategorias`
`src/props/seletor-categorias/SeletorCategorias.tsx`: `CheckBoxList` com as categorias de uma conta, buscadas ao montar. Substitui duas cópias idênticas:
- `CategoriasDaConta`, em `src/telas/movimentacoes/cad-transferencia/CadTransferencia.tsx`;
- `EscolhaCategorias`, em `src/telas/movimentacoes/acoes-em-massa/AcaoEmMassa.tsx`.

### Novo `formatarMoedaCompacta`
`src/utils/formatacao.ts`: formata "R$ 1,2 mil" para os eixos dos gráficos. Substitui o mesmo `Intl.NumberFormat` repetido em:
- `src/telas/dashboard/Dashboard.tsx`;
- `src/componentes/painel-juros/SimuladorJuros.tsx`.

## Mantido de propósito

- **Avisos flutuantes** (`Snackbar` + `Alert`) em 4 lugares: cada um tem tempo, posição e conteúdo diferentes; um componente comum economizaria pouco.
- **Materializar a movimentação virtual** no `CadMov` repete umas 5 linhas do `movimentacaoService`: unificar exigiria mudar o que a função do serviço devolve.
- **Cerca de 20 tipos e constantes exportados** mas usados só no próprio arquivo: não é código morto, só um `export` a mais.
- **Props de componentes** que nenhuma tela passa: não foram verificadas.

## Verificação

- `npx tsc -b --noEmit`: sem erros.
- `npm run lint`: sem erros, agora também com o `.claude/` fora.
- `npm run build`: ok.
- `scripts/testa-filtros-url.ts` e `scripts/testa-formatacao.ts`: ok. Compilados com `tsc` antes de rodar, porque o Node 22 desta máquina não executa TypeScript direto (`--experimental-strip-types` falha com `ERR_NO_TYPESCRIPT`).
- Telas não conferidas no navegador (precisam do back-end).

`CardConta.tsx` e `SimuladorJuros.tsx` passaram pelo Prettier: o diff deles também traz mudanças só de formatação.

## Documentação

`CLAUDE.md` atualizado: `SeletorCategorias` na lista de `props/`, `formatarMoedaCompacta` em `utils/formatacao.ts` e a Transferência usando o `SeletorCategorias`.
