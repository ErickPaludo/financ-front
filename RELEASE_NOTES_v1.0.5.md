# FINANC HUB — Release Notes · v1.0.5

**Data:** 21/12/2026
**Versão anterior:** v1.0.4 (21/12/2026)

---

## Resumo

O **Dashboard** ganhou um atalho único de **Categorias** para mostrar, ocultar ou bloquear categorias, e a opção de esconder a transação inteira quando ela tem uma categoria bloqueada. Os **cenários** passam a guardar as bloqueadas e ganham um botão para salvar alterações. O assistente **Wall** tem um novo visual (um jacaré), a aba **Futuro**, a aba **Recentes**, a pesquisa de perguntas e novas perguntas para escolher um mês ou um ano.

O Wall continua sendo uma **função experimental**: para usar, ligue em Opções de usuário › Experimental › Funções experimentais.

---

## 1. Novidades

### Dashboard e filtros
- **Atalho Categorias:** ao lado das setas do período, o botão **Categorias** abre a lista das categorias da conta. No topo, escolha o que o clique faz: **Mostrar só** (filtra), **Ocultar** (tira só aquela categoria dos gráficos) ou **Bloquear** (tira a transação inteira). Clique numa categoria para marcar, de novo para desmarcar. As alterações valem ao fechar a lista.
- **Bloquear a transação inteira:** quando uma transação tem mais de uma categoria e você oculta uma delas, a transação continua nos gráficos com as outras. Para escondê-la por completo, bloqueie a categoria. Também dá para escolher no painel de Filtros, em **Ignorar a transação inteira**.
- **Chips das categorias ocultas:** clicar num chip abre um menu com três opções: **Mostrar**, **Não mostrar** e **Bloquear**. O ícone do chip mostra o estado atual.
- **Chips numa linha só:** quando os chips dos filtros não cabem na largura da tela, os que sobram ficam escondidos e aparece um chip **+N**. Clique nele para ver todas as categorias.

### Cenários do Dashboard
- **Bloqueadas no cenário:** salvar um cenário guarda também as categorias bloqueadas.
- **Salvar alterações:** mexeu num filtro depois de escolher um cenário? O seletor mostra "Cenário (alterado)" e aparece um botão para gravar as mudanças nele, sem pedir o nome de novo.
- **Trocar de cenário:** os atalhos das categorias ocultas passam a ser os do cenário escolhido. Antes, os do cenário anterior continuavam na barra.

### Assistente Wall (experimental)
- **Novo visual:** o Wall agora é um jacaré. Ele aparece no botão ao lado do olho, com "Ei Wall!" escrito embaixo, no item **Ei Wall!** do menu lateral e no topo do chat.
- **Aba Futuro:** perguntas sobre o que vem pela frente, contando o que ainda não foi pago (pendentes e agendadas): **Como vai ser o próximo mês?**, **Quando meu saldo fica negativo?**, **Como vão ser os próximos 6 meses?** e **Como vai ser o ano que vem?**. Cada resposta mostra o que entra, o que sai, quanto sobra e o saldo no fim.
- **Escolher um mês ou um ano:** **Como foi ou como vai ser um mês?** e **Como foi ou como vai ser um ano?**, na aba Entradas e sobra. Escolha o ano e o mês: o que já passou mostra o que aconteceu; o que vem pela frente mostra a previsão.
- **Quanto vou guardar?** Funciona como "Quanto eu já guardei?": escolha pela **categoria** ou digite o **nome** do lançamento. Mostra quanto você já guardou, quanto vai guardar com as saídas ainda pendentes nos próximos 12 meses e o total.
- **Como foi o ano?** Mostra o que entrou, o que saiu e quanto sobrou neste ano até o mês atual, com a sobra de cada mês, o melhor e o pior mês.
- **Aba Recentes:** a primeira aba do painel de perguntas mostra as últimas 8 perguntas que você fez. Ela aparece depois da primeira pergunta e fica guardada para o seu usuário.
- **Pesquisar pergunta:** no topo do painel **Perguntas**, digite uma ou mais palavras (por exemplo, "gastei mês") para achar a pergunta em qualquer aba.

---

## 2. Mudanças

- **Wall no modo escuro:** os balões do Wall ficaram mais escuros, para destacar o texto.
- **Botão Nova transação:** sem o ícone de "+".

---

## 3. Correções

- **Painel de perguntas do Wall:** nas abas com muitas perguntas, os nomes das abas (Gastos, Entradas e sobra…) apareciam cortados.

---

## 4. Bugs e limitações conhecidos

| Item | Impacto | Situação |
|---|---|---|
| Aba Futuro do Wall | Considera só o que já está lançado. Gastos que se repetem mas ainda não foram lançados não entram na previsão | Decisão desta versão |
| Cenários antigos | Cenários salvos antes desta versão não têm categorias bloqueadas | Salve o cenário de novo |
| Aba Recentes | Fica só neste navegador | Em observação |
