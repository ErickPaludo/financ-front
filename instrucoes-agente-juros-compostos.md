# Tarefa: reorganizar a tela "Juros compostos" do Financ (opção A)

## Contexto

O Financ (Financ Hub) é um app de finanças pessoais com frontend em React + TypeScript e backend em C# .NET (`api.pldprojects.com.br`). A tela **Juros compostos** é um modal que simula o rendimento de um investimento e permite salvar cenários.

Hoje a tela funciona, mas a ordem dos elementos é confusa. O objetivo desta tarefa é **reorganizar o layout e trocar os gráficos**, mantendo as mesmas funcionalidades e o mesmo cálculo.

Existe um arquivo de referência, `JurosCompostos.tsx`, com uma implementação completa da proposta. Use-o como guia de estrutura e comportamento, adaptando-o aos componentes, contexts, serviços de API e convenções que já existem no projeto.

## Regras obrigatórias

1. **Use sempre componentes do MUI** (`@mui/material`, `@mui/icons-material`, `@mui/x-charts`). Não crie inputs, botões ou gráficos em HTML puro nem com outra biblioteca.
2. **Não altere a tabela de resultados.** O componente de tabela atual (com "Ordenar por" e as colunas Mês, Juros no período, Valor aplicado, Juros acumulado e Valor com juros) deve ser reaproveitado como está. Só a forma de chamá-lo pode mudar.
3. **Não altere a fórmula de cálculo** (detalhada mais abaixo). Os valores exibidos devem continuar idênticos aos atuais.
4. Mantenha as convenções visuais do projeto: tema escuro (`#0e162a` de fundo, `#155dfc` como cor primária), border-radius de 14px, fonte Inter e prefixo `fnc-` em classes CSS próprias.
5. Reaproveite os componentes da biblioteca do projeto (`InputText`, `FncButton` etc.) **somente** se aceitarem as mesmas props do MUI, como adornos (`InputAdornment`) e `slotProps`. Se não aceitarem, use os componentes do MUI diretamente.
6. Reaproveite os contextos e serviços já existentes (ex.: `ContaContext` para a lista de contas e saldos) e as chamadas de API atuais de cenários. Não crie endpoints novos.
7. Verifique as versões instaladas antes de codar:
   - **MUI 7:** use `Grid` com a prop `size={{ xs, sm }}`.
   - **MUI 6:** use `Grid2`.
   - **`loading` no `Button`:** exige MUI ≥ 6.4. Em versões anteriores, use `disabled` + `CircularProgress`.
   - **MUI X Charts 8:** a legenda é escondida com `hideLegend`. Na v7, use `slotProps={{ legend: { hidden: true } }}`.

## Novo layout (de cima para baixo)

### 1. Cabeçalho (`DialogTitle`)
- Ícone em `Avatar` (`TrendingUp`), título "Juros compostos" e subtítulo "Simule o rendimento de um investimento".
- `Select` de cenário salvo, com a primeira opção "Novo cenário" (valor vazio).
- `IconButton` com lápis (`EditOutlined`) ao lado do select, visível só quando há cenário selecionado. Ele abre o diálogo de renomear.
- `IconButton` de fechar no canto superior direito.
- **Remover da tela:** o campo "Nome do cenário", a lixeira solta e o botão "Atualizar" do topo.

### 2. Parâmetros (`DialogContent`, grade 2×2)
A ordem segue a fórmula: quanto tenho → quanto aplico → a que taxa → por quanto tempo.

| Posição | Campo | Detalhes |
|---|---|---|
| Linha 1, esq. | **Valor inicial** | Campo de moeda (R$). No fim do campo, um `IconButton` com `AccountBalance` abre um `Menu` com as contas (título + saldo). Ao escolher uma conta, o valor inicial recebe o saldo dela e aparece abaixo do campo um `Chip` "Saldo de: {conta}" com `onDelete` para desvincular. Editar o valor manualmente também desvincula a conta. **Substitui o antigo campo "Saldo inicial de uma conta (opcional)".** |
| Linha 1, dir. | **Aporte mensal** | Campo de moeda. Renomeado de "Valor aplicado por mês". |
| Linha 2, esq. | **Taxa de juros** | `TextField` decimal com vírgula e, no `endAdornment`, um `Select variant="standard" disableUnderline` com "% ao mês" / "% ao ano". **Une os antigos campos "Juros (%)" e "Taxa".** |
| Linha 2, dir. | **Período** | `TextField` numérico inteiro e, no `endAdornment`, um `Select` "meses" / "anos". **Une os antigos campos "Período" e "Em".** |

Responsivo: em `xs` cada campo ocupa a linha inteira; a partir de `sm`, ficam dois por linha.

### 3. Resumo
Três cards (`Paper variant="outlined"`) lado a lado: **Total investido**, **Total em juros** e **Total investido + juros**. O último fica em destaque, com fundo na cor primária. Em `xs`, os cards ficam empilhados.

### 4. Visualização
- `ToggleButtonGroup` exclusivo com só duas opções: **Tabela** e **Gráfico**. Isso substitui o antigo Tabela/Linhas/Pizza.
- **Tabela:** a tabela atual, sem mudanças.
- **Gráfico:** veja a seção "Gráficos".
- Os ícones de ajuste e salvar que hoje ficam soltos acima da tabela devem ir para a barra da própria tabela, junto do "Ordenar por", com `Tooltip`. Fora isso, não mexa na tabela.

### 5. Rodapé (`DialogActions`)
- **Esquerda:** `Button color="error"` com `DeleteOutline`, "Excluir", visível só com cenário selecionado. Abre um diálogo de confirmação.
- **Direita:**
  - `Chip` "Alterações não salvas" (warning, outlined, oculto em `xs`) quando os parâmetros diferem do cenário salvo.
  - "Salvar como novo" (`variant="outlined"`), visível só com cenário selecionado. Abre o diálogo de nome.
  - Botão principal (`variant="contained"`, ícone `Save`):
    - **Sem cenário selecionado:** o texto é "Salvar cenário" e o clique abre o diálogo de nome.
    - **Com cenário selecionado:** o texto é "Salvar" e o clique atualiza o cenário direto. Fica desabilitado quando não há alterações.

## Diálogos auxiliares

- **Nome do cenário:** um `Dialog maxWidth="xs"` usado para "Salvar cenário", "Salvar como novo" e "Renomear".
  - **Campo:** `TextField` com autofocus e `maxLength` 60. Enter confirma.
  - **Validação:** mostre o erro "Já existe um cenário com esse nome." sem diferenciar maiúsculas de minúsculas. Ao renomear, ignore o próprio cenário.
  - **Renomear:** grava só o nome novo. Os parâmetros salvos do cenário não mudam, mesmo que a tela tenha alterações não salvas.
- **Confirmação de exclusão:** "Excluir cenário?" com o texto "O cenário **{nome}** será excluído. Essa ação não pode ser desfeita." e os botões Cancelar / Excluir (error).
- **Feedback:** `Snackbar` + `Alert variant="filled"` com as mensagens "Cenário salvo", "Cenário atualizado", "Cenário renomeado" e "Cenário excluído". Em caso de erro: "Não foi possível salvar o cenário. Tente novamente." (ou "excluir" no lugar de "salvar").

## Comportamento dos cenários

- **Selecionar um cenário:** carrega os parâmetros dele no formulário.
- **Cenário vinculado a uma conta:** o valor inicial passa a ser o **saldo atual** da conta, não o valor salvo. Se a conta não existir mais, use o valor salvo e remova o vínculo.
- **Selecionar "Novo cenário":** limpa o formulário com os valores padrão. Valor inicial 0, aporte 0, taxa vazia, taxa ao ano, período 1, em anos, sem conta.
- **Depois de salvar ou criar:** o cenário retornado pela API fica selecionado.
- **Depois de excluir:** volta para "Novo cenário" com os valores padrão.
- **Detecção de alteração:** compare aporte, taxa, tipo de taxa, período, tipo de período e conta. Compare o valor inicial só quando não houver conta vinculada, porque o saldo muda sozinho.

## Cálculo (não alterar)

```
mesesTotais = tipoPeriodo === 'anos' ? periodo * 12 : periodo   (limite de 1200)
taxaMensal  = tipoTaxa === 'ano' ? (1 + taxa/100)^(1/12) - 1 : taxa/100

saldo = valorInicial; aplicado = valorInicial; jurosAcumulado = 0
para m de 1 até mesesTotais:
    juros = saldo * taxaMensal          // juros sobre o saldo do mês anterior
    aplicado += aporteMensal
    jurosAcumulado += juros
    saldo += juros + aporteMensal       // aporte entra no fim do mês
```

**Validação obrigatória:** com valor inicial R$ 3.402,97, aporte R$ 650,00, 13,75% ao ano e 1 ano, os resultados devem ser exatamente estes:

| Mês | Juros no período | Valor aplicado | Juros acumulado | Valor com juros |
|---|---|---|---|---|
| 1 | R$ 36,73 | R$ 4.052,97 | R$ 36,73 | R$ 4.089,70 |
| 2 | R$ 44,14 | R$ 4.702,97 | R$ 80,88 | R$ 4.783,85 |
| 12 (total) | — | R$ 11.202,97 | R$ 948,04 | R$ 12.151,01 |

Cada linha calculada deve ter: `mes`, `rotulo` (data real, ex.: `dez/26`, a partir do mês seguinte ao atual), `jurosPeriodo`, `valorAplicado`, `jurosAcumulado` e `valorComJuros`.

## Gráficos

Dentro da área "Gráfico", coloque uma barra de controles (`Stack` com `flexWrap`) e o gráfico abaixo dela.

**Controles:**
- **Tipo de gráfico:** `ToggleButtonGroup` exclusivo só com ícones, cada um com `Tooltip`.
  - Área empilhada (`StackedLineChart`), que é o **padrão**.
  - Barras empilhadas (`BarChart`).
  - Composição final (`DonutLarge`).
- **Séries:** `ToggleButtonGroup` de múltipla seleção com "Valor aplicado" e "Juros", cada um com uma bolinha da cor da série. Não deixe desmarcar todas. Fica oculto no gráfico de rosca. **Substitui a legenda nativa**, que deve ser escondida.
- **Granularidade:** `ToggleButtonGroup` Mensal / Anual, visível só quando o período passa de 24 meses. O padrão é Anual. O modo anual usa os meses 12, 24, … e o último mês, com rótulo "Ano N".

**Tipos de gráfico:**
1. **Área empilhada** (`LineChart`):
   - **Séries:** "Valor aplicado" e "Juros acumulado", ambas com `area: true`, `stack: 'total'` e `showMark: false`.
   - **Por que empilhar:** o topo da pilha já é o "Valor com juros", então a linha separada de valor com juros deixa de existir.
   - **Eixos:** `scaleType: 'point'` no X, com os rótulos de data; `grid={{ horizontal: true }}`.
2. **Barras empilhadas** (`BarChart`): as mesmas séries com `stack: 'total'` e `scaleType: 'band'`.
3. **Rosca** (`PieChart`):
   - **Formato:** `innerRadius` 80, `outerRadius` 120, `paddingAngle` 2, `cornerRadius` 4.
   - **Fatias:** Valor aplicado e Juros do último mês.
   - **Centro:** texto SVG posicionado com `useDrawingArea()` mostrando o % do total que é juros (ex.: "7,8%") e, abaixo, "do total é juros".

**Formatação:**
- **Eixo Y:** moeda compacta, com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })`, resultando em algo como "R$ 12 mil".
- **Tooltips:** moeda completa (`R$ 12.151,01`).
- **Cores:** valor aplicado `#94a3b8`, juros `#22c55e`. Se o tema tiver tokens equivalentes, use-os.
- **Sem dados:** quando não houver linhas, mostre "Preencha os parâmetros para ver o gráfico.".

## Responsividade

- O `Dialog` usa `fullWidth maxWidth="md"` e fica `fullScreen` abaixo do breakpoint `sm` (`useMediaQuery(theme.breakpoints.down('sm'))`).
- No cabeçalho, o select de cenário ocupa a largura toda em `xs`.
- No rodapé, os botões quebram linha se for preciso.

## Critérios de aceite

- [ ] Todos os componentes visuais são do MUI.
- [ ] A tabela continua idêntica à atual.
- [ ] A validação do cálculo bate centavo por centavo.
- [ ] Não existem mais os campos "Nome do cenário" e "Saldo inicial de uma conta", nem o botão "Atualizar" no topo.
- [ ] Taxa e período são campos únicos, com a unidade no adorno.
- [ ] Escolher uma conta preenche o valor inicial e mostra o chip. Remover o chip ou editar o valor desvincula a conta.
- [ ] Os fluxos salvar, salvar como novo, renomear e excluir funcionam, com feedback em snackbar.
- [ ] O aviso "Alterações não salvas" aparece e some corretamente.
- [ ] Os três tipos de gráfico funcionam, e o filtro de séries e a granularidade se comportam como descrito.
- [ ] Não existe legenda duplicada no gráfico.
- [ ] A tela funciona em celular (tela cheia) e em desktop.
- [ ] O projeto compila sem erros de TypeScript em modo estrito.
