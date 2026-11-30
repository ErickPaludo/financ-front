# FINANC — Release Notes · v1.0.6-alpha

**Data:** 29/11/2026
**Versão anterior:** v1.0.5-alpha (27/11/2026)

---

## Resumo

Esta versão traz o simulador de **Juros compostos**, com cenários salvos, e um card **Entradas e saídas** mais claro no Dashboard. No Dashboard também dá para salvar os filtros como **cenários**, e, como função experimental, levar todos os cenários para outro navegador num arquivo. As janelas e os menus passam a seguir o modo claro ou escuro, e os itens das telas surgem um a um ao carregar.

---

## 1. Novidades

### Juros compostos
- O item **Juros compostos** do menu, abaixo da Calculadora, abre o simulador ao lado do menu, em qualquer tela.
- Preencha **Valor inicial**, **Aporte mensal**, **Taxa de juros** (ao mês ou ao ano) e **Período** (em dias, meses ou anos). O resultado muda enquanto você digita. O Período começa em branco.
- O botão de banco ao lado do Valor inicial usa o **saldo de uma das suas contas**. Saldo negativo vira zero. Para desvincular a conta, clique no X ou digite outro valor.
- Três cards mostram o **total investido**, o **total em juros** e o **total investido mais juros**.
- Veja a evolução mês a mês (ou dia a dia) em **Tabela** ou em **Gráfico**. O gráfico pode ser em área, barras ou rosca, e os botões acima dele escolhem o que aparece.
- **Cenários salvos:** guarde uma simulação com um nome e abra de novo quando quiser. Dá para salvar como novo, renomear (lápis ao lado do nome) e excluir. Um cenário ligado a uma conta abre com o saldo atual dela.
- No celular, os campos ficam dois por linha e os três totais lado a lado.

### Dashboard: cenários de filtros
- Ao lado do botão Filtros, o botão de **marcador** salva os filtros atuais com um nome: período, categorias, status, tipo e categorias ignoradas.
- O seletor **Cenário** aplica um cenário salvo de uma vez. A lixeira exclui o cenário aplicado.
- Se o período for um atalho, como **Este mês**, o cenário acompanha a data de hoje: salvo em novembro, ele abre dezembro em dezembro. Qualquer outro período fica com as datas salvas.
- Cada conta tem os seus cenários.

### Dashboard: card Entradas e saídas
- Na linha do título, quatro cards mostram os valores do período: **Entradas**, **Saídas**, **Sobra** e **Saldo da conta** (no último dia do período). Eles substituem o texto de resumo e a legenda do gráfico.
- **Clique num card** para mostrar ou esconder aquela linha no gráfico. Dá para combinar as linhas como quiser. O card apagado é o da linha escondida, e sempre fica pelo menos uma.
- Novo seletor de **tipo de curva**, no modo linhas: **Linear** (padrão), **Degrau** (o valor fica igual até o próximo lançamento, como acontece de verdade com o saldo) e **Suavizada**. A escolha fica salva.
- **Linhas mais grossas**, sem os pontinhos em cada dia, e mais valores no eixo da esquerda. O zero fica destacado, para ver quando a sobra ou o saldo ficam negativos.

### Dashboard: ver por dia ou por mês
- No card Entradas e saídas, ao lado de **Só dias com movimentação**, três botões escolhem como os gráficos se agrupam no tempo: **Automático** (por dia até 2 meses e por mês acima disso, como antes), **Por dia** e **Por mês**.
- Vale para qualquer período: dá para ver um ano inteiro dia a dia, ou um mês curto como um ponto só. A escolha fica salva.
- Vale para o gráfico Entradas e saídas (inclusive Saldo e Sobra) e para as linhas por categoria.

### Exportar e importar cenários (experimental)
- Em **Opções de usuário › Experimental**, com as funções experimentais ligadas, a opção **Exportar e importar cenários** baixa num arquivo os cenários salvos do Juros compostos e do Dashboard.
- **Importar cenários** lê esse arquivo, por exemplo em outro navegador ou computador, e junta aos cenários que você já tem. Um cenário com o mesmo nome é substituído pelo do arquivo.
- Os cenários do Dashboard voltam para a mesma conta de onde saíram. Se o Dashboard já estiver aberto, eles aparecem ao abrir a conta de novo.
- Para ligar: Opções de usuário › Experimental › Funções experimentais.

### Visual
- **Animação ao carregar:** os cards de conta, os cards de resumo, os gráficos do Dashboard, as listas dos painéis e as linhas das tabelas surgem um a um. Quem ativou "reduzir movimento" no sistema não vê a animação.
- Os painéis ao lado do menu (Juros compostos, Convites, Membros, Novidades, Opções de usuário) ficam com o fundo levemente transparente.
- O fundo das telas Inicial, da conta e do Dashboard fica mais desfocado.

---

## 2. Melhorias e correções

- **Janelas, menus e avisos seguem o modo claro ou escuro.** Antes, no modo escuro, alguns saíam num cinza fora das cores do app, e alguns chips de categoria perdiam a cor.
- O aviso de **nova versão** e de **app pronto para funcionar offline** agora aparece igual nos dois modos.
- As confirmações de **Sair da conta** e de **Excluir cenário** passam a ter os botões **Sim** e **Não**, como as outras confirmações do app.
- Dashboard: com o filtro de Tipo em Entrada ou Saída, o card Entradas e saídas não fica mais vazio por causa de uma escolha antiga de séries.
- Dashboard: o **Saldo da conta** no gráfico Entradas e saídas carrega bem mais rápido em períodos longos. Antes, era uma consulta para cada mês; agora é uma só.
- Dashboard: o **Saldo da conta** de uma data agora é o mesmo, qualquer que seja o período filtrado. Antes, com categorias ignoradas, o saldo mudava conforme o início do filtro (por exemplo, o fim de 2024 mostrava um valor e o começo de 2025, outro bem diferente). As categorias ignoradas passam a ser descontadas de todo o histórico da conta.

---

## 3. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| Os cenários (Juros compostos e Dashboard) ficam só neste navegador | Para levar a outro computador ou celular, use Exportar e importar cenários (experimental) | Decisão desta versão |
| Cenário do Dashboard com uma categoria que foi apagada | O filtro pode voltar vazio ao aplicar | Em observação |
| Saldo e Sobra começam escondidos no gráfico Entradas e saídas | Com o saldo ligado, o Dashboard faz uma consulta a mais, com todo o histórico da conta | Decisão do usuário |
| Saldo da conta no gráfico conta as movimentações a partir de 01/01/2000 | Lançamentos anteriores a 2000 ficam de fora do saldo | Em observação |
| A curva Suavizada pode subir um pouco antes do dia do lançamento | Use Linear ou Degrau para ver o valor exato de cada dia | Em observação |
| Demais itens da v1.0.5-alpha | — | Ver `RELEASE_NOTES_v1.0.5-alpha.md` |
