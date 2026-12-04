# Poupi

Controle financeiro pessoal ou familiar. Até 2026-11-13 o produto se chamava LocalFinance; o nome já
era de outro app de finanças no Brasil, e tudo virou **Poupi** (telas, e-mails, projetos `Poupi.*`,
namespaces, repositório `joaofbr/poupi`). Não reintroduza o nome antigo. Monorepo:

- `backend/`: ASP.NET Core (.NET 10), EF Core, PostgreSQL, JWT. Camadas `Domain`, `Application`,
  `Infrastructure` e `Api` (o Domain não depende de ninguém, a Api só conversa com a Application).
- `frontend/`: React 19, TypeScript, Vite, Tailwind v4, TanStack Query, empacotável com Capacitor.
- `site/`: landing page de vitrine (Astro + Tailwind v4 + GSAP), projeto Cloudflare Pages próprio.
- `infra/keepalive/`: Cloudflare Worker agendado que mantém a API do Render acordada (ver "Infra").
- `docs/PLANO.md`: plano original. Descreve o modelo antigo de **uma família por instalação**,
  que não vale mais. O modelo atual está neste arquivo e no `README.md`.

## Comandos

| O quê | Comando |
|---|---|
| API (porta 5063) | `cd backend/src/Poupi.Api && dotnet run --launch-profile http` |
| Build do backend | `dotnet build backend/Poupi.slnx` |
| Nova migration | `dotnet ef migrations add <Nome> --project backend/src/Poupi.Infrastructure --startup-project backend/src/Poupi.Api --output-dir Persistence/Migrations` |
| Modelo x migrations | `dotnet ef migrations has-pending-model-changes` (mesmos `--project`/`--startup-project`) |
| Front (porta 5173) | `cd frontend && npm run dev` |
| Tipos e lint | `npx tsc -b --noEmit` e `npm run lint` |
| Código morto no front | `npx knip@5.88.1` |
| Site (porta 4321) | `cd site && npm run dev`; antes de entregar, `npm run build` e `npx astro check` |

Não existe projeto de testes. Antes de entregar mudança no backend, rode `dotnet build`; no front,
`tsc`, `lint` e `knip`. A API trava as DLLs enquanto roda: pare-a antes de compilar.

## Regras de código

- **Sem comentários em arquivos-fonte.** O código precisa se explicar pelos nomes. Exceções: diretivas
  de ferramenta (`eslint-disable-next-line`) e arquivos gerados pelo EF (`*.Designer.cs`, snapshot).
- Código em inglês; textos de interface e mensagens de erro da API em pt-BR.
- Controllers finos: só leem a identidade do token e repassam ao service.
- Regra de negócio nos services da `Application`. Erros saem como subclasses de `AppException`
  (`ValidationException` 400, `UnauthorizedException` 401, `NotFoundException` 404,
  `ConflictException` 409), que o middleware converte em `ProblemDetails`.
- Repositórios expõem métodos específicos, nunca `IQueryable`.
- Todo acesso a dados é LINQ. SQL cru só existe dentro de migrations e só com constantes do código;
  nunca interpole entrada de usuário em SQL.
- No front, cada feature tem seu `api.ts` e `hooks.ts` (`features/finance`, `features/platform`).
  Toda mutation que falha precisa mostrar o erro ao usuário (`getApiErrorMessage` + toast); não deixe
  falha silenciosa.

## Multi-tenant: famílias (`Household`)

Cada cadastro cria um `Household` isolado, com o usuário como Admin e as 11 categorias de
`Application/Common/DefaultCategories.cs`, tudo num único `SaveChanges`. `User`, `Category`, `Card` e
`Transaction` têm `HouseholdId`.

Regras para não vazar dados entre contas:

- O `householdId` vem **sempre** de `User.HouseholdId()` (claim `household` do JWT) no controller e é
  passado explicitamente até o repositório. Nunca aceite `householdId` do corpo ou da query.
- Todo método de repositório que lê ou altera dado de família filtra por `HouseholdId`.
- Métodos **sem escopo** existem só para autenticação ou para um usuário já validado na família:
  `IUserRepository.GetByIdAsync`, `GetByEmailAsync` e `ITransactionRepository.CountByUserAsync`.
  Não use esses métodos em fluxo de negócio.
- Ao gravar uma entidade nova, preencha `HouseholdId`. Ao validar uma referência (categoria,
  integrante), valide dentro da família (`GetInHouseholdAsync`, `CountInHouseholdAsync`).
- O e-mail é único no sistema inteiro, não por família.

## Planos: individual e família

- `Household.Plan` (`Individual`/`Family`). Conta nova nasce `Individual`.
- `HouseholdService.SetPlanAsync` é o ponto onde a cobrança do plano família vai entrar. Hoje a troca é
  livre. Voltar ao individual exige que não haja outro integrante ativo.
- `HouseholdService.EnsureFamilyPlanAsync` protege cadastrar e reativar integrante. A trava é no
  servidor; a interface só esconde as opções.
- No front, `useHasFamily()` (plano família **e** mais de um integrante) decide se aparecem seletor
  "De quem é", avatares, filtro e relatório por integrante. Use esse hook, não contagem de membros.
- A navegação usa o campo `plan` de `navConfig.ts`: "Integrantes" no plano família, "Modo família"
  (página de ativação) no individual.
- Barra de baixo do celular: Início, Transações, Cartões e Mais (Relatórios abre a lista de "Mais"). "Mais" fica aceso
  em qualquer página que só existe dentro dele. Mudou a barra? Ajuste o texto do passo `menu` do tour (`guide.ts`).

## Aprovação de contas e Console

- O sistema está em **beta fechado**: todo cadastro cria a família com `Household.Status = Pending`, sem
  sessão. A pessoa vê "Cadastro recebido" e só entra depois de aprovada. Os status são `Pending`,
  `Active` e `Suspended`; recusar apaga a família inteira (`HouseholdRepository.DeleteWithDataAsync`).
- Quem aprova é o **desenvolvedor**: os e-mails de `Platform:DeveloperEmails` (user-secrets ou
  `Platform__DeveloperEmails__0`). Eles recebem o papel `Developer` no token e veem o **Console**
  (`/console`, rotas `api/platform/*`). Cadastro com e-mail de desenvolvedor já nasce ativo: só liste
  e-mails que você controla.
- Como o papel sai do e-mail, nenhuma troca de e-mail pode cruzar essa fronteira (`PlatformOptions.EnsureSameAccess`):
  conta comum não vira e-mail de desenvolvedor, nem o contrário. Toda rota nova que troque e-mail chama essa trava.
- **Excluir conta** (Console, `POST api/platform/accounts/{id}/delete`) apaga a família inteira com
  `HouseholdRepository.DeleteWithDataAsync`, sem e-mail; não vale para a própria conta. Nunca apague direto da tabela
  `Users`: a família fica órfã (aparece no Console como "Conta sem integrantes") e ainda precisa ser excluída.
- O Console é o único lugar que atravessa o isolamento entre famílias, então mostra **só dados de conta**
  (titular, e-mail, plano, status, número de integrantes) e números agregados. Nunca exponha lançamentos
  ou valores ali.
- **Cada requisição autenticada confere a sessão no banco** (`JwtBearerEvents.OnTokenValidated` →
  `AuthService.IsSessionValidAsync`): usuário ativo, família ativa, mesma família e mesmo papel do
  token. Suspender uma conta ou rebaixar alguém vale na hora. Login e refresh também recusam família
  pendente ou suspensa (403 com a mensagem certa).
- E-mails: aprovação e recusa avisam o titular (`AccessEmails`). Todos os e-mails usam
  `EmailTemplate`; não copie HTML de e-mail.

## Integrantes e administradores

- Ninguém altera o próprio status nem o próprio papel.
- O último administrador **utilizável** (ativo e com senha definida) não pode ser rebaixado,
  desativado nem excluído (`MemberService.EnsureAnotherAdminAsync`).
- Integrante com lançamentos não pode ser excluído, só desativado, para preservar o histórico.
- `POST /api/members` envia e-mail e usa o limite de taxa `Email`.
- Na tela, a linha do integrante abre o formulário; reenviar convite, desativar/reativar e excluir ficam dentro dele.
  O mesmo vale para inativar categoria.

## Convites e senha

- O e-mail de convite e a página do link (`/definir-senha`) dizem **quem convidou** e o que muda ao
  aceitar. O convidado pode **recusar** (`POST /api/auth/invite/decline`).
- Um convite nunca aceito não "prende" o e-mail:
  - "Esqueci a senha" de quem nunca ativou a conta **reenvia o convite**; nunca ativa a conta em
    silêncio.
  - Cadastro com o e-mail de um convite nunca aceito libera o convite e cria a conta própria.
  - Liberar um convite (`MemberInviteService.ReleasePendingAsync`): sem lançamentos, o usuário é
    apagado; com lançamentos, fica inativo e o e-mail vira um marcador (`ReleasedInvite`), para o
    histórico continuar de pé. Quem recusou não pode ser reativado nem editado.
- Só a própria pessoa troca o e-mail de uma conta já ativada, e só pelo Perfil (`PUT api/auth/me`, "Seus dados"),
  confirmando a senha. A troca invalida links de senha pendentes, não derruba a sessão e não verifica o endereço novo
  (como o cadastro). Nome se troca ali sem senha. Em Integrantes, o próprio e-mail fica travado. Trocar o e-mail de um
  convite pendente invalida o link anterior e reenvia o convite.
- Definir ou redefinir a senha encerra todas as sessões abertas (revoga os refresh tokens).
- **Política de senha** (`Application/Common/PasswordPolicy.cs`, a trava de verdade): 8 a 128 caracteres,
  1 letra maiúscula e 1 caractere especial (qualquer coisa que não seja letra, dígito ou espaço). Vale no
  cadastro, na troca de senha e no definir/redefinir pelo link; **não** vale no login, para quem tem senha
  antiga continuar entrando. `features/auth/passwordPolicy.ts` espelha a regra para o `PasswordStrengthMeter`
  e os schemas: mudou um, mude o outro. O medidor conta requisitos cumpridos (0–1 fraca, 2 média, 3 forte):
  cumprir os três já é "forte". Ele lê o valor pelo `onChange` do próprio campo (`register(..., { onChange })`),
  para reagir a cada tecla no primeiro campo.

## Lançamentos

- Um lançamento dividido vira uma linha por integrante, com o mesmo `SeriesId`/`SeriesIndex` e
  `SplitTotal`. Repetição usa `SeriesKind` (`Fixed` repete o valor; `Installment` divide).
- A edição trata a ocorrência inteira: `TransactionService.RedistributeAsync` reparte o total entre os
  integrantes, aplica a data a todas as partes e cria ou remove partes conforme a lista de integrantes.
- `SliceOf` arredonda para centavos e joga a diferença na última parte.
- No front, **nunca liste partes soltas**: agrupe com `groupTransactions`
  (`features/finance/transactionEntries.ts`). Com filtro por integrante, mostre a parte dele
  (`shareOf`).
- A data padrão do novo lançamento segue o mês selecionado (`defaultDateInPeriod`); datas locais,
  nunca `toISOString()` (que usa UTC e vira o dia à noite no Brasil).
- **Data de registro**: `createdAt` (UTC, com `Z`) é quando a linha foi gravada; `Date` é a data escolhida. A entrada
  agrupada usa o `createdAt` mais antigo das partes (editar a divisão cria partes novas). Serve para filtrar e ordenar
  (Transações tem a ordem "Últimos lançados", `sortEntries`, dentro do mês escolhido; "Últimas transações" do Início
  usa sempre essa ordem, `latestRegisteredFirst`), **não** para rótulo: o usuário
  recusou mostrar "registrado em" na lista e na edição. Quem registrou não é guardado: `UserId` é de quem é o lançamento.

## Onboarding (primeiro acesso)

- Estado por pessoa, no servidor: `User.WelcomeSeenAt`, `ChecklistDismissedAt`, `FamilyGuideStartedAt` e
  `FamilyGuideDismissedAt`. A migration `Onboarding` marcou boas-vindas e checklist como vistos para quem já existia:
  só conta nova ou convidado novo vê.
- `GET /api/onboarding` diz o que mostrar e calcula cada passo dos dados reais (lançamento, cartão, categoria fora
  das padrão, outro integrante, despesa dividida). Não existe "marcar passo como feito": o passo se completa com o uso.
- Boas-vindas (`OnboardingHost` → `WelcomeSheet`), uma vez por pessoa, abrem o **tour guiado** (`Spotlight`, passos em
  `guide.ts`): escurece a tela, acende o elemento marcado com `data-tour` e explica num balão com seta. As boas-vindas
  só contam como vistas no fim do tour. Convidado vê a versão "da família", com o nome do titular (o primeiro usuário).
- Cada passo do checklist navega com `pointTo(...)` no `state` da rota, e o `OnboardingHost` aponta o botão certo da
  tela de destino (`data-tour="new-card"`, `new-category`, `new-member`, `quick-entry`); tocar no alvo fecha o
  destaque. Mexeu num desses botões? Mantenha o `data-tour`. "Ver o tour" reabre o tour (`START_TOUR`).
- "Primeiros passos" no Início (`GettingStartedCard`). Titular: conta, primeiro lançamento, cartão e categoria própria.
  Convidado: conta, primeiro lançamento dele e cartão.
- Guia da família: começa quando um admin ativa o modo família (`HouseholdService.SetPlanAsync`), só para quem ativou
  e só na primeira ativação. Aparece no Início (no lugar do checklist) e em Integrantes (no lugar do aviso antigo).
- A folha de instalação espera as boas-vindas fecharem (`useWelcomePending`): nunca duas folhas ao mesmo tempo.
- Enquanto houver guia pendente, toda mutation bem-sucedida atualiza o onboarding (`useRefreshOnboardingOnMutations`);
  depois disso, não há custo.

## Incentivos de uso e indicação

- **Indicar** (`features/share`): botão no cabeçalho e item em "Mais". No celular abre a folha de compartilhar do sistema;
  no computador ou sem `navigator.share` (Capacitor), a `ShareSheet` com WhatsApp (`wa.me`) e "Copiar mensagem". O link é
  `env.siteUrl`. Brilha (`data-shine`) até o primeiro compartilhamento (`poupi.shared-at`), nunca com boas-vindas pendentes
  e nunca com movimento reduzido. Antes de compartilhar é verde-claro com borda, não verde cheio: o verde cheio fica para
  as ações principais da tela. Depois, neutro. Não registra nada no servidor. A folha usa portal: o cabeçalho é `sticky` com `z-20` e
  prenderia o modal abaixo da barra de baixo.
- **Avisos de fatura** no Início (`BillAlerts`, `useBillAlerts`): fatura aberta que fecha em até 3 dias e fatura fechada
  com compras, ainda não marcada como paga, que vence em até 5 dias. No plano família, só cartões da pessoa ou da
  família. Tocar leva a Cartões com o cartão escolhido (`state.cardId`), que mostra também a última fatura fechada
  (`useClosedBills`, ver "Fatura paga").
- **Resumo do mês** (`MonthRecapCard`): do dia 1 ao 7, o mês anterior (entrou, saiu, sobrou, maior categoria, despesas
  contra o mês antes). Só aparece se o mês teve lançamentos.
- **Preço de fundador**: `Application/Common/FounderPricing.cs` (R$ 10 individual, R$ 15 família) vale para família
  ativa aprovada antes de `BillingStartsAt` (nulo enquanto não houver cobrança). Fica com a conta: cancelar a
  assinatura e voltar mantém o preço. Sai em `GET /api/household` como `founder`. Só admins veem (`FounderCard` no
  Início depois do checklist, `FounderBadge` em "Mais"). Os Termos e as Perguntas Frequentes do site citam os valores
  (`FOUNDER_PRICE` em `site/src/data/site.ts`): mudou um, mude os outros.
- Dispensar aviso, resumo ou cartão de fundador fica no navegador (`lib/localPrefs.ts`, chaves `poupi.*`); a política de
  privacidade lista isso. Chaves novas usam o prefixo `poupi.`, não `lf.`.
- **Métricas no Console** (`GET api/platform/metrics`): contas ativas que lançaram em 7 e 30 dias, lançamentos por semana
  (8 semanas, segunda a domingo, horário de Brasília) e quantas contas aprovadas em cada um dos 3 últimos meses lançaram
  no mês seguinte. Um lançamento dividido ou repetido conta uma vez (`SeriesId ?? Id`). Só números agregados.
- Os e-mails de fatura, resumo e lembrete estão em "Avisos por e-mail". "Indique e ganhe" só entra junto com a cobrança.

## Avisos por e-mail

- Três avisos (`NotificationKind`): fatura (`BillAlert`), resumo do mês (`MonthRecap`) e lembrete de lançar (`Reminder`).
  A preferência é por pessoa (`User.NotifyBills`, `NotifyMonthRecap`, `NotifyReminder`), ligada por padrão; a migration
  `EmailNotifications` ligou para quem já existia. No app: "Avisos por e-mail" no Perfil (`EmailPreferences`), rotas
  `GET api/notifications/preferences` e `PUT .../preferences/{bills|month-recap|reminder}`.
- Quem dispara é o Worker `infra/keepalive` às 9h de Brasília (`0 12 * * *`): `POST api/jobs/daily-emails` com o
  cabeçalho `X-Job-Key` igual a `Notifications:JobKey`. Sem chave configurada a rota responde 404; chave errada, 401.
  O Worker tenta de novo uma vez, 60 s depois, em erro 5xx ou de rede.
- Regras (`DailyEmailService`):
  - Fatura: 1 dia antes do fechamento da fatura aberta e de 0 a 3 dias antes do vencimento (da aberta ou da anterior),
    só fatura com compras e, no vencimento, ainda não marcada como paga. Várias faturas vão num e-mail só. No plano
    família, cartão da família avisa todos e cartão com dono só o dono (a mesma regra de `useBillAlerts`).
  - Resumo: do dia 1 ao 7, sobre o mês anterior, se a família lançou nele.
  - Lembrete: por pessoa, depois de 5 dias sem ela lançar (contados do último lançamento dela, do cadastro ou da
    aprovação), no máximo 1 por semana, e para depois de 3 lembretes sem lançamento novo.
  - No máximo 1 e-mail por pessoa por dia, com prioridade fatura > resumo > lembrete; o resto sai no dia seguinte.
    `Notifications:DailyLimit` (250, abaixo dos 300 por dia do Brevo grátis) segura o total; o excedente também fica
    para o dia seguinte.
- `NotificationDispatches` registra cada envio, gravado depois que o e-mail sai, com `Key` única por pessoa
  (`bill-closing:{cartão}:{mês}`, `bill-due:...`, `recap:{mês}`, `reminder:{dia}`). É o que impede repetir aviso: rodar a
  rotina de novo no mesmo dia não manda nada. Em teste que recua as datas do registro, recue também a `Key` do lembrete.
- `NotificationRepository` atravessa as famílias de propósito (como o Console) e só serve à rotina. Não use em fluxo de
  usuário.
- Os e-mails (`NotificationEmails`, montados com `EmailTemplate`) **nunca mostram valores**: só o primeiro nome, o nome do
  cartão e datas. O botão de todos os e-mails é `#047857`.
- Descadastro sem login: cada aviso leva `/parar-aviso?token=` (pergunta antes de desligar e tem "Desfazer") e os
  cabeçalhos `List-Unsubscribe` e `List-Unsubscribe-Post` (um toque, `POST api/notifications/one-click`, que aponta para
  `Notifications:ApiBaseUrl`). O token (`NotificationTokens`) é usuário + aviso assinados com HMAC derivado da
  `Jwt:Key`: não expira, e trocar a `Jwt:Key` invalida os links já enviados.
- Destinos dos botões: `/cards?cartao={id}` abre o cartão; `/?lancar` foca o "Lançar rápido"; o resumo leva ao Início.
  Página protegida sem sessão manda ao login e volta a ela depois (`routes/returnPath.ts`, só caminho interno).
- Mudou o que os avisos fazem ou o que levam? Atualize a seção "Avisos por e-mail" da política de privacidade.

## Lançamento rápido (texto livre)

- `POST /api/transactions/interpret` só **lê** o texto e devolve um rascunho (`TransactionDraftDto`), sem gravar.
  O front mostra a `QuickEntrySheet` ("Confirmar lançamento") e grava pelo `POST /api/transactions` de sempre, com
  as mesmas validações. "Ajustar" abre o formulário completo preenchido com o rascunho.
- No Início é um bloco "Lançar rápido" com botão escrito "Lançar" e exemplos tocáveis, de propósito: a versão em
  linha só com ícone parecia campo de busca.
- O interpretador (`Application/QuickEntry/TransactionInterpreter.cs`) é só regra: sem IA, nenhum dado sai do
  servidor. Ordem: data → repetição → valor → cartão → integrantes → palavras de tipo → categoria → descrição. Cada
  leitor marca os tokens que usou (e as preposições logo antes); o que sobra vira a descrição.
- Categoria, nesta prioridade: nome da categoria escrito → histórico exato da família (mesma descrição, 12 meses,
  `ListDescriptionUsageAsync`) → dicionário (`CategoryKeywords.cs`) → histórico por palavra em comum. É o histórico
  que faz ele aprender: o jeito da família ganha do dicionário.
- O front manda `today` (data local) e `defaultDate` (`defaultDateInPeriod`): "hoje/ontem" usam `today`; sem data,
  vale `defaultDate`. Não use a data do servidor (UTC).
- Integrantes só são lidos no plano família; sem menção, vale o dono do cartão ou quem escreveu.
- Mudou o interpretador? Teste frases com data e cartão juntos ("presente 150 no cartão ontem"): um leitor que
  consome preposição vizinha pode comer a palavra de outro. Essa é a base do lançamento por WhatsApp (próxima fase):
  o canal só troca a entrada, a regra fica aqui.

## Cartão de crédito

- `Card` (nome, dia de fechamento, dia de vencimento, dono opcional: `OwnerId` nulo = "da família").
  Cartão não se exclui, só se arquiva; lançamento com cartão arquivado continua editável.
- Só despesa vai no cartão. A compra fica com a **data real** (`Date`) e conta no **mês da fatura**
  (`Transaction.ReferenceMonth`, sempre dia 1). Listas, totais e relatórios usam `ReferenceMonth`,
  nunca `Date`. Sem cartão, `ReferenceMonth` é o mês da data.
- Regra (`Domain/Billing/CardBilling.cs`): compra antes do dia de fechamento entra no fechamento do mês;
  no dia ou depois, no seguinte. Fechamento 31 em fevereiro vale o último dia do mês. Se o vencimento é
  depois do fechamento, a fatura vence no mesmo mês do fechamento; senão, no mês seguinte.
- Parcelado no cartão: a parcela k fica na fatura da compra + (k−1). Sempre ancore na data da compra
  (parcela 1), nunca recalcule a partir da data de uma parcela: dia 29–31 vira dia 28 em fevereiro e
  joga duas parcelas na mesma fatura. Fixo mensal calcula cada ocorrência pela própria data.
- Editar recalcula `ReferenceMonth` só se o cartão mudou ou se a data da ocorrência editada mudou.
- "Atribuir a um cartão" (`POST /api/transactions/assign-card`) só grava o `CardId` e **mantém o mês**:
  serve para quem já lançava a compra no mês do pagamento.
- **Fatura paga** (`CardBillPayment`, uma por cartão e mês da fatura): guarda só a data e o valor pago, e qualquer
  integrante marca, como na edição de cartões. Pagar **não cria lançamento**: as compras já são as despesas. Valor menor
  que o total é aceito e aparece como "faltou R$ X", sem levar o resto para a fatura seguinte. Rotas
  `GET api/cards/payments?year&month`, `PUT` e `DELETE api/cards/{id}/payments/{ano}/{mês}` (mês de 1 a 12). Em
  Cartões, a última fatura fechada (`useClosedBills`) fica visível até ser marcada ou até a próxima fechar: depois do
  vencimento mostra "venceu há N dias" e "Já pagou?". Em Transações, o resumo de faturas do mês (`BillSummary`) troca
  as datas de fechamento e vencimento por "Paga em DD/MM" (e "faltou R$ X") quando a fatura foi marcada. O aviso de vencimento do Início some quando a fatura é marcada e
  tem o botão "Já paguei"; fatura vencida não vira aviso no Início. A folha (`BillPaymentSheet`) é montada pela página,
  não pela linha do aviso, para não desmontar quando o aviso some.
- `features/cards/billing.ts` espelha a regra para a dica do formulário e o resumo de faturas. Mudou
  `CardBilling.cs`? Mude o espelho junto.
- Tela de Cartões: carrossel de cartões estilizados (`CardFace`) com a fatura **aberta** de cada um (a fatura onde
  cairia uma compra feita hoje: `billMonth(card, hoje)` + `billCycle`), e abaixo os detalhes do selecionado. O total
  sai do cache de lançamentos do mês (`useOpenBills`, mesma chave de `useMonthlyTransactions`), sem endpoint novo.
  Arquivar fica dentro do formulário, com confirmação; arquivados aparecem numa seção à parte com "Reativar".
- Cor do cartão: uma das 8 cores de `Application/Common/CardPalette.cs` (espelho em `features/cards/palette.ts`),
  validada no servidor. Sem cor no pedido, o servidor escolhe pela quantidade de cartões da família. O acabamento
  (`cardFinish`) escurece a cor para o texto branco passar de 4,5:1; não use a cor pura como fundo de texto.

## Migrations

- O startup aplica as migrations **automaticamente em qualquer ambiente**, inclusive no banco real.
  Por isso:
  - Revise sempre o arquivo gerado. O EF já gerou `DeleteData` das categorias do seed, que apagaria
    categorias usadas por lançamentos reais.
  - Coluna nova obrigatória em tabela com dados: adicione como nula, preencha com SQL na própria
    migration e só então torne obrigatória.
  - Teste contra uma base com dados no formato antigo antes de rodar no banco real. Sem Docker,
    `npm i embedded-postgres` sobe um Postgres descartável.
  - Faça backup antes de subir uma migration estrutural.
  - Se a API local aponta para o mesmo banco da produção, rodá-la com uma migration nova muda o banco
    antes do deploy, e o código antigo no ar pode quebrar (por exemplo, `ReferenceMonth` é NOT NULL sem
    default: o código antigo não consegue mais gravar lançamento). Faça o deploy logo em seguida.
- `20261111161047_Households.Down` lança `NotSupportedException` de propósito: desfazer juntaria os
  dados de todas as contas num espaço só. Volte por backup.

## Interface: regras de UX e cor

- **Marca**: o "p" de `components/ui/BrandMark.tsx` é a única fonte; no app use `Logo` (ícone + "poupi"
  em minúsculo), nunca um ícone genérico. O desenho é geométrico de propósito: círculo perfeito, haste e
  anel com o mesmo traço, moeda no centro exato. Ajuste mantendo essas três regras; a versão com espessuras
  diferentes e moeda deslocada foi recusada. Abaixo de 32px a moeda perde o aro. `public/favicon.svg` e os PNG (`icon-192`,
  `icon-512`, `icon-maskable-512` com fundo sangrado, `apple-touch-icon` de 180px sem cantos) saem do
  mesmo desenho: mudou a marca, gere todos de novo e suba o `?v=N` dos ícones no `index.html` e no
  `manifest.webmanifest` (o navegador guarda o favicon à parte e só busca de novo se o endereço mudar).

- **Paleta de identidade** (categorias e avatares): só estas 8 cores, validadas com o
  `validate_palette.js` da skill `dataviz` contra os fundos claro (`#ffffff`) e escuro (`#121a18`):
  `#3987e5`, `#d95926`, `#199e70`, `#c98500`, `#d55181`, `#008300`, `#9085e9`, `#e66767`.
  Não use a paleta padrão do Tailwind (índigo e violeta, rosa e vermelho ficam indistinguíveis).
  Mudou a paleta? Rode o validador de novo nos dois modos.
- **Gráficos**: receita e despesa usam `bg-chart-income`/`bg-chart-expense` (tokens com valor próprio
  no tema escuro), não `--income`/`--expense`, que são cores de texto. Verde × vermelho fica na faixa
  de alerta para daltonismo, então todo gráfico com os dois precisa de legenda e valores legíveis sem
  hover (no celular não existe hover).
- **Donut**: no máximo 6 fatias (as 5 maiores + "Outras" em cinza), com espaço entre fatias e legenda
  igual às fatias.
- Números grandes isolados sem `tabular-nums`; `tabular-nums` só onde números se alinham em coluna.
- Textos: use `plural()` (nunca "lançamento(s)"); valores negativos com o sinal de menos `−`.
- O cabeçalho do app já mostra o título da página: não repita o título num `h2` dentro dela.
- Select é sempre `components/ui/Select` (nunca `<select>` solto): seta própria, 46px nos formulários e
  `compact` (38px) em filtros, com `highlighted` quando o filtro está ativo. Inputs ao lado usam a
  mesma altura. Os temas definem `color-scheme`, para a lista aberta e o calendário seguirem o tema.
- Data é sempre `components/ui/DateField`: o visual é do app e o `<input type="date">` nativo fica
  invisível por cima, só para abrir o calendário do sistema. O campo nativo no Safari do iPhone ignora a
  altura e vaza a largura; não volte a estilizá-lo direto.
- No iPhone, `preventIosFocusZoom` (em `main.tsx`) põe `maximum-scale=1` no viewport, porque o Safari dá
  zoom ao focar campo com letra menor que 16px. Só no iOS: lá o zoom com dois dedos continua funcionando;
  no Android isso o bloquearia.
- Toda tela que carrega dados trata erro com `QueryError` ("Tentar de novo"), em vez de parecer vazia.
- Ordem do Início: Lançar rápido, saldo/receitas/despesas, avisos de fatura, primeiros passos, resumo do mês, fundador,
  gráfico e últimas transações. Os números do mês vêm antes dos cartões de incentivo para ficar na primeira tela.
- Filtros de Transações no celular: só "Filtros" (com o número de filtros ativos) e a ordem; o resto abre ao tocar.
- Telas de entrada (login, cadastro, senha) usam `AuthLayout`: à esquerda a `AuthShowcase` (título + celular
  com o app de demonstração, sempre claro via `data-theme="light"`, e o mês atual), à direita o formulário.
  O botão principal delas é `variant="strong"` (tokens `--cta`/`--cta-fg`: verde-tinta no claro, verde no escuro).
- Celular (390px):
  - Linha de lista é um botão que abre a edição; nada de ícones de ação espremendo o texto.
  - Ação destrutiva fica dentro do formulário e sempre pede confirmação.
  - Grupos de botões quebram de linha (`flex-wrap` + `ml-auto`), não vazam da tela.
- Rótulos de conta dependem do plano: "Conta individual" no individual, "Família · Admin" ou
  "Família · Membro" no família (`features/household/useAccount.ts`).
- Para revisar visualmente, suba a API contra um Postgres descartável com dados de demonstração e
  capture telas com `playwright-core` usando o Chrome instalado (`channel: 'chrome'`), em 390px e
  1280px, nos dois temas. O limite global da API (150 req/min por IP; o preflight `OPTIONS` não conta) ainda
  derruba capturas em sequência: dê a cada contexto do navegador um `X-Forwarded-For` próprio
  (`extraHTTPHeaders`) ou espaçe as rodadas.
- Modal e folha: `role="dialog"`, `aria-modal="true"` e `aria-labelledby` apontando para o título. Rótulo de
  campo solto usa `htmlFor`; o `TextField` já liga rótulo, campo e mensagem de erro.

## Adicionar à tela inicial

- `features/install`: aviso no topo (só celular, some por 30 dias ao dispensar) e item fixo em "Mais".
  Não aparece quando o app já roda como ícone (`display-mode: standalone`) nem no Capacitor.
- Primeiro acesso pelo celular: a `InstallSheet` abre sozinha uma vez por aparelho (`lf.install-welcome-shown`),
  1,5 s depois de entrar. Nenhum navegador instala sem o toque da pessoa: o máximo é essa folha.
- Android: com `beforeinstallprompt`, a folha mostra "Instalar agora" (janela nativa, só pode ser chamada
  num toque); sem ele, o passo a passo pelo menu. iOS não tem instalação programática: sempre o passo a passo.
- Orientação: o manifesto **não** fixa `orientation`, senão o tablet fica preso em pé. O app instalado em celular (lado
  menor da tela abaixo de 600px) fica em pé por `keepPhonesInPortrait` (`screen.orientation.lock`); onde a trava não
  existe (iOS), ele falha em silêncio e o aparelho gira. App já instalado só pega mudança do manifesto quando o Chrome
  atualiza o ícone (até um dia) ou reinstalando.
- `public/sw.js` existe só para o Chrome liberar a janela nativa (o critério exige service worker com
  `fetch`). Ele **não guarda o app em cache**: só intercepta navegação, vai sempre à rede e, sem internet,
  mostra `offline.html`. Não acrescente cache de assets sem estratégia de atualização: prende a versão
  antiga no celular depois do deploy. Registro só em produção e fora do Capacitor
  (`registerServiceWorker.ts`). Conferir instalabilidade: `Page.getInstallabilityErrors` no Chrome deve vir vazio.

## Site de vitrine (`site/`)

- Página única que conta um novembro da Marina (e do Lucas, no plano família) com o app real no celular. Visual
  aprovado no protótipo de 2026-11-16; decisões de design na memória do projeto. Os botões levam a `/register` e
  `/login` do app (`src/data/site.ts`).
- **Todo número sai de `src/data/story.ts`** (lançamentos, totais, fatura, categorias, integrantes). Mudou um valor?
  Mude ali; as cenas e o texto dos painéis calculam a partir dele, e os números precisam bater entre as cenas
  (dia 16: saldo R$ 3.995,10; dia 30: despesas R$ 2.497,70).
- Duas montagens de cada cena:
  - **Parada** (padrão do HTML): sem JS ou tela com menos de 600px de altura (celular deitado). Painéis empilhados
    e o celular no estado final.
  - **Animada**: classe `is-animated` no `<html>` (posta no `<head>` por `ANIMATED_QUERY`, de `scripts/motion.ts`).
    **Rolagem livre, nada prende a tela** (sem ScrollTrigger, de propósito: as cenas presas davam trancos com mouse
    de roda e saíam de sincronia no iPhone). O celular fica fixo com `position: sticky` (ao lado no desktop, num
    bloco no topo no celular) e cada etapa de texto que passa da linha de ativação leva a linha do tempo da cena até
    o rótulo daquela etapa (`tweenTo` em `runChapter`), em tempo, não preso à rolagem. Rolar rápido só leva ao estado
    certo. Com movimento reduzido, a mesma montagem com trocas instantâneas.
  - O topo toca sozinho uma vez quando o celular dele fica mais da metade visível; "Ver de novo" repete.
  - Ao trocar de modo (redimensionar), o script restaura o HTML original de cada cena e monta de novo.
- No celular, o bloco fixo mostra a faixa do mês e uma janela do celular, e a "câmera" desce pelo celular (`pan` em
  `scenes.ts`) em vez de encolhê-lo, para o texto do app continuar legível. Os textos passam por baixo do bloco.
- O script das cenas espera as folhas de estilo (`whenStylesReady`): o Safari pode rodar o módulo antes de aplicar o
  CSS, e a animação gravaria o estado sem estilo como ponto de partida.
- A tela do app é desenhada em 390×844 e escalada por `--k` (largura da tela ÷ 390). Sem JS, `--k` sai de `--pw-n`.
- Páginas legais: `/termos/` e `/privacidade/` (layout `src/layouts/Legal.astro`). O texto descreve o que o app faz
  de verdade (dados guardados, validade de sessão e convites, provedores Render, Neon, Cloudflare e Brevo, nenhum
  cookie). Mudou algo disso no app? Atualize a política e a data `LEGAL_UPDATED`
  em `src/data/site.ts`. O cadastro e o aceite de convite no app linkam as duas páginas (`LegalConsent`, `env.siteUrl`).
- O único script de fora é o **Web Analytics da Cloudflare**, ligado no painel para a zona `seupoupi.com.br` (site e
  app): a Cloudflare injeta `static.cloudflareinsights.com/beacon.min.js` no HTML e ele envia para `/cdn-cgi/rum` do
  próprio domínio a página sem a query, navegador, sistema e tempos; sem cookie nem armazenamento. O usuário decidiu
  mantê-lo em 2026-12-04, e a política descreve isso ("Estatísticas de visita" e "Cookies e navegador"). O CSP do app
  libera só esse host em `script-src`. Fora isso, o app serve a própria fonte (`@fontsource-variable/inter`); não
  carregue fonte, script ou estilo de CDN sem pôr na política.
- Ainda não há CNPJ nem redes sociais: o rodapé não mostra esses itens. O e-mail de contato (`CONTACT_EMAIL`,
  `contato@seupoupi.com.br`, encaminhado pelo Email Routing da Cloudflare) e o nome do responsável (`OWNER_NAME`, ainda
  `null`) ficam em `src/data/site.ts`.
- Revisão visual: `astro preview` e capturas com `playwright-core` em 360×640, 390×664 (iPhone com a barra do Safari),
  768×1024, 844×390, 1024×768, 1366×657, 1440×900 e 1920×1080, nos dois temas e com movimento reduzido, e no WebKit
  (`webkit` do Playwright com `devices['iPhone 12']`) para pegar diferenças do Safari. Confira rolagem horizontal zero,
  o estado do celular em cada etapa e a ida rápida até o fim e de volta ao topo.
- `public/og.png` é uma captura do topo; mudou o topo, gere de novo.
- Cloudflare Pages `poupi-site`: raiz `site`, build `npm run build`, saída `dist`, `NODE_VERSION=24` (o Astro 7
  exige Node 22.23.4 ou mais). O Cloudflare instala com `npm ci` do npm 10, que recusa lock gerado pelo npm 11
  (dependência opcional `@emnapi/*` do `@astrojs/check`). Mexeu em dependência do site? Atualize o lock com
  `npx npm@10.9.9 install` e confira com `npx npm@10.9.9 ci --dry-run`.

## Infra (planos grátis do Render e do Neon)

- Endereços: site em `seupoupi.com.br` (Pages `poupi-site`), app em `app.seupoupi.com.br` (Pages `poupi`), API no
  `onrender.com`. DNS na Cloudflare. `poupi.pages.dev` e `poupi-site.pages.dev` continuam no ar: não os tire do CORS
  nem desligue, porque há ícones na tela inicial e links de e-mail antigos apontando para eles.
- O Render grátis desliga a API depois de 15 minutos sem acesso; a primeira requisição depois disso levou 23 s
  (medido em 2026-11-25). O Worker `infra/keepalive` chama `GET /health` a cada 10 minutos das 6h à meia-noite de
  Brasília (`*/10 0-2,9-23 * * *` em UTC). Fora desse horário a API dorme de propósito: o Render dá 750 horas grátis
  por mês para a conta inteira, e ligada 24 horas ela gastaria 720 a 744. Assim fica perto de 570.
- O ping tem que ser no `/health`, que **não toca o banco**. Um ping que consultasse o banco manteria o Neon acordado
  e gastaria os 100 CU-horas grátis no meio do mês, suspendendo o banco. O Neon dorme depois de 5 minutos e acorda em
  menos de 1 s; deixe-o dormir.
- O mesmo Worker chama a rotina de avisos às 9h de Brasília (ver "Avisos por e-mail"), dentro da janela em que a API
  está acordada. O segredo `JOB_KEY` do Worker (`npx wrangler@4 secret put JOB_KEY`) tem que ser igual a
  `Notifications__JobKey` no Render. Os logs do Worker ficam guardados por 3 dias (`[observability]` no
  `wrangler.toml`, em Observability no painel); a rotina deixa a linha "avisos do dia: 200 {…}" com as contagens.
- Publicar ou mudar o Worker: `cd infra/keepalive && npx wrangler@4 deploy` (pede `npx wrangler@4 login` na primeira
  vez). Teste local: `npx wrangler@4 dev --test-scheduled` e `curl "http://127.0.0.1:8787/__scheduled?cron=*/10+*+*+*+*"`.

## Front: armadilhas conhecidas

- Trocar de página volta ao topo (`useScrollToTopOnNavigate`, no `AppLayout`); o voltar do navegador mantém a posição.
- O cache do TanStack Query é limpo em login, cadastro e logout (`AuthContext`). Com `staleTime` de 5
  minutos, sem isso a próxima conta no mesmo navegador veria os dados da anterior.
- Se o sucesso de uma mutation faz a própria página se redirecionar (por exemplo, a página depende do
  plano que acabou de mudar), toast e navegação vão no `onSuccess` do `useMutation`, não no
  `mutate(...)`: os callbacks do `mutate` são descartados quando o componente desmonta. Modelo:
  `features/household/useChangePlan.ts`.

## Segurança: o que já foi verificado (review de 2026-11-11)

- Sem SQL injection: todo acesso é LINQ parametrizado; os dois SQL crus (migrations `Households` e
  `HouseholdPlan`) usam só constantes.
- Sem XSS: nenhum `dangerouslySetInnerHTML`, `innerHTML` ou `eval`; os e-mails escapam HTML.
- Isolamento entre famílias conferido em todos os controllers; ID de outra família responde 404.
- JWT HMAC-SHA256 com chave de no mínimo 32 bytes, emissor, audiência e validade conferidos.
- Tokens de convite e de troca de senha: 256 bits, guardados como hash, uso único, com validade.
- Toda requisição autenticada revalida usuário, família e papel no banco (`OnTokenValidated`).
- Refresh tokens vencidos são apagados a cada emissão de sessão.
- Convites: dizem quem convidou, podem ser recusados e não prendem o e-mail de quem nunca aceitou.
- Revisão de 2026-12-04:
  - Cabeçalhos do app em `frontend/public/_headers` (Cloudflare Pages): CSP sem `unsafe-inline`,
    `frame-ancestors 'none'`, HSTS e `nosniff`. O `connect-src` lista o endereço da API: mudou o host da API
    (`VITE_API_URL`), mude ali junto, senão o app para de falar com ela. Nada de `<script>` ou `<style>` inline no
    `index.html`; o `style={...}` do React passa. `script-src` libera só `static.cloudflareinsights.com` (Web Analytics).
  - CORS com `SetPreflightMaxAge` de 2 horas, e o preflight fica fora do limite global. Antes, cada chamada
    autenticada gastava duas vezes da cota de 150 por minuto, que uma família atrás do mesmo roteador divide.
  - `System.Security.Cryptography.Pkcs` fixado em 10.0.15 no `Poupi.Infrastructure.csproj` (a 10.0.0, que vinha
    pelo MailKit, tinha alerta). Quando o MailKit trouxer versão corrigida, a referência pode sair.
  - `npm audit --omit=dev` do front sem alertas. Os que sobram são só de ferramentas de build (Capacitor CLI,
    ESLint) e não vão para o navegador.

## Pendências conhecidas

Pontos válidos dos reviews de código e de segurança de 2026-11-11 que ainda não foram resolvidos.

1. **Enumeração de e-mail.** O 409 do cadastro e de criar/editar integrante revela se um e-mail tem conta.
   Cadastro e criação têm limite de taxa; edição não.
2. **Corrida na trava de último admin.** Dois admins rebaixando um ao outro ao mesmo tempo podem passar
   os dois pela checagem. Correção: transação serializável ou lock na família.
3. **Isolamento feito à mão.** Depende de passar `householdId` em todo método. Alternativa mais robusta:
   `HasQueryFilter` global por família, com cuidado nos fluxos de autenticação.
4. **Navegação depende de `GET /api/household`.** Enquanto carrega, ou se falhar, "Integrantes" e
   "Modo família" somem do menu. Alternativa: devolver o plano junto do usuário no login e no `/me`.
5. **Proxy reverso.** `KnownProxies`/`KnownIPNetworks` são limpos, então um `X-Forwarded-For` forjado muda
    a chave do limite de taxa. Em produção, configure o proxy conhecido.
6. **Sem testes automatizados.** O `backend/tests/` previsto no plano não existe; os cenários de
    isolamento foram testados à mão contra um Postgres descartável.
