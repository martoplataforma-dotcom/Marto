# Marto Ops → Marto — Integration Master

> Fonte oficial de controle da incorporação progressiva do Marto Ops ao Marto. A migração não deve depender da memória de uma conversa.

## 1. Estado seguro inicial

- Repositório: `martoplataforma-dotcom/Marto`
- Branch principal protegida: `main`
- Commit-base confirmado no PC e no GitHub: `2dffa2e5fd31f760ca45d43b316479d4e64dfe14`
- Commit-base: `Ajusta navegação e limpeza da gestão de produtos`
- Branch de trabalho: `feat/marto-ops-integration`
- A branch foi criada e publicada no GitHub a partir do mesmo commit-base.
- Regra: não desenvolver a incorporação diretamente na `main`.

## 2. Fonte funcional do Ops

Versão-base inicialmente inventariada:

`Marto-Ops-Store5-ABRIR-ESTE-v230-candidata-paulineris-rj-suspenso(1).html`

A v230 é um marco de referência, não um congelamento do Ops.

O HTML continua sendo usado no trabalho e pode evoluir para v231, v232, v233 etc.
Cada nova versão relevante deverá ser comparada e registrada no `OPS_CHANGELOG.md`.

## 3. Direção arquitetural

O HTML não será incorporado como uma ilha permanente.

Direção:

`Next.js → API/backend → regras de negócio → PostgreSQL`

Princípio:

> Não criar um segundo sistema dentro do Marto. Expandir a arquitetura existente com os domínios e regras maduras validadas no Ops.

## 4. Estratégia de migração

Migração progressiva no estilo Strangler Pattern:

- o HTML continua vivo enquanto módulos equivalentes ainda não estiverem validados no Marto;
- módulos são migrados um por vez;
- cada módulo é testado no trabalho real;
- depois de validado no Marto, novas melhorias desse módulo passam a ser feitas diretamente no Marto;
- o HTML completo só é aposentado no final.

Fluxo:

`Ops atual → comportamento válido → separar dados/regras/interface → incorporar → testar → validar → retirar somente a parte substituída`

## 5. Princípios aprovados

### 5.1 Pedido canônico

Existe um único `Order` do Marto independentemente da origem da venda.

Não criar `PedidoML`, `PedidoShopee` ou `PedidoOps` como cópias paralelas do mesmo pedido.

### 5.2 Canais

Mercado Livre, Shopee, site próprio, Marto e outros são canais de venda.

Modelo conceitual:

`Merchant → SalesChannel → ExternalOrderReference → Order → Operação`

### 5.3 Merchant e contas de canal

O `Merchant` representa o lojista/empresa dentro do Marto.

Uma conta conectada de marketplace é um `SalesChannel` pertencente ao `Merchant`, e não um `Merchant` separado.

Cada `SalesChannel` possui identidade própria e pode ter um nome livre definido pelo usuário.

No modelo atual:

- `SalesChannel.id` identifica internamente o canal conectado;
- `SalesChannel.type` identifica a plataforma, como `MERCADO_LIVRE`;
- `SalesChannel.name` é apenas o nome de exibição escolhido pelo usuário;
- `SalesChannel.externalAccountId` identifica a conta correspondente na plataforma externa.

A lógica de integração nunca deve depender de `SalesChannel.name`.

Nomes de lojas, contas-piloto, ambientes de teste ou nomes escolhidos pelos usuários não podem ser hard-coded na arquitetura.

A mesma integração Mercado Livre deve funcionar para qualquer `SalesChannel` cujo tipo seja `MERCADO_LIVRE`, independentemente do nome escolhido para a conta.

### 5.4 Equipe e permissões

Funcionários não devem compartilhar o login principal do Merchant nem credenciais de contas externas conectadas.

Direção:

`User → MerchantMember/Membership → Merchant → Role/Permissions`

Permissões devem ser validadas no backend.

#### Fronteira arquitetural confirmada para a Etapa 4

A relação atual:

`Merchant.userId`

permanece representando o proprietário principal do `Merchant`.

Ela não deverá ser substituída indiscriminadamente por membership, porque hoje também participa de responsabilidades que não pertencem automaticamente a funcionários da operação, incluindo identificação do recebedor financeiro em fluxos existentes de pagamento e payout.

Equipe operacional e propriedade da empresa são conceitos distintos.

A futura estrutura de membership deverá permitir que outros `User` possuam acesso explícito a um `Merchant` sem:

- compartilhar o login do proprietário;
- assumir a titularidade do `Merchant`;
- tornar-se recebedor financeiro automaticamente;
- receber acesso a credenciais externas;
- depender apenas do `RoleCode` global do usuário.

`RoleCode` continua representando o papel global do usuário dentro do ecossistema Marto.

Membership/permissões representarão o escopo de atuação desse usuário dentro de um `Merchant` específico.

Portanto:

`papel global do usuário ≠ permissão operacional dentro da empresa`

A autorização operacional futura deverá ser capaz de responder, no backend:

1. qual usuário está autenticado;
2. qual `Merchant` está sendo acessado;
3. se o usuário é o proprietário ou possui membership válido naquele `Merchant`;
4. quais ações aquele contexto está autorizado a executar.

O proprietário deverá possuir acesso integral à própria operação.

#### Decisão do contrato mínimo sobre o proprietário

Na primeira versão da Etapa 4, o proprietário não precisará possuir uma linha duplicada em `MerchantMember`.

`Merchant.userId` continuará sendo a fonte autoritativa para identificar o proprietário principal.

Portanto:

- proprietário do Merchant → identificado por `Merchant.userId`;
- membro adicional da equipe → identificado por `MerchantMember`;
- o proprietário terá acesso operacional integral à própria empresa;
- um usuário que já seja `Merchant.userId` daquele Merchant não deverá receber um `MerchantMember` redundante para o mesmo Merchant;
- a futura camada de autorização deverá tratar owner e member por uma política única de acesso, sem exigir que ambos sejam persistidos da mesma forma.

Essa decisão evita duas fontes persistentes concorrentes para propriedade da empresa e permite evolução aditiva da estrutura atual.

Se no futuro houver necessidade comprovada de materializar o proprietário também como membership — por exemplo, para algum mecanismo específico de auditoria ou billing — isso deverá ocorrer em migration própria, com regra explícita de consistência.

Limites de usuários por plano e contabilização de seats não fazem parte deste primeiro contrato estrutural.

Nenhum membro adicional deverá substituir `Merchant.userId` em fluxos financeiros apenas por possuir acesso operacional.

Os usos atuais de `merchant.userId` deverão ser classificados antes da migração:

- usos de propriedade/titularidade/recebimento financeiro devem permanecer associados ao proprietário;
- usos utilizados apenas como autorização operacional deverão evoluir para a futura camada de membership/permissões.

A evolução deverá ser aditiva e compatível com o comportamento atual do proprietário.

Neste checkpoint ainda não serão criados:

- model Prisma de membership;
- enum de permissões;
- migration;
- endpoint de convite;
- endpoint de gestão de equipe;
- alteração no `RolesGuard`;
- alteração nos controllers de Merchant;
- alteração nos fluxos de pagamento ou payout;
- interface web de equipe.

Primeiro será definido e auditado o contrato mínimo de domínio da equipe e das permissões.

#### Definição — contrato mínimo de MerchantMember v1

`MerchantMember` representará o vínculo operacional entre um usuário adicional e um `Merchant`.

O primeiro modelo deverá possuir conceitualmente:

- `id`;
- `merchantId`;
- `userId`;
- `role`;
- `status`;
- `createdAt`;
- `updatedAt`.

Relações:

- `MerchantMember.merchantId → Merchant.id`;
- `MerchantMember.userId → User.id`;
- `Merchant → MerchantMember[]`;
- `User → MerchantMember[]`.

Invariante estrutural obrigatória:

`(merchantId, userId) = UNIQUE`

Um mesmo usuário não poderá possuir memberships duplicados dentro do mesmo Merchant.

O mesmo usuário poderá, porém, participar de Merchants diferentes, desde que exista membership explícito em cada empresa.

O proprietário identificado por `Merchant.userId` não deverá possuir membership redundante no mesmo Merchant nesta primeira versão.

#### Lifecycle mínimo

`MerchantMember.status` deverá controlar se o vínculo concede acesso operacional.

O contrato inicial deverá distinguir pelo menos:

- `ACTIVE` → membership válido para autorização;
- `INACTIVE` → membership mantido para histórico, mas sem conceder acesso.

O fluxo normal de remoção de acesso deverá preferir desativação do vínculo em vez de apagar silenciosamente o histórico da relação.

Convites ainda não pertencem a `MerchantMember`.

Uma futura estrutura de convite poderá existir separadamente para representar alguém que ainda não aceitou ou ainda não possui vínculo ativo.

Neste checkpoint não será criado `MerchantInvitation`.

#### Papel dentro do Merchant

O papel do membro pertence ao contexto daquele Merchant e não deve reutilizar semanticamente `RoleCode` como se fossem a mesma coisa.

`RoleCode` e membership possuem responsabilidades independentes:

- `RoleCode` representa papéis globais do usuário no ecossistema Marto;
- `MerchantMember` representa autorização organizacional dentro de um `Merchant` específico.

Um membro adicional da equipe não deverá precisar receber `RoleCode.MERCHANT` apenas para trabalhar dentro de um Merchant ao qual possui acesso válido.

Criar, ativar, alterar ou desativar um `MerchantMember` não deverá, por consequência automática:

- alterar `User.activeRole`;
- criar ou remover `UserRole`;
- criar outro `Merchant`;
- transformar o membro em proprietário da empresa;
- transformar o membro em recebedor financeiro.

Da mesma forma, possuir `RoleCode.MERCHANT` sem ser proprietário nem possuir membership válido não concede acesso operacional a um Merchant de terceiros.

Se o campo do membership for chamado `role`, seu domínio deverá ser específico da equipe do Merchant, por exemplo um futuro `MerchantMemberRole`, e não `RoleCode`.

Exemplo conceitual:

um usuário pode possuir seus próprios papéis globais no Marto e, independentemente deles, possuir um papel operacional específico dentro de determinado Merchant por meio do membership.

A enumeração final dos papéis e a matriz `papel → permissões` serão definidas no próximo checkpoint documental antes da implementação Prisma.

Até essa definição existir, não deverão ser inventados papéis diretamente no schema.

#### Regra de autorização resultante

Para acessar operação interna de um Merchant, a futura camada de autorização deverá seguir conceitualmente:

1. identificar o usuário autenticado;
2. identificar o Merchant alvo;
3. se `Merchant.userId === userId`, autorizar como proprietário;
4. caso contrário, localizar `MerchantMember` por `(merchantId, userId)`;
5. exigir membership `ACTIVE`;
6. validar a permissão necessária para a ação;
7. negar por padrão quando nenhuma dessas condições for satisfeita.

Possuir apenas `RoleCode.MERCHANT` não será suficiente para acessar qualquer Merchant arbitrariamente.

A autorização deverá sempre permanecer vinculada ao Merchant correto.

#### Exclusões deste micro-checkpoint

Ainda não serão definidos ou implementados:

- enum final de papéis de equipe;
- matriz de permissões;
- convites;
- limite de membros por plano;
- cobrança por seat;
- endpoints de equipe;
- guards de membership;
- mudanças nos controllers atuais;
- mudanças nos fluxos financeiros;
- schema Prisma;
- migration;
- UI.

O próximo checkpoint da Etapa 4 deverá definir os papéis mínimos e as permissões operacionais necessárias antes de qualquer alteração no banco.

### 5.5 Visões derivadas

`Dossiê`, `Hoje`, `Central Operacional`, `Pós-venda/SLA` e dashboards devem ler fatos canônicos, não criar cópias paralelas quando isso não for necessário.

Exemplo:

`Order + OrderEvent + Shipment + Cotação + Assistência + Devolução + Conferência → Dossiê`

## 6. Fundação existente que deve ser reutilizada

- `Merchant`
- `Product`
- `Order`
- `OrderItem`
- `OrderEvent`
- `Shipment`
- `ShipmentEvent`
- `ShipmentIncident`
- `Transporter`
- `TransporterRateTable`
- `DeliveryProof`
- autenticação existente
- base atual de roles
- estruturas existentes de pagamento/financeiro

Regra: evoluir quando adequado, em vez de duplicar.

## 7. Blocos previstos

- `SalesChannel`
- `ExternalOrderReference`
- `MerchantMember` / permissões
- `FreightQuote`
- `FreightProposal`
- CT-e / conferência / reconciliação de frete
- `AssistanceCase`
- `ReturnCase` mais rico que o MVP atual
- estruturas de tarefa/SLA somente se houver fato persistente real

Os nomes finais podem ser ajustados antes de cada implementação.
Não criar model apenas porque existe uma tela com esse nome no HTML.

## 8. SalesChannel — desenho conceitual

Campos previstos:

- `id`
- `merchantId`
- `type`
- `name`
- `externalAccountId`
- `status`
- `lastSyncedAt`
- `createdAt`
- `updatedAt`

Tipos iniciais previstos:

- `MARTO`
- `MERCADO_LIVRE`
- `SHOPEE`
- `SITE`
- `AMAZON`
- `MAGALU`
- `OTHER`

Um Merchant pode possuir mais de uma conta no mesmo marketplace.

Credenciais, tokens, secrets e senhas não ficam diretamente em `SalesChannel`.

## 9. ExternalOrderReference — desenho conceitual

Campos previstos:

- `id`
- `orderId`
- `salesChannelId`
- `externalOrderId`
- `externalStatus`
- `externalCreatedAt`
- `externalUpdatedAt`
- `lastSyncedAt`
- `metadata` mínima específica do canal
- `createdAt`
- `updatedAt`

Regra obrigatória:

`(salesChannelId, externalOrderId) = UNIQUE`

O mesmo pedido externo sincronizado novamente atualiza o mesmo `Order` e nunca cria duplicata.

## 10. Dados canônicos x dados do canal

> Informação universal da operação pertence ao Marto; informação específica de uma plataforma fica na camada do canal/conector.

Evitar campos específicos de marketplace diretamente no `Order`, como `mlOrderId`, `mlShippingId`, `shopeeOrderId` etc.

`metadata` externa deve conter apenas o necessário, não a resposta completa da API sem critério.

## 11. Regras de sincronização

Fluxo:

`Canal → Conector → Normalização → localizar referência externa → criar/atualizar Order → registrar mudanças relevantes`

Garantias:

1. mesmo pedido externo → mesmo `Order`;
2. sincronização repetida → atualiza, não duplica;
3. evento antigo não deve regredir estado novo;
4. marketplace não deve apagar fatos operacionais internos do Marto;
5. resposta incompleta ou erro de sincronização não deve apagar dados válidos existentes;
6. webhook, sincronização manual e periódica devem usar o mesmo motor interno;
7. não gerar `OrderEvent` sem mudança relevante;
8. criação de `Order` + `ExternalOrderReference` deve ser atômica/transacional.

O canal controla identidade/status/datas/fatos externos.

O Marto controla cotação, decisão logística, coleta, CT-e, conferência, custos, assistência, devolução, notas, SLA e decisões operacionais.

## 12. Regra crítica de cotações

`estimativa/referência ≠ proposta oficial`

Estimativa não é confirmação oficial e não deve liberar uso/coleta.

Proposta oficial deve conter pelo menos:

- valor;
- número da cotação;
- prazo.

A proposta escolhida pode alimentar `Shipment`, mas `Shipment` não substitui o histórico de cotação.

## 13. Regra crítica de frete e conferência

Manter separados:

- valor estimado;
- valor oficialmente cotado/contratado;
- valor cobrado;
- custo efetivo;
- CT-e/documento;
- divergência;
- estorno/reembolso quando aplicável.

Nunca sobrescrever o valor contratado com o valor posteriormente cobrado.

## 14. Ordem segura de implantação

1. proteção do estado atual;
2. canais de venda;
3. pedido canônico para pedidos externos;
4. equipe e permissões;
5. cotações;
6. expedição, coleta e rastreamento;
7. assistência, devolução e pós-venda;
8. CT-e, Conferência e Financeiro operacional;
9. Dossiê, Hoje, Central e dashboards derivados.

Cada etapa deve ser aditiva, testada e registrada antes da próxima.

## 15. Evolução do HTML durante a migração

- continuar versionando o Ops (`v230`, `v231`, `v232`...);
- não substituir versões antigas pelo mesmo nome;
- comparar novas versões com a última base considerada;
- registrar deltas relevantes no `OPS_CHANGELOG.md`;
- classificar mudanças como bug, regra operacional, melhoria visual ou função nova;
- verificar se afetam módulo não migrado, em migração ou já migrado;
- não alterar o Marto automaticamente só porque o HTML mudou.

Quando um módulo estiver validado no Marto e em uso real, melhorias novas desse módulo passam a ser feitas diretamente no Marto.

## 16. Protocolo por micro-etapa

1. definir escopo;
2. confirmar arquivos/models afetados;
3. alterar somente na branch de integração;
4. rodar testes relevantes;
5. verificar regressões;
6. registrar resultado neste documento;
7. criar commit identificável;
8. só então avançar.

> Nunca avançar para a etapa seguinte sem registrar o estado da etapa anterior.

## 17. Status

- [x] Inventário macro do Ops v230
- [x] Comparação DB/API atual do Marto x Ops
- [x] Núcleo Merchant + SalesChannel + Order canônico
- [x] Blocos de domínio faltantes definidos conceitualmente
- [x] Ordem segura de implantação
- [x] PC e GitHub confirmados no mesmo commit-base
- [x] Branch `feat/marto-ops-integration` criada e publicada
- [x] Desenho de `SalesChannel`
- [x] Desenho de `ExternalOrderReference`
- [x] Separação canônico x específico do canal
- [x] Regras mínimas de sincronização/idempotência
- [x] `INTEGRATION_MASTER.md` salvo no repositório
- [x] `OPS_CHANGELOG.md` salvo no repositório
- [x] Marco de documentação commitado e enviado ao GitHub
- [x] Implementar `SalesChannel` + `ExternalOrderReference` no Prisma
- [x] Validar schema Prisma
- [x] Criar e revisar migration Prisma
- [x] Aplicar migration no banco local de desenvolvimento
- [x] Confirmar banco sincronizado com `prisma migrate status`
- [x] Gerar Prisma Client
- [x] Validar alterações com `git diff --check`
- [x] Rodar build da API
- [x] Registrar resultado da primeira implementação
- [x] Commitar e enviar a primeira implementação ao GitHub

## 18. Último ponto confirmado

### PASSO 4A — canais e referência externa — concluído

Primeira implementação estrutural da integração concluída, validada, commitada e enviada ao GitHub.

**Commit técnico confirmado:** `5bc6949` — `feat(db): adiciona canais de venda e referência de pedidos externos`

Implementado:

- `SalesChannelType`
- `SalesChannelStatus`
- `SalesChannel`
- `ExternalOrderReference`
- relação `Merchant -> SalesChannel[]`
- relação `Order -> ExternalOrderReference[]`

Garantias:

- `(merchantId, type, externalAccountId)` é único;
- `(salesChannelId, externalOrderId)` é único;
- pedidos externos permanecem vinculados ao `Order` canônico;
- nenhuma coluna específica de Mercado Livre ou Shopee foi adicionada ao `Order`;
- nenhuma tabela ou coluna existente foi removida.

Migration:

`20260905010401_add_sales_channels_external_order_reference`

A migration foi revisada, aplicada no PostgreSQL local e validada com `prisma migrate status`.

Validações realizadas:

- `prisma validate` — aprovado;
- migration SQL revisada — aprovada;
- migration aplicada — aprovada;
- Prisma Client v6.19.1 regenerado — aprovado;
- `git diff --check` — aprovado;
- build da API NestJS — aprovado.

---

### PASSO 4B — suporte estrutural a pedido externo

A base estrutural necessária para permitir pedidos externos no `Order` canônico foi implementada e validada localmente.

Esta etapa ainda não integra Mercado Livre, Shopee ou outro marketplace e ainda não implementa o motor de sincronização/importação. Ela prepara o modelo canônico para receber esses pedidos sem criar dados falsos ou duplicar entidades.

### Implementado no `Order`

Foram adicionados snapshots opcionais para representar comprador e destinatário externos sem exigir a criação de um `User` Marto:

- `buyerNameSnapshot`
- `buyerContactSnapshot`
- `recipientNameSnapshot`
- `destinationAddressSnapshot`

Regra:

- comprador externo pode existir com `Order.userId = null`;
- não criar usuário fictício apenas para importar venda externa;
- comprador e destinatário podem ser pessoas diferentes;
- dados sensíveis devem ser armazenados somente quando necessários e realmente fornecidos.

### Implementado no `OrderItem`

`OrderItem.productId` passou de obrigatório para opcional.

Também foram adicionados:

- `titleSnapshot`
- `skuSnapshot`
- `variationSnapshot`

Regra:

- venda nativa Marto continua usando `productId`;
- item externo já conciliado com catálogo Marto pode usar `productId`;
- item externo ainda não conciliado pode ter `productId = null`;
- não criar `Product` fictício apenas para conseguir importar um item externo;
- o snapshot preserva o que efetivamente foi vendido independentemente de alterações futuras no cadastro do produto.

Pedidos nativos do Marto passaram também a registrar `titleSnapshot` a partir do título atual do `Product`.

### Compatibilidade da API

O fluxo nativo atual de checkout continua exigindo `productId`.

Foram ajustadas somente as leituras afetadas pela nova nulabilidade:

- `OrdersService.getOrderById()` ignora `productId = null` ao consultar produtos e continua retornando o item normalmente;
- o resumo de serviços aceita `productId: string | null`;
- `FactoriesService.topProductsForMe()` ignora itens ainda sem `productId`, pois eles não estão vinculados a um produto Marto e não devem entrar no ranking de produtos da fábrica.

### Migration

`20260905184105_support_external_order_items_buyers`

SQL revisado antes da aplicação.

A migration contém somente:

- adição dos snapshots no `Order`;
- adição dos snapshots no `OrderItem`;
- alteração de `OrderItem.productId` para permitir `NULL`.

Nenhuma tabela ou coluna existente foi removida.

A migration foi aplicada no PostgreSQL local.

`prisma migrate status` confirmou:

`65 migrations found in prisma/migrations`

`Database schema is up to date!`

### Validações realizadas

- schema Prisma validado antes da migration;
- migration criada inicialmente com `--create-only`;
- SQL da migration revisado manualmente;
- migration aplicada com sucesso;
- Prisma Client v6.19.1 regenerado automaticamente pelo `prisma migrate dev`;
- `git diff --check` — aprovado;
- build da API NestJS — aprovado.

Durante o primeiro build após tornar `productId` opcional, o TypeScript identificou dois usos em `FactoriesService.topProductsForMe()` que ainda assumiam `productId` obrigatório.

Esses pontos foram corrigidos para excluir itens sem vínculo de produto Marto do ranking. Depois da correção, o build da API foi executado novamente e concluído sem erros.

### Estado atual do PASSO 4B

A estrutura canônica necessária para representar:

`pedido externo + item externo + comprador externo`

está implementada e validada localmente.

Ainda falta implementar o fluxo interno que receberá um pedido externo normalizado e fará a criação/atualização transacional do `Order` + `ExternalOrderReference`.

Portanto, o PASSO 4B ainda não deve ser considerado completamente encerrado.

### Checkpoint — contrato normalizado e motor interno somente-leitura

Foi definido o contrato interno genérico:

- `NormalizedExternalOrderInput`
- `NormalizedExternalOrderItem`

O contrato não depende de Mercado Livre, Shopee ou qualquer marketplace específico.

Também foi criado o esqueleto de `ExternalOrderIngestionService`.

Nesta fase o motor:

- valida `salesChannelId`;
- valida `externalOrderId`;
- localiza o `SalesChannel`;
- deriva o `merchantId` a partir do próprio canal;
- localiza `ExternalOrderReference` pela chave única `(salesChannelId, externalOrderId)`;
- classifica a entrada como `create`, `update` ou `ignored_stale`;
- usa `externalUpdatedAt` para impedir regressão quando uma atualização comprovadamente mais antiga chega depois de uma mais recente.

Ainda não existe qualquer escrita no banco nesse serviço.

O serviço ainda:

- não cria `Order`;
- não atualiza `Order`;
- não cria ou atualiza `ExternalOrderReference`;
- não cria ou substitui `OrderItem`;
- não cria `OrderEvent`;
- não está registrado no `OrdersModule`;
- não possui endpoint público;
- não possui regra específica de marketplace.

O build da API NestJS foi executado após essas alterações e concluído sem erros.

### Micro-checkpoint — validações de criação antes da primeira escrita

Foi adicionada ao `ExternalOrderIngestionService` a validação inicial do candidato a criação de pedido externo.

Quando ainda não existe `ExternalOrderReference` para `(salesChannelId, externalOrderId)`, o serviço agora valida:

- presença de `canonicalStatus`;
- presença de pelo menos um item;
- `title` não vazio em cada item;
- `quantity` inteira e maior que zero;
- `unitPrice` válido, finito e maior ou igual a zero.

A validação de `productId` contra o `Merchant` do `SalesChannel` ainda não foi implementada. Essa verificação deverá ocorrer no fluxo transacional, usando o `merchantId` derivado do próprio canal.

O serviço continua sem qualquer escrita no banco:

- não cria `Order`;
- não cria `OrderItem`;
- não cria `ExternalOrderReference`;
- não atualiza pedido existente;
- não cria `OrderEvent`.

O build da API NestJS foi executado após essa alteração e concluído sem erros.

Este micro-checkpoint prepara a Regra Transacional 1 sem antecipar a implementação da transação.

### Micro-checkpoint — primeira escrita transacional implementada

Foi implementado no `ExternalOrderIngestionService` o primeiro fluxo de escrita para criação de pedido externo.

A criação agora utiliza uma transação com isolamento `Serializable`.

Dentro da própria transação, o fluxo:

1. relê o `SalesChannel`;
2. deriva novamente o `merchantId` a partir do canal;
3. relê `ExternalOrderReference` por `(salesChannelId, externalOrderId)`;
4. se a referência já existir, não cria outro pedido e classifica a entrada como `update` ou `ignored_stale`;
5. se a referência continuar inexistente, executa as validações de criação;
6. valida que qualquer `productId` informado existe e pertence ao mesmo `Merchant` do `SalesChannel`;
7. cria atomicamente:
	- `Order`;
	- `OrderItem(s)`;
	- `ExternalOrderReference`.

Na criação externa:

- `Order.userId = null`;
- nenhum `User` fictício é criado;
- nenhum `Product` fictício é criado;
- `merchantId` é derivado do `SalesChannel`;
- `canonicalStatus` é utilizado diretamente;
- não são inventados timestamps de lifecycle;
- não é criado `OrderEvent` para etapas históricas que o Marto não observou.

Foi adicionado retry limitado a no máximo 3 tentativas para conflitos transacionais esperados identificados por `P2034` ou `P2002`.

A atualização transacional de um pedido externo já existente ainda não foi implementada. Quando a referência já existe, o motor ainda apenas classifica a entrada como `update` ou `ignored_stale`.

Também ainda não foram implementados:

- reconciliação automática de itens de pedido existente;
- endpoint público;
- registro do serviço no `OrdersModule`;
- conector de Mercado Livre, Shopee ou outro marketplace.

O build da API NestJS foi executado após a implementação e concluído sem erros.

A primeira escrita transacional foi validada por execução real contra um banco PostgreSQL isolado (`marto_ops_test`), criado exclusivamente para estes testes.

Foram comprovados:

1. criação válida de pedido externo com `Order + OrderItem(s) + ExternalOrderReference`;
2. `Order.userId = null` para comprador externo sem conta Marto;
3. `merchantId` derivado corretamente do `SalesChannel`;
4. item externo sem vínculo interno criado com `productId = null`, sem criação de `Product` fictício;
5. nenhuma criação de `User` fictício;
6. segunda ingestão do mesmo `(salesChannelId, externalOrderId)` mantendo somente um `Order`, um `OrderItem` e uma `ExternalOrderReference`;
7. rollback integral da transação quando uma gravação falhou dentro de `tx.order.create()`;
8. rejeição de `productId` inexistente sem criação parcial;
9. rejeição de `productId` pertencente a outro `Merchant` sem criação parcial;
10. ausência de `OrderEvent` indevido na criação inicial;
11. smoke test do fluxo nativo Marto concluído com sucesso, mantendo `Order` em `CREATED`, vínculo normal com `Product`, `userId = user_test` conforme comportamento existente e `titleSnapshot` corretamente preenchido;
12. pedido nativo não recebeu `ExternalOrderReference`.

Os testes utilizaram apenas dados controlados no banco isolado e não tocaram no banco normal de desenvolvimento.

### Regra transacional 1 — criação de novo pedido externo

Um novo `Order` externo somente poderá ser criado quando:

1. `salesChannelId` identificar um `SalesChannel` existente;
2. `externalOrderId` estiver preenchido;
3. ainda não existir `ExternalOrderReference` para `(salesChannelId, externalOrderId)`;
4. `canonicalStatus` estiver presente;
5. `items` estiver presente e possuir pelo menos um item;
6. cada item possuir:
	- `title` não vazio;
	- `quantity` inteiro maior que zero;
	- `unitPrice` válido e maior ou igual a zero;
7. quando `productId` for informado, o produto deverá existir e pertencer ao mesmo `Merchant` do `SalesChannel`.

Na criação:

- `merchantId` será sempre derivado do `SalesChannel`;
- `Order.userId` será `null` para comprador externo sem conta Marto;
- não será criado `User` fictício;
- não será criado `Product` fictício.

Não serão obrigatórios para a criação inicial:

- `buyerName`;
- `buyerContact`;
- `recipientName`;
- `destinationZipCode`;
- `city`;
- `state`;
- `destinationAddress`;
- `externalCreatedAt`;
- `externalUpdatedAt`.

Esses campos poderão chegar posteriormente e deverão ser incorporados sem apagar informações válidas já existentes.

`canonicalStatus` será obrigatório para a criação de pedido externo. O motor não deverá usar silenciosamente o default `CREATED`, pois o pedido externo poderá já chegar em outro estágio do ciclo de vida.

A criação deverá ser atômica:

`Order + OrderItem(s) + ExternalOrderReference`

Se qualquer parte da operação falhar, nenhuma das entidades deverá permanecer criada.

A semântica de atualização de `items` em pedidos externos já existentes será definida separadamente antes da implementação.

### Regra transacional 2 — atualização sem apagar dados válidos

Quando já existir `ExternalOrderReference` para `(salesChannelId, externalOrderId)`, o motor tratará a entrada como atualização do mesmo `Order` canônico.

Antes de qualquer escrita:

1. a `ExternalOrderReference` deverá apontar para um `Order` existente;
2. o `Order` deverá pertencer ao mesmo `merchantId` do `SalesChannel`;
3. qualquer divergência entre o canal e o `Order` será tratada como erro de integridade e nenhuma escrita deverá ocorrer.

#### Entrada antiga

Quando a sincronização for classificada como `ignored_stale` por possuir `externalUpdatedAt` comprovadamente anterior ao já registrado:

- não alterar o `Order`;
- não alterar `OrderItem`;
- não regredir `externalStatus`;
- não regredir `externalUpdatedAt`;
- não gerar `OrderEvent`.

`lastSyncedAt` representa o momento em que o Marto recebeu/processou uma sincronização e poderá ser tratado separadamente mesmo quando o conteúdo recebido for antigo.

#### Campos canônicos opcionais

Para:

- `buyerName`;
- `buyerContact`;
- `recipientName`;
- `destinationZipCode`;
- `city`;
- `state`;
- `destinationAddress`;

a regra inicial será:

- campo ausente (`undefined`) → preservar o valor atual;
- `null` → preservar o valor atual;
- string vazia → preservar o valor atual;
- valor válido informado → poderá preencher ou atualizar o valor canônico.

Nesta primeira versão do motor, informação ausente, nula ou vazia não terá poder para apagar informação canônica válida já existente.

#### Status canônico

Para `canonicalStatus`:

- ausente → manter o status atual;
- igual ao status atual → nenhuma mudança de status;
- diferente do status atual → somente alterar conforme as regras de sincronização de status definidas na Regra Transacional 5;
- não gerar `OrderEvent` quando o status efetivamente não mudar.

#### ExternalOrderReference

Para dados pertencentes à referência externa:

- `externalStatus` somente será atualizado quando houver valor válido informado;
- `externalCreatedAt` ausente ou nulo não apagará valor já existente;
- `externalUpdatedAt` nunca poderá regredir;
- `metadata` parcial não deverá apagar metadata válida já armazenada.

#### Itens

Nesta regra ainda não será definida a reconciliação dos itens.

Por enquanto:

- `items` ausente → preservar integralmente os itens existentes;
- `items` presente → aguardar a regra específica de reconciliação de itens antes de implementar substituição ou merge.

O motor não deverá apagar, recriar ou duplicar `OrderItem` indiscriminadamente em uma sincronização repetida.

#### Idempotência

Uma sincronização que não produza mudança relevante deverá permanecer idempotente:

- não criar outro `Order`;
- não criar outra `ExternalOrderReference`;
- não duplicar `OrderItem`;
- não gerar `OrderEvent` desnecessário.

### Regra transacional 3 — reconciliação segura dos itens externos

A reconciliação automática de `OrderItem` exige uma identidade externa estável por linha do pedido.

O `OrderItem` canônico não deverá usar como identidade externa:

- `title`;
- `sku`;
- posição no array;
- preço;
- combinação desses campos.

Esses valores podem mudar ou se repetir e, portanto, não são uma chave segura para sincronização.

#### Criação de pedido externo

Na criação de um novo `Order` externo:

- `items` será obrigatório;
- deverá existir pelo menos um item válido;
- os itens normalizados recebidos serão criados uma única vez junto com o `Order`;
- cada `OrderItem` poderá ter `productId = null` quando ainda não existir correspondência com o catálogo Marto;
- nenhum `Product` fictício será criado.

#### Pedido externo já existente

Quando o pedido já existir:

- `items` ausente → preservar integralmente os `OrderItem` existentes;
- `items` presente → não apagar, recriar ou fazer merge automático enquanto não existir uma identidade externa estável por linha.

A presença de `items` em uma sincronização não autoriza substituir indiscriminadamente os itens canônicos.

Atualizações de status, comprador, destinatário e referência externa poderão ocorrer independentemente da reconciliação dos itens.

#### Identidade externa de item

Antes de habilitar atualização automática dos itens, deverá existir uma estrutura genérica equivalente a:

`ExternalOrderItemReference`

Conceitualmente:

- `orderItemId`;
- `externalOrderReferenceId`;
- `externalItemId`.

Essa estrutura deverá permitir identificar inequivocamente qual item externo corresponde a qual `OrderItem` canônico, sem introduzir campos específicos de Mercado Livre, Shopee ou outro canal no núcleo do pedido.

Depois dessa identidade existir:

- item externo já conhecido → atualizar o mesmo `OrderItem`;
- item externo novo → criar um novo `OrderItem`;
- item ausente em uma resposta parcial → não presumir exclusão.

A remoção, cancelamento ou invalidação de um item somente deverá ocorrer quando houver sinal explícito e confiável da origem.

Não será criada ainda `ExternalOrderItemReference`. Esta regra apenas estabelece a condição arquitetural necessária antes da reconciliação automática de itens.

### Regra transacional 4 — atomicidade e concorrência

A classificação preliminar feita antes da transação:

- `create`;
- `update`;
- `ignored_stale`;

não será considerada autoridade final para qualquer escrita.

Antes de gravar dados, o motor deverá revalidar o estado dentro da própria transação.

#### Revalidação transacional

Dentro da transação, o motor deverá consultar novamente `ExternalOrderReference` por:

`(salesChannelId, externalOrderId)`

A decisão final entre criação, atualização ou descarte por evento antigo deverá ser feita com base no estado mais recente disponível nessa transação.

#### Criação atômica

A criação de um novo pedido externo deverá ocorrer em uma única operação transacional:

`Order + OrderItem(s) + ExternalOrderReference`

Fluxo conceitual:

1. consultar novamente `ExternalOrderReference`;
2. confirmar que ainda não existe referência para o pedido externo;
3. executar todas as validações da criação;
4. criar o `Order`;
5. criar os `OrderItem`;
6. criar a `ExternalOrderReference`.

Se qualquer etapa falhar, toda a transação deverá ser revertida.

Não poderá permanecer um `Order` órfão criado por uma tentativa de importação cuja `ExternalOrderReference` não tenha sido persistida.

#### Concorrência de criação

A restrição única `(salesChannelId, externalOrderId)` continuará sendo a garantia estrutural contra duplicidade.

Se duas sincronizações concorrentes tentarem criar o mesmo pedido externo:

- somente uma poderá consolidar a referência única;
- a execução perdedora não deverá criar um segundo `Order`;
- a tentativa perdedora deverá ser integralmente revertida;
- depois do conflito, uma nova leitura deverá localizar o pedido criado pela execução vencedora;
- o processamento deverá continuar de forma idempotente sobre o mesmo `Order` canônico.

#### Concorrência de atualização

Uma sincronização mais antiga não poderá terminar depois e sobrescrever informação externa mais recente.

`externalUpdatedAt` deverá ser reavaliado dentro da transação antes de aplicar alterações dependentes da ordem temporal.

Quando a entrada for comprovadamente mais antiga que o estado já persistido:

- não regredir `externalUpdatedAt`;
- não regredir `externalStatus`;
- não regredir estado canônico;
- não sobrescrever dados válidos com informação antiga;
- não gerar `OrderEvent` correspondente a uma regressão.

#### Estratégia transacional

A implementação deverá utilizar uma estratégia transacional adequada para proteger essas invariantes.

Preferencialmente:

- isolamento serializável;
- retry limitado para conflitos transacionais esperados;
- nenhum retry infinito.

Cada retry deverá executar novamente as leituras e validações relevantes.

Decisões obtidas antes da transação não deverão ser reutilizadas cegamente após um conflito.

Princípio:

`múltiplas sincronizações podem competir, mas somente um Order canônico poderá representar o mesmo pedido externo.`

### Regra transacional 5 — status canônico, histórico e atualização futura via APIs

O `canonicalStatus` representa o estado operacional normalizado do pedido dentro do Marto.

O status específico de cada marketplace permanecerá na camada externa, enquanto o `Order.status` continuará usando apenas `OrderStatus` canônico.

#### Criação de pedido externo

Na criação de um novo pedido externo:

- `canonicalStatus` será obrigatório;
- o `Order` será criado diretamente no status canônico informado;
- o motor não deverá usar silenciosamente o default `CREATED`;
- o motor não deverá inventar etapas intermediárias apenas para reproduzir o histórico do canal.

Um pedido poderá ser importado pela primeira vez já em estados como:

- `PAID`;
- `READY_FOR_PICKUP`;
- `IN_TRANSIT`;
- `DELIVERED`;
- `CANCELLED`;

desde que o normalizador do canal tenha mapeado o estado externo com segurança para um `OrderStatus` do Marto.

#### Atualização de pedido existente

Para `canonicalStatus`:

- ausente → preservar o status atual;
- igual ao status atual → nenhuma alteração;
- entrada `ignored_stale` → não alterar o status;
- diferente e proveniente de entrada válida → poderá atualizar o mesmo `Order` canônico conforme as regras de sincronização externa.

As regras nativas de transição acionadas por comprador, vendedor ou fluxos internos do Marto não deverão ser reutilizadas cegamente para reconstruir o histórico de um pedido externo já avançado.

O canal poderá informar um fato externo já ocorrido sem que o Marto precise simular artificialmente todas as etapas anteriores.

#### OrderEvent

Quando o `canonicalStatus` de um pedido existente realmente mudar por sincronização externa, deverá ser criado exatamente um `OrderEvent`.

Conceitualmente:

- `type`: `STATUS_CHANGED`;
- `actorUserId`: `null`;
- `actorRole`: `system`;
- `fromStatus`: status canônico anterior;
- `toStatus`: novo status canônico;
- mensagem indicando atualização proveniente de canal externo.

O `meta` deverá conter apenas contexto genérico e necessário, como:

- `salesChannelId`;
- `externalOrderId`;
- `externalStatus`.

Não armazenar payload bruto de marketplace no `OrderEvent`.

Não gerar `OrderEvent` quando:

- o status não tiver mudado;
- a entrada tiver sido descartada como `ignored_stale`;
- a sincronização tiver apenas complementado comprador, endereço, metadata ou outros dados sem mudança de status.

#### Datas de lifecycle

`externalUpdatedAt` não deverá ser interpretado como data de pagamento, envio, entrega, cancelamento ou qualquer outro evento de lifecycle.

Portanto:

- não usar `externalUpdatedAt` como `paidAt`;
- não usar `externalUpdatedAt` como `inTransitAt`;
- não usar `externalUpdatedAt` como `deliveredAt`;
- não usar `externalUpdatedAt` como `cancelledAt`;
- não sobrescrever timestamps de lifecycle válidos com aproximações.

Quando um canal fornecer datas específicas e confiáveis de lifecycle, o contrato normalizado poderá ser enriquecido posteriormente para transportá-las explicitamente.

Princípio:

`dado desconhecido permanece desconhecido; aproximação não será registrada como fato.`

#### Atualização futura via APIs

Quando Mercado Livre, Shopee ou outros canais estiverem conectados, mudanças externas deverão atualizar automaticamente o mesmo `Order` canônico.

As diferentes formas de entrada:

- webhook;
- sincronização periódica;
- sincronização manual;

deverão convergir para o mesmo fluxo:

`canal → conector → normalização → ExternalOrderIngestionService → Order canônico`

O conector será responsável por converter o status específico da plataforma para um `canonicalStatus` somente quando esse mapeamento for seguro.

O Marto não copiará diretamente textos ou códigos específicos de marketplace para `Order.status`.

Uma nova atualização do canal deverá localizar o pedido por:

`(salesChannelId, externalOrderId)`

e atualizar o mesmo `Order`, nunca criar duplicata.

Dados pertencentes à operação interna do Marto — como cotações, transportadora escolhida, CT-e, conferência, custos, assistência, observações e decisões operacionais — não deverão ser apagados ou substituídos pelo canal externo.

### Micro-checkpoint — escopo da primeira atualização transacional de pedido externo

Antes da implementação da escrita de atualização, foi delimitado o primeiro escopo seguro para pedidos externos já existentes.

A atualização deverá utilizar o mesmo princípio de proteção da criação:

`SalesChannel + ExternalOrderReference + Order` serão relidos dentro de uma transação `Serializable` antes de qualquer escrita.

Dentro da transação:

1. reler o `SalesChannel`;
2. reler `ExternalOrderReference` por `(salesChannelId, externalOrderId)` junto com o `Order` canônico;
3. confirmar que a referência existe;
4. confirmar que o `Order` pertence ao mesmo `Merchant` do `SalesChannel`;
5. reavaliar `externalUpdatedAt`;
6. se a entrada for comprovadamente antiga, retornar `ignored_stale` sem alterar `Order`, status externo ou histórico;
7. se a entrada for válida, aplicar somente os campos autorizados neste micro-checkpoint.

Campos canônicos autorizados:

- `buyerNameSnapshot`;
- `buyerContactSnapshot`;
- `recipientNameSnapshot`;
- `destinationZipCode`;
- `city`;
- `state`;
- `destinationAddressSnapshot`;
- `status`, somente quando `canonicalStatus` válido realmente diferir do status atual.

Para campos opcionais:

- `undefined` preserva o valor atual;
- `null` preserva o valor atual;
- string vazia preserva o valor atual;
- valor válido informado poderá preencher ou atualizar o valor existente.

Campos da `ExternalOrderReference` autorizados:

- `externalStatus`;
- `externalCreatedAt`;
- `externalUpdatedAt`;
- `metadata`;
- `lastSyncedAt`.

Para `metadata` nesta primeira implementação:

- `undefined` ou `null` preserva integralmente a metadata existente;
- metadata recebida não deverá substituir cegamente o objeto já armazenado;
- quando ambos os valores forem objetos JSON, os dados recebidos deverão ser incorporados preservando chaves válidas já existentes que não tenham sido informadas na nova sincronização;
- valores ausentes ou nulos na entrada não terão poder para apagar metadata válida já persistida;
- arrays ou valores escalares somente poderão substituir a chave correspondente quando forem explicitamente fornecidos.

Regras temporais:

- `externalUpdatedAt` nunca poderá regredir;
- `externalCreatedAt` ausente ou nulo não apagará o valor existente;
- uma entrada comprovadamente mais antiga não poderá alterar `externalStatus`, dados canônicos ou `canonicalStatus`;
- `externalUpdatedAt` nunca será utilizado como timestamp de lifecycle do `Order`.

Mesmo quando a entrada for `ignored_stale`, `lastSyncedAt` poderá ser atualizado para registrar que a sincronização foi recebida e processada. Nesse caso, nenhum outro campo da `ExternalOrderReference` ou do `Order` poderá ser alterado.

Histórico:

Quando `canonicalStatus` realmente mudar por uma sincronização externa válida, criar exatamente um `OrderEvent` com:

- `type = STATUS_CHANGED`;
- `actorUserId = null`;
- `actorRole = system`;
- `fromStatus` igual ao status anterior;
- `toStatus` igual ao novo status;
- mensagem identificando atualização proveniente de canal externo;
- `meta` contendo somente `salesChannelId`, `externalOrderId` e `externalStatus`.

Não gerar `OrderEvent` quando não houver mudança real de status.

Nesta primeira atualização transacional:

- não alterar `OrderItem`;
- não apagar nem recriar itens mesmo que `items` seja recebido;
- não criar `ExternalOrderItemReference`;
- não alterar timestamps de lifecycle;
- não alterar dados operacionais pertencentes ao Marto;
- não criar endpoint;
- não registrar o serviço no `OrdersModule`;
- não implementar conector de marketplace.

Toda decisão que resultar em escrita deverá ser baseada nas leituras realizadas dentro da própria transação.

### Micro-checkpoint — revalidação transacional e proteção contra entrada stale

Checkpoint anterior protegido:

- criação transacional validada: `9577207` — `feat(orders): valida criação transacional de pedidos externos`;
- escopo desta atualização transacional definido em: `4d63814` — `docs: define escopo da atualização transacional externa`;
- branch: `feat/marto-ops-integration`.

Foi iniciado o fluxo transacional de atualização de pedido externo já existente.

O `ExternalOrderIngestionService` agora direciona pedidos externos já existentes para um fluxo específico de atualização com transação `Serializable`.

Dentro da transação, o fluxo:

1. relê o `SalesChannel`;
2. relê a `ExternalOrderReference` por `(salesChannelId, externalOrderId)` junto com o `Order`;
3. confirma que a referência continua existente;
4. confirma que o `Order` pertence ao mesmo `Merchant` do `SalesChannel`;
5. reavalia `externalUpdatedAt` usando o estado persistido dentro da própria transação.

A classificação `ignored_stale` deixou de ser decisão definitiva feita antes da transação.

Quando a entrada é comprovadamente mais antiga que `externalUpdatedAt` já persistido:

- o `Order` não é alterado;
- `canonicalStatus` não é alterado;
- `externalStatus` não é alterado;
- `externalUpdatedAt` não regride;
- `metadata` não é alterada;
- nenhum `OrderEvent` é criado;
- somente `lastSyncedAt` é atualizado para registrar o processamento da sincronização.

Esse comportamento foi validado por execução real contra o banco PostgreSQL isolado `marto_ops_test`.

No teste controlado:

- estado persistido anterior: `externalUpdatedAt = 2026-09-05 12:05:00`;
- entrada recebida: `externalUpdatedAt = 2026-09-05 12:04:00`;
- a entrada tentou informar outro comprador, outro `externalStatus`, outro `canonicalStatus` e nova `metadata`;
- resultado: `action = ignored_stale`;
- `Order.status` permaneceu `PAID`;
- comprador permaneceu inalterado;
- `externalStatus` permaneceu `paid`;
- `externalUpdatedAt` permaneceu `2026-09-05 12:05:00`;
- `metadata` permaneceu inalterada;
- `OrderEvent` permaneceu com contagem zero;
- somente `lastSyncedAt` recebeu novo valor.

O build da API também foi executado após a alteração e concluído sem erros.

Neste ponto, a atualização válida e não stale ainda não grava comprador, destinatário, endereço, metadata, status canônico ou histórico.

Também continuam fora deste micro-checkpoint:

- reconciliação de `OrderItem`;
- `ExternalOrderItemReference`;
- timestamps de lifecycle;
- endpoint público;
- registro no `OrdersModule`;
- conectores de marketplace.

### Micro-checkpoint — atualização textual canônica não stale e avanço do watermark

A primeira escrita canônica de atualização de pedido externo existente foi implementada e validada em banco isolado.

Checkpoint anterior protegido:

- proteção transacional contra entrada stale: `0e14d1d` — `feat(orders): protege atualizações stale de pedidos externos`;
- branch: `feat/marto-ops-integration`.

No caminho não stale, o `ExternalOrderIngestionService` agora pode atualizar somente os seguintes campos canônicos textuais do `Order`:

- `buyerNameSnapshot`;
- `recipientNameSnapshot`;
- `destinationZipCode`;
- `city`;
- `state`.

Foi adicionada normalização de strings opcionais.

Regras validadas:

- strings válidas são normalizadas com `trim()`;
- `undefined` preserva o valor existente;
- `null` preserva o valor existente;
- string vazia preserva o valor existente;
- string contendo apenas espaços preserva o valor existente;
- valor válido diferente pode atualizar o campo;
- valor válido igual não gera `Order.update()` desnecessário.

Neste mesmo fluxo, `ExternalOrderReference.lastSyncedAt` é atualizado para registrar o processamento da sincronização.

O `externalUpdatedAt` também passou a funcionar como watermark persistido da sincronização externa:

- entrada não stale com `externalUpdatedAt` informado pode avançar o valor persistido;
- entrada sem `externalUpdatedAt` preserva o valor existente;
- o valor nunca regride pelo caminho stale;
- a decisão continua sendo reavaliada dentro da transação `Serializable`.

Esse comportamento foi validado contra o PostgreSQL isolado `marto_ops_test`.

Teste de atualização válida:

- estado inicial do watermark: `2026-09-05 12:05:00`;
- entrada válida utilizada posteriormente: `2026-09-05 12:08:00`;
- `buyerNameSnapshot` passou para `Marto Ops Buyer Atualizado`;
- `recipientNameSnapshot` passou para `Marto Ops Recipient Atualizado`;
- CEP passou para `20040002`;
- cidade passou para `Rio de Janeiro`;
- estado passou para `RJ`;
- `externalUpdatedAt` avançou para `2026-09-05 12:08:00`;
- `status` permaneceu `PAID`;
- `externalStatus` permaneceu `paid`;
- `metadata` permaneceu inalterada;
- `OrderEvent` permaneceu com contagem zero;
- `OrderItem` permaneceu com contagem um.

Teste de preservação:

- foram enviados `null`, string vazia e strings contendo apenas espaços;
- nenhum dos cinco campos canônicos válidos foi apagado;
- somente o processamento da sincronização foi registrado.

Teste de regressão do watermark:

- após persistir `externalUpdatedAt = 2026-09-05 12:08:00`, foi enviada uma entrada atrasada com `2026-09-05 12:07:00`;
- resultado: `action = ignored_stale`;
- os cinco campos canônicos permaneceram intactos;
- `externalUpdatedAt` permaneceu em `12:08`;
- nenhum evento foi criado;
- nenhum item foi alterado.

O build da API foi executado após a implementação e concluído sem erros.

Continuam fora deste micro-checkpoint:

- `buyerContactSnapshot`;
- `destinationAddressSnapshot`;
- `externalStatus`;
- `externalCreatedAt`;
- merge de `metadata`;
- alteração de `canonicalStatus`;
- criação de `OrderEvent` para mudança real de status;
- reconciliação de `OrderItem`;
- timestamps de lifecycle;
- endpoint público;
- registro no `OrdersModule`;
- conectores de marketplace.

### Micro-checkpoint — buyerContactSnapshot atômico

Foi implementada e validada a atualização não stale de `buyerContactSnapshot`.

Checkpoint anterior protegido:

- regra de snapshots JSON atômicos: `fd26779` — `docs: define snapshots json atomicos em pedidos externos`;
- branch: `feat/marto-ops-integration`.

O contrato `NormalizedExternalOrderInput` passou a aceitar:

- `buyerContact?: Prisma.InputJsonValue | null`.

Semântica adotada:

- `undefined` preserva o snapshot existente;
- `null` preserva o snapshot existente;
- JSON explicitamente recebido substitui integralmente `buyerContactSnapshot`;
- não existe merge parcial desse snapshot.

No fluxo de criação de pedido externo:

- JSON válido continua sendo persistido;
- `null` é tratado como ausência do valor e não é enviado diretamente ao Prisma;
- isso evita conflito com a semântica específica de `Json?` do Prisma.

O comportamento foi validado no PostgreSQL isolado `marto_ops_test`.

Teste de primeira gravação:

- watermark anterior: `2026-09-05 12:08:00`;
- entrada não stale: `2026-09-05 12:09:00`;
- foi persistido um objeto contendo `email`, `phone` e `source`;
- `destinationAddressSnapshot` permaneceu `NULL`;
- `OrderEvent` permaneceu com contagem zero;
- `OrderItem` permaneceu com contagem um.

Teste de substituição atômica:

- nova entrada não stale: `2026-09-05 12:10:00`;
- foi enviado somente `{ "phone": "32888880000" }`;
- os campos anteriores `email` e `source` não permaneceram;
- o snapshot persistido passou a conter somente o novo `phone`;
- portanto não ocorreu merge parcial.

Teste de preservação por `null`:

- nova entrada não stale: `2026-09-05 12:11:00`;
- foi enviado `buyerContact: null`;
- `buyerContactSnapshot` permaneceu `{ "phone": "32888880000" }`;
- o valor válido persistido não foi apagado;
- `destinationAddressSnapshot` permaneceu intacto;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

O build da API foi executado após o ajuste do contrato e concluído sem erros.

Ainda não foi implementado neste micro-checkpoint:

- `destinationAddressSnapshot`;
- `externalStatus`;
- `externalCreatedAt`;
- merge de `metadata`;
- `canonicalStatus`;
- criação de `OrderEvent` por mudança real de status;
- reconciliação de `OrderItem`;
- timestamps de lifecycle;
- endpoint público;
- conectores de marketplace.

### Micro-checkpoint — destinationAddressSnapshot atômico

Foi implementada e validada a atualização não stale de `destinationAddressSnapshot`.

Checkpoint anterior protegido:

- `76e05bc` — `feat(orders): adiciona snapshot atomico de contato externo`;
- branch: `feat/marto-ops-integration`.

O contrato `NormalizedExternalOrderInput` passou a aceitar:

- `destinationAddress?: Prisma.InputJsonValue | null`.

Semântica adotada:

- `undefined` preserva o snapshot existente;
- `null` preserva o snapshot existente;
- JSON explicitamente recebido substitui integralmente `destinationAddressSnapshot`;
- não existe merge parcial desse snapshot.

No fluxo de criação de pedido externo:

- JSON válido continua sendo persistido;
- `null` é tratado como ausência do valor por meio de `undefined`;
- `null` não é enviado diretamente ao campo `Json?` do Prisma.

O build da API foi executado após os ajustes e concluído sem erros.

O comportamento foi validado no PostgreSQL isolado `marto_ops_test`.

Baseline antes dos testes:

- `destinationAddressSnapshot = NULL`;
- `externalUpdatedAt = 2026-09-05 12:11:00`;
- `OrderEvent` com contagem zero;
- `OrderItem` com contagem um.

Teste de primeira gravação:

- entrada não stale: `2026-09-05 12:12:00`;
- foi persistido endereço contendo `street`, `number`, `neighborhood`, `city`, `state` e `zipCode`;
- `externalUpdatedAt` avançou para `12:12`;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

Teste de substituição atômica:

- entrada não stale: `2026-09-05 12:13:00`;
- foi enviado somente `street` e `number`;
- `city`, `state`, `zipCode` e `neighborhood` anteriores não permaneceram;
- o snapshot persistido passou a conter somente:
	- `street: Avenida Marto Atualizada`;
	- `number: 999`;
- portanto não ocorreu merge parcial;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

Teste de preservação por `null`:

- entrada não stale: `2026-09-05 12:14:00`;
- foi enviado `destinationAddress: null`;
- `destinationAddressSnapshot` permaneceu com `street` e `number` anteriormente persistidos;
- o valor válido não foi apagado;
- `externalUpdatedAt` avançou para `12:14`;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

O runner temporário utilizado nos testes foi removido e não faz parte do código oficial.

Ainda não foi implementado neste micro-checkpoint:

- `externalStatus`;
- `externalCreatedAt`;
- merge de `metadata`;
- `canonicalStatus`;
- criação de `OrderEvent` por mudança real de status;
- reconciliação de `OrderItem`;
- timestamps de lifecycle;
- endpoint público;
- conectores de marketplace.

### Micro-checkpoint — externalStatus bruto do canal

Foi implementada e validada a atualização não stale de `ExternalOrderReference.externalStatus`.

Checkpoint anterior protegido:

- `ca257ca` — `docs: define regra de externalStatus em pedidos externos`;
- branch: `feat/marto-ops-integration`.

Semântica implementada:

- `externalStatus` representa somente o status bruto recebido do canal externo;
- uma string válida é normalizada com `trim()`;
- string vazia ou somente espaços preserva o valor persistido;
- atualização stale não altera nem regride `externalStatus`;
- atualização não stale pode substituir `externalStatus`;
- `externalUpdatedAt` continua sendo o watermark de proteção contra regressão;
- `Order.status` não é alterado por este campo;
- nenhum `OrderEvent` é criado por este campo;
- `externalCreatedAt`, `metadata` e `canonicalStatus` continuam fora.

O build da API foi executado após a implementação e concluído sem erros.

O comportamento foi validado no PostgreSQL isolado `marto_ops_test`.

Baseline:

- `externalStatus = paid`;
- `externalUpdatedAt = 2026-09-05 12:14:00`;
- `Order.status = PAID`;
- `OrderEvent` com contagem zero;
- `OrderItem` com contagem um.

Teste de atualização válida e normalização:

- entrada não stale: `2026-09-05 12:15:00`;
- entrada: `externalStatus = "  ready_to_ship  "`;
- resultado: `action = update`;
- valor persistido: `ready_to_ship`;
- os espaços externos foram removidos;
- `externalUpdatedAt` avançou para `12:15`;
- `Order.status` permaneceu `PAID`;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

Teste de proteção stale:

- entrada: `2026-09-05 12:14:30`;
- tentativa de `externalStatus = shipped`;
- resultado: `action = ignored_stale`;
- `externalStatus` permaneceu `ready_to_ship`;
- `externalUpdatedAt` permaneceu `12:15`;
- somente `lastSyncedAt` avançou;
- `Order.status` permaneceu `PAID`;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

Teste de preservação por string contendo somente espaços:

- entrada não stale: `2026-09-05 12:16:00`;
- entrada: `externalStatus = "   "`;
- resultado: `action = update`;
- `externalStatus` permaneceu `ready_to_ship`;
- `externalUpdatedAt` avançou para `12:16`;
- `Order.status` permaneceu `PAID`;
- nenhum `OrderEvent` foi criado;
- nenhum `OrderItem` foi alterado.

`null` e `undefined` seguem o mesmo caminho de normalização que resulta em ausência de atualização, mas não foram testados separadamente no banco neste micro-checkpoint.

O runner temporário utilizado nos testes foi removido e não faz parte do código oficial.

Ainda não foi implementado neste micro-checkpoint:

- `externalCreatedAt`;
- merge de `metadata`;
- `canonicalStatus`;
- criação de `OrderEvent`;
- reconciliação de itens;
- lifecycle timestamps;
- endpoints;
- conectores de marketplace.

### Micro-checkpoint — externalCreatedAt imutável e enriquecível

Foi implementada e validada a atualização segura de `ExternalOrderReference.externalCreatedAt`.

Checkpoint anterior protegido:

- `4227b01` — `feat(orders): atualiza externalStatus de pedidos externos`;
- `937712a` — `docs: define regra de externalCreatedAt em pedidos externos`;
- branch: `feat/marto-ops-integration`.

Semântica implementada:

- `externalCreatedAt` representa a data/hora original de criação do pedido no canal externo;
- no fluxo de criação, uma `Date` válida continua sendo preservada;
- no fluxo de criação, `Invalid Date` é neutralizado antes da persistência e resulta em `externalCreatedAt = NULL`;
- `undefined` ou `null` em atualização preservam o valor persistido;
- se o valor persistido estiver `NULL`, uma atualização não stale com `externalCreatedAt` informado poderá preenchê-lo;
- depois que existir um valor persistido, sincronizações posteriores não o substituem automaticamente;
- entrada stale nunca poderá preencher, alterar ou regredir `externalCreatedAt`;
- `externalUpdatedAt` continua sendo o watermark de proteção temporal.

A implementação mantém a decisão segura de preenchimento de `externalCreatedAt` no fluxo transacional de atualização e acrescenta normalização defensiva de datas opcionais tanto na criação quanto na atualização.

Não houve migration, pois o campo já existia no schema.

O comportamento foi validado por execução real contra o PostgreSQL isolado `marto_ops_test`.

Teste de imutabilidade de valor já existente:

- baseline: `externalCreatedAt = 2026-09-05 12:00:00`;
- entrada não stale com `externalUpdatedAt = 12:17`;
- foi tentado `externalCreatedAt = 11:55`;
- o valor persistido permaneceu `12:00`;
- `externalUpdatedAt` avançou para `12:17`;
- `externalStatus` permaneceu `ready_to_ship`;
- `Order.status` permaneceu `PAID`;
- `OrderEvent` permaneceu com contagem zero;
- `OrderItem` permaneceu com contagem um.

Teste de enriquecimento quando o valor estava `NULL`:

- foi criado fixture isolado com `externalCreatedAt = NULL`;
- baseline do watermark: `12:17`;
- entrada não stale: `externalUpdatedAt = 12:18`;
- entrada trouxe `externalCreatedAt = 11:50`;
- o campo foi preenchido corretamente com `11:50`;
- `externalUpdatedAt` avançou para `12:18`;
- `Order.status`, `externalStatus`, eventos e itens permaneceram intactos.

Teste de imutabilidade após o enriquecimento:

- valor persistido: `externalCreatedAt = 11:50`;
- entrada posterior não stale: `externalUpdatedAt = 12:19`;
- foi tentado substituir por `externalCreatedAt = 11:40`;
- o valor persistido permaneceu `11:50`;
- `externalUpdatedAt` avançou normalmente para `12:19`;
- nenhum evento ou item foi alterado.

Teste de proteção contra entrada stale quando o campo ainda estava `NULL`:

- fixture isolado com `externalCreatedAt = NULL`;
- watermark persistido: `externalUpdatedAt = 12:20`;
- entrada recebida: `externalUpdatedAt = 12:19`;
- a entrada tentou informar `externalCreatedAt = 11:30`;
- resultado: `action = ignored_stale`;
- `externalCreatedAt` permaneceu `NULL`;
- `externalUpdatedAt` permaneceu `12:20`;
- `externalStatus` permaneceu `ready_to_ship`;
- `Order.status` permaneceu `PAID`;
- `OrderEvent` permaneceu com contagem zero;
- `OrderItem` permaneceu com contagem um.

O build da API NestJS foi executado após a implementação e concluído sem erros.

`git diff --check` foi executado após os testes e concluído sem erros.

Validação automatizada complementar realizada após a lapidação da regra:

- foi criado `apps/api/src/modules/orders/external-order-ingestion.service.spec.ts`;
- 10 testes específicos do `ExternalOrderIngestionService` foram executados e aprovados;
- criação com `externalCreatedAt` válido preserva a data;
- criação com `Invalid Date` neutraliza o valor antes da persistência;
- atualização não stale pode preencher `externalCreatedAt` quando o valor persistido está `NULL`;
- `undefined`, `null` e `Invalid Date` em atualização não preenchem nem apagam o campo;
- valor já persistido permanece imutável diante de uma data posterior diferente;
- entrada stale não toca em `externalCreatedAt` nem em `externalUpdatedAt`;
- `externalUpdatedAt` continua avançando normalmente em atualização não stale;
- atualização real de `canonicalStatus` continua alterando o `Order` e criando o respectivo `OrderEvent`;
- suíte completa da API executada com 8 suítes e 17 testes aprovados;
- build da API NestJS concluído sem erros;
- `git diff --check` concluído sem erros.

O runner temporário utilizado nos testes foi removido e não faz parte do código oficial.

Continuam fora deste micro-checkpoint:

- merge de `metadata`;
- `canonicalStatus`;
- criação de `OrderEvent`;
- reconciliação de itens;
- lifecycle timestamps;
- endpoints;
- registro do serviço no `OrdersModule`;
- conectores de marketplace.

### Micro-checkpoint — definição da atualização segura de metadata externa

Antes de implementar qualquer escrita de `ExternalOrderReference.metadata`, fica definida sua semântica de atualização.

`metadata` pertence à camada da referência externa e deve conter somente contexto específico do canal que seja realmente necessário.

Não armazenar indiscriminadamente o payload bruto completo de Mercado Livre, Shopee ou outro canal.

#### Regra geral

Em atualização de pedido externo:

- `metadata` ausente (`undefined`) preserva integralmente a metadata persistida;
- `metadata = null` deverá preservar integralmente a metadata persistida;
- entrada `ignored_stale` nunca altera `metadata`;
- uma atualização válida não stale poderá enriquecer ou atualizar metadata;
- a sincronização não poderá apagar silenciosamente informação válida que deixou de aparecer em uma resposta parcial do canal.

#### Estrutura de atualização

Na primeira versão, a atualização automática de `metadata` será baseada em objeto JSON.

Quando a metadata recebida e a metadata persistida forem objetos JSON:

- realizar merge recursivo por chave;
- chave ausente na entrada preserva o valor persistido;
- chave recebida com `null` preserva o valor persistido dessa chave;
- objeto recebido em uma chave será mesclado recursivamente quando o valor persistido dessa mesma chave também for objeto;
- valor escalar explicitamente recebido (`string`, `number`, `boolean`) substitui somente o valor daquela chave;
- array explicitamente recebido substitui integralmente o array daquela chave;
- arrays não serão concatenados, mesclados por posição ou deduplicados automaticamente.

Exemplo conceitual:

Persistido:

`{ shipment: { id: "123", status: "ready" }, source: "api" }`

Recebido:

`{ shipment: { status: "shipped" } }`

Resultado:

`{ shipment: { id: "123", status: "shipped" }, source: "api" }`

A atualização parcial não poderá apagar `shipment.id` nem `source`.

#### Valores nulos

Nesta primeira versão, `null` não terá semântica de exclusão.

Exemplo:

Persistido:

`{ shipmentId: "123", tracking: "ABC" }`

Recebido:

`{ tracking: null }`

Resultado:

`{ shipmentId: "123", tracking: "ABC" }`

Se futuramente for necessário permitir remoção explícita de uma chave, isso deverá possuir uma regra própria e inequívoca. Não utilizar `null` implicitamente como comando de exclusão.

#### Metadata ainda inexistente

Se a metadata persistida estiver `NULL` e uma atualização válida não stale trouxer um objeto JSON válido, esse objeto poderá ser persistido como primeira metadata da referência externa.

#### Tipos incompatíveis

Se uma chave persistida possuir um tipo e uma atualização válida trouxer explicitamente outro tipo:

- objeto recebido substitui valor escalar ou array existente naquela chave;
- escalar recebido substitui objeto ou array existente naquela chave;
- array recebido substitui objeto, escalar ou array existente naquela chave.

A substituição ocorre somente na chave explicitamente recebida e não autoriza apagar outras chaves da metadata.

#### Metadata no nível raiz

Para atualização automática nesta primeira versão, `metadata` recebida deverá ser um objeto JSON.

Array ou valor escalar no nível raiz não terá semântica automática de substituição integral da metadata persistida.

Se a metadata já persistida no nível raiz for um array ou valor escalar, uma atualização automática que receba um objeto JSON também deverá preservar o valor persistido, em vez de substituir silenciosamente o formato raiz.

Portanto, o merge automático desta primeira versão somente ocorrerá quando:

- a metadata persistida estiver `NULL` e a entrada for um objeto JSON válido; ou
- a metadata persistida e a metadata recebida forem ambas objetos JSON.

Qualquer mudança de formato da raiz já persistida deverá possuir tratamento explícito em uma etapa futura.

Isso evita que uma resposta malformada ou uma mudança de formato do canal apague todo o contexto externo já conhecido.

#### Idempotência

Receber repetidamente a mesma metadata deverá produzir o mesmo estado final.

Uma repetição não deverá:

- criar outra `ExternalOrderReference`;
- alterar `Order`;
- alterar `OrderItem`;
- alterar `Order.status`;
- criar `OrderEvent`;
- alterar timestamps de lifecycle.

`lastSyncedAt` poderá continuar registrando que uma sincronização foi processada.

#### Limites deste micro-passo

A implementação de metadata não autoriza:

- alterar `canonicalStatus`;
- criar `OrderEvent`;
- reconciliar `OrderItem`;
- alterar lifecycle timestamps;
- criar endpoint;
- registrar o serviço no `OrdersModule`;
- criar conector de Mercado Livre, Shopee ou outro marketplace.

`externalUpdatedAt` continuará sendo o watermark utilizado para impedir que uma entrada comprovadamente stale modifique metadata mais recente.

### Implementação e validação concluídas

A implementação do merge seguro de `ExternalOrderReference.metadata` foi concluída no serviço de ingestão externa, sem migration e sem ampliar o escopo para outros componentes do sistema.

O contrato normalizado passou a aceitar:
```ts
metadata?: Prisma.InputJsonValue | null;
```

Na criação de uma referência externa:

- `metadata` válida poderá ser persistida;
- `null` não será gravado como comando de remoção.

Na atualização de uma referência existente:

- entrada `undefined` preserva a metadata persistida;
- entrada `null` preserva a metadata persistida;
- entrada stale não altera metadata;
- objeto recebido com objeto persistido executa merge recursivo por chave;
- chave recebida com `null` preserva o valor persistido daquela chave;
- escalar não nulo substitui somente a chave explicitamente recebida;
- array recebido em uma chave substitui integralmente o array daquela chave;
- array no nível raiz não substitui automaticamente a metadata persistida;
- escalar no nível raiz não substitui automaticamente a metadata persistida;
- metadata persistida `NULL` pode receber o primeiro objeto JSON válido;
- metadata raiz já persistida como array ou escalar não muda automaticamente de formato ao receber um objeto;
- o merge não altera `Order`, `OrderItem`, `Order.status`, lifecycle timestamps ou `OrderEvent`.

A implementação utiliza `externalUpdatedAt` como watermark e mantém `lastSyncedAt` como registro de processamento da sincronização.

#### Validação realizada

A implementação foi validada exclusivamente no banco isolado `marto_ops_test`.

Foram verificados com sucesso:

- inclusão de nova chave sem apagar chaves existentes;
- merge recursivo de objeto aninhado;
- preservação de chave quando a entrada recebida é `null`;
- preservação integral quando `metadata` recebida é `null`;
- preservação integral quando `metadata` não é enviada;
- substituição integral de array em chave interna;
- substituição de tipo somente na chave explicitamente recebida;
- rejeição de array como substituição automática no nível raiz;
- rejeição de escalar como substituição automática no nível raiz;
- primeira gravação quando a metadata persistida era `NULL`;
- preservação de raiz persistida como array quando a entrada nova é objeto;
- preservação de raiz persistida como escalar quando a entrada nova é objeto;
- proteção contra entrada stale;
- idempotência com o mesmo `externalUpdatedAt`.

Durante todos esses testes também foi confirmado que:

- `Order.status` permaneceu `PAID`;
- nenhum `OrderEvent` foi criado;
- a quantidade de `OrderItem` permaneceu inalterada;
- `externalStatus` não sofreu alteração indevida;
- nenhum lifecycle timestamp foi utilizado ou aproximado.

### Micro-checkpoint — atualização de canonicalStatus e histórico externo

O próximo comportamento a ser implementado no motor de ingestão externa será a atualização segura de `Order.status` por meio de `canonicalStatus` em pedidos externos já existentes.

Esta etapa reutiliza a Regra transacional 5 já definida e não altera sua semântica.

#### Estado atual da criação

A criação de pedido externo já utiliza `canonicalStatus` diretamente:

- `canonicalStatus` é obrigatório para criação;
- o `Order` é criado diretamente no status informado;
- não é utilizado silenciosamente o default `CREATED`;
- não são inventadas etapas intermediárias;
- não é criado `OrderEvent` para reconstruir histórico anterior ao Marto.

Esse comportamento não será alterado neste micro-passo.

#### Atualização de pedido existente

Para uma `ExternalOrderReference` já existente:

- `canonicalStatus` ausente preserva `Order.status`;
- `canonicalStatus` igual ao `Order.status` atual não gera escrita de status;
- entrada comprovadamente stale não altera `Order.status`;
- entrada válida, não stale e com `canonicalStatus` diferente poderá atualizar o mesmo `Order` canônico.

A comparação deverá utilizar o `Order.status` obtido novamente dentro da transação.

Para isso, o `select` transacional de `existingReference.order` deverá passar a incluir `status`.

Não utilizar as regras nativas de transição de comprador, vendedor ou operação interna para reconstruir artificialmente o histórico de um pedido vindo de canal externo.

#### Atomicidade entre status e histórico

Quando uma sincronização externa válida realmente alterar `Order.status`, a mudança de status e a criação do respectivo `OrderEvent` deverão ocorrer dentro da mesma transação serializável.

Não poderá existir estado intermediário em que:

- `Order.status` tenha sido alterado sem o respectivo evento; ou
- o evento tenha sido criado sem a alteração efetiva de `Order.status`.

O retry transacional já existente continuará protegendo conflitos concorrentes.

Após eventual retry, a decisão deverá sempre considerar novamente o estado mais recente lido dentro da transação.

#### OrderEvent

Somente quando houver mudança real de status deverá ser criado exatamente um `OrderEvent`.

O evento deverá utilizar:

- `type = STATUS_CHANGED`;
- `actorUserId = null`;
- `actorRole = "system"`;
- `fromStatus` igual ao `Order.status` persistido antes da mudança;
- `toStatus` igual ao novo `canonicalStatus`;
- mensagem indicando que a alteração foi proveniente de sincronização de canal externo.

O `meta` poderá conter somente:

- `salesChannelId`;
- `externalOrderId`;
- `externalStatus`, quando houver valor externo válido.

Não armazenar payload bruto do marketplace no evento.

#### Situações que não geram OrderEvent

Não criar `OrderEvent` quando:

- `canonicalStatus` não for informado;
- `canonicalStatus` for igual ao status atual;
- a entrada for `ignored_stale`;
- a sincronização apenas enriquecer comprador, destinatário, endereço, metadata ou campos da referência externa;
- nenhuma mudança real de `Order.status` ocorrer.

A repetição idempotente da mesma sincronização não deverá produzir eventos adicionais.

#### Lifecycle timestamps

Este micro-passo não altera timestamps de lifecycle.

Em especial:

- `externalUpdatedAt` não será usado como `paidAt`;
- `externalUpdatedAt` não será usado como `inTransitAt`;
- `externalUpdatedAt` não será usado como `deliveredAt`;
- `externalUpdatedAt` não será usado como `cancelledAt`;
- nenhum timestamp será aproximado a partir do status recebido.

Datas específicas de lifecycle continuarão fora deste micro-passo.

#### Prisma e migration

A estrutura atual já suporta esta implementação.

`OrderEvent` possui:

- `type`;
- `actorUserId`;
- `actorRole`;
- `fromStatus`;
- `toStatus`;
- `message`;
- `meta`.

`OrderEventType` já possui `STATUS_CHANGED`.

Portanto:

- não alterar `schema.prisma`;
- não criar migration;
- não executar `prisma format`;
- não atualizar Prisma.

#### Limites deste micro-passo

A implementação de `canonicalStatus` e `OrderEvent` não autoriza:

- reconciliar `OrderItem`;
- alterar timestamps de lifecycle;
- criar endpoint público;
- registrar `ExternalOrderIngestionService` no `OrdersModule`;
- criar conector de Mercado Livre, Shopee ou outro marketplace;
- alterar regras nativas de status dos pedidos internos do Marto.

### Implementação e validação concluídas — canonicalStatus e histórico externo

A atualização segura de `Order.status` por meio de `canonicalStatus` foi implementada no `ExternalOrderIngestionService`.

A implementação permanece dentro da transação serializável já existente e não exigiu alteração de `schema.prisma` nem migration.

Na atualização de pedido externo existente:

- o `Order.status` é relido dentro da própria transação;
- `canonicalStatus` ausente preserva o status atual;
- `canonicalStatus` igual ao status atual não gera escrita de status nem novo evento;
- entrada comprovadamente stale não altera `Order.status`;
- `canonicalStatus` diferente, válido e não stale atualiza o mesmo `Order` canônico;
- uma mudança real de status cria exatamente um `OrderEvent` na mesma transação.

O evento de mudança externa utiliza:

- `type = STATUS_CHANGED`;
- `actorUserId = null`;
- `actorRole = "system"`;
- `fromStatus` igual ao status persistido imediatamente antes da mudança;
- `toStatus` igual ao novo `canonicalStatus`;
- mensagem identificando atualização por sincronização de canal externo;
- `meta` limitado a `salesChannelId`, `externalOrderId` e, somente quando recebido, `externalStatus`.

Nenhum payload bruto do marketplace é armazenado no `OrderEvent`.

#### Validação realizada

A implementação foi validada exclusivamente no PostgreSQL isolado `marto_ops_test`.

Baseline utilizado:

- `Order.status = PAID`;
- `externalStatus = ready_to_ship`;
- `externalUpdatedAt = 2026-09-05 12:28:00`;
- `OrderEvent` com contagem zero;
- `OrderItem` com contagem um.

Foram verificados com sucesso:

- mudança real `PAID -> READY_FOR_PICKUP`;
- criação de exatamente um `OrderEvent` para essa mudança;
- `fromStatus = PAID`;
- `toStatus = READY_FOR_PICKUP`;
- `actorUserId = null`;
- `actorRole = system`;
- `meta` com `salesChannelId`, `externalOrderId` e `externalStatus`;
- repetição de `READY_FOR_PICKUP` sem criação de segundo evento;
- ausência de `canonicalStatus` preservando `READY_FOR_PICKUP` sem novo evento;
- entrada stale tentando alterar para `IN_TRANSIT` sendo retornada como `ignored_stale`;
- entrada stale sem alterar `Order.status`, `externalStatus` ou `externalUpdatedAt`;
- segunda mudança real `READY_FOR_PICKUP -> IN_TRANSIT`;
- criação de exatamente um segundo `OrderEvent`;
- evento sem `externalStatus` recebido gerando `meta` somente com `salesChannelId` e `externalOrderId`;
- repetição idempotente da sincronização de `IN_TRANSIT` sem criação de terceiro evento;
- quantidade de `OrderItem` permanecendo inalterada.

Após as mudanças canônicas, também foi conferido que permaneceram `NULL`:

- `paidAt`;
- `confirmedAt`;
- `readyForPickupAt`;
- `inTransitAt`;
- `deliveredAt`;
- `completedAt`;
- `cancelledAt`;
- `returnRequestedAt`;
- `returnInTransitAt`;
- `returnedAt`;
- `disputeAt`.

Portanto, a sincronização externa não inventou nem aproximou timestamps de lifecycle a partir de `externalUpdatedAt` ou do status recebido.

O build da API foi executado após a implementação e concluído sem erros.

Nenhum runner temporário `.tmp-*` permanece no diretório `apps/api`.

### Micro-checkpoint — definição estrutural da identidade externa dos itens

Antes de implementar reconciliação automática de `OrderItem`, fica definida a estrutura mínima necessária para identificar de forma estável cada linha de um pedido externo.

Nenhuma implementação de schema ou código será realizada neste micro-checkpoint.

#### externalItemId no contrato normalizado

`NormalizedExternalOrderItem` deverá futuramente receber:

`externalItemId: string`

Para pedidos externos novos, `externalItemId` deverá ser obrigatório.

O valor deverá:

- identificar de forma estável uma linha dentro daquele pedido externo;
- ser fornecido pelo adaptador/conector do canal;
- ser normalizado com `trim`;
- não ser vazio;
- não depender de `title`, `sku`, posição no array ou preço;
- não ser confundido obrigatoriamente com ID de produto ou anúncio do marketplace.

Quando um canal não possuir um identificador de linha pronto, caberá ao adaptador produzir uma identidade estável baseada somente em identificadores imutáveis e confiáveis fornecidos pela própria origem.

Dentro de uma mesma `ExternalOrderReference`, dois itens recebidos não poderão possuir o mesmo `externalItemId`.

#### ExternalOrderItemReference

Será criada futuramente uma entidade genérica:

`ExternalOrderItemReference`

Estrutura mínima prevista:

- `id`;
- `orderItemId`;
- `externalOrderReferenceId`;
- `externalItemId`;
- `createdAt`;
- `updatedAt`.

Ela será responsável somente pelo vínculo entre a linha externa e o `OrderItem` canônico.

Não adicionar campos específicos de Mercado Livre, Shopee ou outro marketplace ao `OrderItem`.

#### Relações

A estrutura deverá relacionar:

`ExternalOrderReference -> ExternalOrderItemReference -> OrderItem`

A exclusão de um `ExternalOrderReference` deverá remover suas referências de itens dependentes.

A exclusão de um `OrderItem` deverá remover suas referências externas dependentes.

A exclusão da referência não deverá apagar automaticamente o `OrderItem` por efeito inverso da relação.

#### Unicidade

Deverão ser protegidas pelo menos as seguintes garantias:

- `(externalOrderReferenceId, externalItemId)` único;
- um mesmo `OrderItem` não poderá ser vinculado duas vezes à mesma `ExternalOrderReference`.

Não tornar `externalItemId` globalmente único, pois canais e pedidos distintos podem reutilizar o mesmo identificador.

Também não tornar `orderItemId` globalmente único na tabela de referência, pois o desenho deve continuar permitindo que um mesmo pedido canônico possua referências externas distintas quando arquiteturalmente necessário.

#### Integridade do pedido

Uma `ExternalOrderItemReference` somente poderá relacionar:

- um `OrderItem` pertencente ao mesmo `Order`;
- uma `ExternalOrderReference` pertencente a esse mesmo `Order`.

Essa integridade deverá ser validada dentro da transação de ingestão antes de qualquer escrita.

Não será permitido relacionar item de um pedido canônico com referência externa pertencente a outro pedido.

#### Criação de novo pedido externo

Depois da estrutura estar implementada, a criação de um novo pedido externo deverá produzir atomicamente:

`Order + OrderItem(s) + ExternalOrderReference + ExternalOrderItemReference(s)`

Se qualquer vínculo de item falhar, toda a criação deverá sofrer rollback.

Não poderá existir novo `OrderItem` externo sem sua identidade de linha quando o fluxo já estiver utilizando esta nova estrutura.

#### Pedido externo existente

A existência de `ExternalOrderItemReference` permitirá futuramente a reconciliação segura:

- `externalItemId` já conhecido -> localizar e atualizar o mesmo `OrderItem`;
- `externalItemId` novo -> criar novo `OrderItem` e sua referência;
- item omitido de resposta parcial -> preservar;
- remoção/cancelamento -> somente mediante sinal explícito e confiável da origem.

A lógica efetiva de atualização, criação ou remoção de itens ainda não será implementada neste micro-checkpoint.

#### Pedidos existentes sem referência de item

Pedidos externos criados antes da ativação de `ExternalOrderItemReference` poderão possuir `OrderItem` canônicos sem identidade externa de linha vinculada.

Esses itens não poderão ser associados automaticamente a um `externalItemId` posterior usando:

- `title`;
- `sku`;
- posição no array;
- preço;
- quantidade;
- combinação desses campos.

Enquanto não existir um vínculo confiável, a ausência de `ExternalOrderItemReference` em um pedido já existente deverá ser tratada como estado legado não reconciliável automaticamente.

Nesse cenário:

- não presumir que um `externalItemId` recebido representa necessariamente um item novo;
- não criar automaticamente um novo `OrderItem` apenas porque a referência externa ainda não existe;
- não substituir nem apagar `OrderItem` existente;
- preservar os itens canônicos atuais;
- permitir que status, comprador, destinatário e demais campos independentes continuem sendo sincronizados normalmente;
- exigir uma estratégia explícita e segura de bootstrap/backfill antes de habilitar reconciliação automática desses itens.

O bootstrap de referências históricas será uma etapa separada e não poderá usar heurísticas frágeis para inventar correspondências.

Depois que um pedido possuir cobertura confiável de identidade externa para seus itens, ele poderá entrar no fluxo normal de reconciliação por `externalItemId`.

Pedidos externos criados após a ativação completa desta estrutura deverão nascer já com `ExternalOrderItemReference` para todos os seus itens, evitando a criação de novos casos legados.

#### Compatibilidade atual

Foi confirmado que atualmente:

- `NormalizedExternalOrderItem` ainda não possui `externalItemId`;
- não existe `ExternalOrderItemReference` no código ou no Prisma;
- `ExternalOrderIngestionService` ainda não está registrado no `OrdersModule`;
- não existe endpoint ou conector ativo utilizando esse contrato;
- a criação atual gera `OrderItem(s)` e `ExternalOrderReference` dentro da mesma transação serializável.

Portanto, a introdução futura da identidade de item poderá ser feita de forma controlada antes da exposição pública do motor.

#### Limites deste micro-checkpoint

Ainda não:

- alterar `NormalizedExternalOrderItem`;
- alterar `schema.prisma`;
- criar migration;
- reconciliar `OrderItem`;
- modificar o fluxo de criação;
- criar endpoint;
- registrar `ExternalOrderIngestionService` no `OrdersModule`;
- criar conector de marketplace;
- executar `prisma format`;
- atualizar Prisma.

### Micro-checkpoint — externalItemId incorporado ao contrato normalizado

A primeira parte estrutural da identidade externa dos itens foi implementada no contrato normalizado.

`NormalizedExternalOrderItem` agora possui obrigatoriamente:

`externalItemId: string`

Neste micro-passo foi alterado somente:

`apps/api/src/modules/orders/types/normalized-external-order.ts`

Nenhuma validação de runtime de `externalItemId` foi adicionada ainda.

Também não foram alterados:

- `ExternalOrderIngestionService`;
- `schema.prisma`;
- migrations;
- `OrderItem`;
- `ExternalOrderReference`;
- fluxo de criação de pedido externo;
- fluxo de atualização de pedido externo.

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

A introdução do campo no contrato não apresentou erro de compilação.

Este checkpoint ainda não cria `ExternalOrderItemReference` e não habilita reconciliação de itens.

O próximo passo estrutural deverá ser preparado somente depois deste contrato estar protegido no Git.

### Micro-checkpoint — estrutura Prisma de ExternalOrderItemReference

A estrutura Prisma para a identidade externa estável dos itens foi preparada.

Foi criado o model:

`ExternalOrderItemReference`

com os campos:

- `id`;
- `orderItemId`;
- `externalOrderReferenceId`;
- `externalItemId`;
- `createdAt`;
- `updatedAt`.

Foram adicionadas as relações:

`ExternalOrderReference -> ExternalOrderItemReference -> OrderItem`

com `onDelete: Cascade` nas referências dependentes.

Foram definidas as seguintes garantias estruturais:

- `(externalOrderReferenceId, externalItemId)` é único;
- `(externalOrderReferenceId, orderItemId)` é único;
- `orderItemId` possui índice próprio.

Também foram adicionadas as relações reversas em:

- `OrderItem`;
- `ExternalOrderReference`.

Este micro-passo alterou somente:

`packages/db/prisma/schema.prisma`

Ainda não existe migration para esta estrutura.

Também não foram alterados:

- `ExternalOrderIngestionService`;
- fluxo de criação de pedido externo;
- fluxo de atualização de pedido externo;
- reconciliação de `OrderItem`;
- validação de runtime de `externalItemId`;
- endpoints;
- `OrdersModule`.

A integridade que exige que o `OrderItem` pertença ao mesmo `Order` da `ExternalOrderReference` não é garantida somente por estas FKs e deverá ser validada transacionalmente no serviço em etapa posterior.

Validações realizadas:

- `git diff --check` — aprovado;
- `prisma validate` — aprovado;
- `prisma generate` com Prisma `6.19.1` — aprovado.

O aviso de versão mais nova do Prisma foi ignorado intencionalmente. Nenhuma atualização de Prisma foi realizada.

Nenhum `prisma format` foi executado.

Este checkpoint ainda não altera o banco de dados.

### Micro-checkpoint — migration de ExternalOrderItemReference

A migration correspondente à estrutura de identidade externa dos itens foi criada e validada no banco de teste.

Migration:

`20260912185200_add_external_order_item_reference`

A migration cria somente a tabela:

`ExternalOrderItemReference`

com:

- chave primária em `id`;
- índice em `orderItemId`;
- unicidade de `(externalOrderReferenceId, externalItemId)`;
- unicidade de `(externalOrderReferenceId, orderItemId)`;
- FK de `orderItemId` para `OrderItem(id)` com `ON DELETE CASCADE`;
- FK de `externalOrderReferenceId` para `ExternalOrderReference(id)` com `ON DELETE CASCADE`.

O SQL gerado foi revisado antes da aplicação e não contém operações destrutivas sobre tabelas existentes.

A migration foi aplicada somente no banco de teste:

`marto_ops_test`

Resultado:

- antes: 65 migrations;
- depois: 66 migrations;
- `prisma migrate status` confirmou `Database schema is up to date!`.

A estrutura física também foi conferida diretamente no PostgreSQL com `\d "ExternalOrderItemReference"` e corresponde ao schema planejado.

O banco normal `marto` não foi alterado.

Ainda não foram implementados:

- validação de runtime de `externalItemId`;
- criação automática de `ExternalOrderItemReference` no fluxo de pedido externo;
- reconciliação de `OrderItem`;
- bootstrap/backfill de pedidos legados;
- alterações no `ExternalOrderIngestionService`;
- endpoints;
- registro do serviço no `OrdersModule`.

Nenhum `prisma format` foi executado e nenhuma atualização do Prisma foi realizada.

### Micro-checkpoint — validação de runtime de externalItemId

A validação de runtime de `externalItemId` foi adicionada ao fluxo de criação de pedidos externos.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Dentro de `validateCreateInput()`, cada item agora exige um `externalItemId` válido.

Regras implementadas:

- `externalItemId` deve ser uma string não vazia após `trim()`;
- valor ausente ou inválido é rejeitado;
- string vazia ou contendo somente espaços é rejeitada;
- `externalItemId` deve ser único dentro do mesmo pedido externo;
- a verificação de duplicidade considera o valor normalizado com `trim()`.

Exemplo:

`item-1`

e

` item-1 `

são considerados a mesma identidade e a criação é rejeitada.

Nenhuma referência de item é criada ainda neste micro-passo.

Também não foram alterados:

- `schema.prisma`;
- migrations;
- fluxo de atualização de itens;
- reconciliação de `OrderItem`;
- bootstrap/backfill de pedidos legados;
- endpoints;
- `OrdersModule`.

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado;
- teste pelo método público `ingest()` no banco `marto_ops_test`.

Casos testados:

- `externalItemId` ausente — rejeitado;
- `externalItemId` contendo somente espaços — rejeitado;
- dois itens com o mesmo `externalItemId` após `trim()` — rejeitados.

Nos três casos o resultado foi o erro esperado.

Também foi confirmado:

`REFERENCIAS_CRIADAS=0`

Nenhuma `ExternalOrderReference` foi criada pelos casos inválidos.

O runner utilizado para o teste foi temporário e foi removido após a validação.

Este checkpoint ainda não cria `ExternalOrderItemReference` automaticamente junto com novos pedidos externos.

### Micro-checkpoint — criação atômica das referências externas de item

O fluxo de criação de novos pedidos externos passou a criar também as referências externas de cada item.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

A criação permanece dentro da mesma transação `Serializable`.

A sequência transacional agora é:

`Order -> ExternalOrderReference -> OrderItem(s) -> ExternalOrderItemReference(s)`

Para cada item normalizado:

- `externalItemId` é normalizado com `trim()`;
- `externalItemId` não é armazenado em `OrderItem`;
- o `OrderItem` canônico é criado normalmente;
- uma `ExternalOrderItemReference` é criada ligando esse `OrderItem` à `ExternalOrderReference`;
- a identidade externa persistida é o `externalItemId` normalizado.

Depois das gravações, o `Order` é relido com os mesmos dados retornados anteriormente:

- `items`;
- `externalOrderReferences`.

Assim, o formato atual do retorno de criação foi preservado.

Atomicidade:

Se qualquer etapa falhar, toda a transação é revertida.

Foram realizados testes controlados no banco:

`marto_ops_test`

Teste de criação válida com dois itens:

- `SUCCESS_ACTION=create`;
- `SUCCESS_ITEMS=2`;
- `SUCCESS_ORDER_REFS=1`;
- `SUCCESS_ITEM_REFS=2`;
- `SUCCESS_EXTERNAL_ITEM_IDS=line-1,line-2`;
- `SUCCESS_SAME_ORDER=true`.

Isso confirmou que:

- os dois `OrderItem` foram criados;
- cada item recebeu uma `ExternalOrderItemReference`;
- o `externalItemId` foi persistido já normalizado;
- todas as referências de item pertencem ao mesmo `Order` da `ExternalOrderReference`.

Também foi executado um teste de rollback provocando falha durante `tx.orderItem.create()` depois do início da transação.

Resultado:

- `ROLLBACK_REFERENCES=0`;
- `ROLLBACK_ORDERS=0`.

Portanto, nenhuma criação parcial permaneceu no banco após a falha.

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado;
- criação atômica com dois itens — aprovada;
- rollback total após falha durante criação — aprovado.

O runner utilizado nos testes foi temporário e foi removido.

Ainda não foram implementados:

- reconciliação de itens em pedidos externos já existentes;
- criação automática de novos itens durante atualização;
- remoção/cancelamento de itens;
- bootstrap/backfill de pedidos legados sem `ExternalOrderItemReference`;
- endpoints;
- registro do serviço no `OrdersModule`.

Nenhuma alteração adicional de Prisma ou migration foi necessária neste micro-passo.

### Micro-checkpoint — leitura transacional da identidade dos itens no update

O fluxo de atualização de pedidos externos passou a carregar, dentro da mesma transação `Serializable`, os dados mínimos necessários para classificar o estado de identidade dos itens.

No `existingReference` agora também são lidos:

- os `OrderItem` pertencentes ao `Order`, somente com `id`;
- as `ExternalOrderItemReference` pertencentes à referência externa, com:
  - `id`;
  - `orderItemId`;
  - `externalItemId`.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Este micro-passo é somente de leitura.

Não foram adicionadas ainda:

- classificação de pedido legado;
- reconciliação de itens;
- criação de `OrderItem` durante atualização;
- criação de `ExternalOrderItemReference` durante atualização;
- atualização ou remoção de itens existentes;
- associação automática por SKU, título, posição, quantidade ou preço.

O comportamento atual de atualização permanece preservado.

A fixture legada `ops-test-order-001` foi inspecionada no banco `marto_ops_test` e possui:

- 1 `OrderItem` canônico;
- 0 `ExternalOrderItemReference`.

Também foi confirmado que as três referências externas legadas atualmente presentes no banco de teste possuem itens canônicos, mas nenhuma referência externa de item.

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este checkpoint apenas prepara os dados necessários para que a próxima etapa consiga distinguir com segurança pedido legado de pedido com identidade externa de item já estabelecida.

### Micro-checkpoint — classificação segura do estado de identidade dos itens

Após a leitura transacional dos `OrderItem` e das `ExternalOrderItemReference`, o fluxo de atualização passou a classificar internamente o estado de identidade dos itens.

A classificação ocorre somente depois da proteção contra sincronização stale e ainda não executa nenhuma reconciliação ou escrita de item.

Estados definidos:

- `items_omitted`
  - o payload de atualização não trouxe `items`;
  - os itens existentes devem permanecer preservados.

- `legacy_unlinked`
  - existem `OrderItem` canônicos;
  - não existe nenhuma `ExternalOrderItemReference` para aquela referência externa;
  - representa o estado legado que não pode ter vínculos inferidos automaticamente.

- `identified_complete`
  - existem `OrderItem` canônicos;
  - a quantidade de `ExternalOrderItemReference` é igual à quantidade de itens canônicos;
  - todas as referências externas apontam para `OrderItem` pertencentes ao mesmo `Order`;
  - somente este estado representa cobertura completa de identidade para futura reconciliação.

- `empty_unidentified`
  - não existem `OrderItem`;
  - não existem `ExternalOrderItemReference`;
  - o estado fica separado do legado para não assumir comportamento automaticamente.

- `inconsistent`
  - existe identidade parcial ou estruturalmente incoerente;
  - não deve ser tratada como identidade completa.

Para validar a integridade estrutural, os IDs dos `OrderItem` do pedido são carregados em um `Set` e cada `ExternalOrderItemReference.orderItemId` precisa pertencer a esse conjunto.

A classificação foi adicionada em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Este micro-passo ainda não:

- cria `OrderItem`;
- altera `OrderItem`;
- remove `OrderItem`;
- cria `ExternalOrderItemReference`;
- altera `ExternalOrderItemReference`;
- associa item legado por SKU, título, posição, quantidade ou preço;
- executa reconciliação;
- executa bootstrap/backfill;
- altera o resultado atual da sincronização com base em `itemIdentityState`.

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

A variável `itemIdentityState` permanece apenas como classificação interna preparatória. Nenhuma decisão operacional de reconciliação utiliza essa classificação neste checkpoint.

### Micro-checkpoint — extração da validação comum de itens externos

As validações estruturais dos itens externos foram extraídas de `validateCreateInput()` para um método reutilizável:

`validateExternalItems()`.

O método concentra as seguintes regras já existentes:

- `externalItemId` obrigatório após `trim`;
- `externalItemId` único dentro do pedido externo;
- título obrigatório;
- quantidade inteira maior que zero;
- `unitPrice` válido, finito e maior ou igual a zero.

As regras exclusivas da criação permanecem em `validateCreateInput()`:

- `canonicalStatus` obrigatório;
- pelo menos um item obrigatório.

`validateCreateInput()` continua chamando a validação comum dos itens, preservando o comportamento anterior da criação.

Neste checkpoint, `validateExternalItems()` ainda não é chamado pelo fluxo de atualização.

Não foram alterados:

- `itemIdentityState`;
- regras de `productId`;
- criação de `OrderItem`;
- atualização de `OrderItem`;
- criação ou alteração de `ExternalOrderItemReference`;
- reconciliação de itens;
- comportamento de pedidos legados.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo é somente uma refatoração preparatória para evitar critérios diferentes entre criação e futura atualização de itens externos.

### Micro-checkpoint — validação condicional de itens no update com identidade completa

O fluxo de atualização de pedidos externos passou a aplicar `validateExternalItems()` somente quando os itens possuem identidade externa completa e o payload de atualização realmente contém `items`.

A validação ocorre somente quando:

- `itemIdentityState === 'identified_complete'`;
- `normalized.items !== undefined`.

A chamada é executada depois da proteção contra sincronização stale e antes das demais atualizações do pedido.

Com isso:

- payload stale continua sendo ignorado antes de qualquer validação de item;
- `items_omitted` não executa validação de itens;
- `legacy_unlinked` não executa validação de itens;
- `empty_unidentified` não executa validação de itens;
- `inconsistent` não executa validação de itens;
- somente `identified_complete` permite que o conteúdo de `items` seja tratado como validável nesta etapa.

Pedidos legados continuam protegidos: mesmo que o payload traga `items`, nenhum vínculo é inferido e os itens não impedem, por si só, a sincronização dos demais campos do pedido.

Para pedidos com identidade completa, um payload de itens inválido pode interromper a atualização transacional antes das escritas, utilizando as mesmas regras estruturais já aplicadas à criação.

As regras validadas são:

- `externalItemId` obrigatório;
- `externalItemId` único dentro do pedido externo;
- título obrigatório;
- quantidade inteira maior que zero;
- `unitPrice` válido, finito e maior ou igual a zero.

Este checkpoint ainda não:

- cria `OrderItem`;
- atualiza `OrderItem`;
- remove `OrderItem`;
- cria ou altera `ExternalOrderItemReference`;
- compara conteúdo do item recebido com o item canônico;
- executa reconciliação;
- associa item legado;
- executa bootstrap/backfill.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas estabelece quando um payload de itens já pode ser considerado estruturalmente validável. Nenhuma escrita de item foi adicionada.

### Micro-checkpoint — correspondência somente-leitura por externalItemId

Para pedidos em estado `identified_complete` com `items` presentes e estruturalmente válidos, o fluxo de atualização passou a preparar uma correspondência interna entre os itens recebidos e as referências externas já existentes.

A correspondência utiliza exclusivamente:

`externalItemId recebido -> ExternalOrderItemReference -> OrderItem`

Foi criado um `Map` indexado pelo `externalItemId` persistido em `existingReference.externalItems`.

Para cada item recebido é produzido internamente:

- `externalItemId`;
- `externalOrderItemReferenceId`, quando houver correspondência;
- `orderItemId`, quando houver correspondência.

Quando o `externalItemId` recebido não possui referência externa correspondente:

- `externalOrderItemReferenceId` fica `null`;
- `orderItemId` fica `null`.

Neste checkpoint, ausência de correspondência não significa automaticamente item novo e não gera nenhuma escrita.

Não existe fallback de correspondência por:

- SKU;
- título;
- posição no array;
- quantidade;
- preço;
- combinação desses campos.

A correspondência é preparada somente dentro do estado `identified_complete`, após `validateExternalItems()`.

A variável `incomingItemMatches` ainda não controla nenhuma decisão operacional.

Este checkpoint ainda não:

- cria `OrderItem`;
- atualiza `OrderItem`;
- remove `OrderItem`;
- cria ou altera `ExternalOrderItemReference`;
- rejeita `externalItemId` desconhecido;
- interpreta ausência no payload como remoção;
- executa reconciliação;
- associa itens legados;
- executa bootstrap/backfill.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas prepara uma correspondência determinística por identidade externa já estabelecida, sem alterar dados.

### Micro-checkpoint — classificação do resultado da correspondência dos itens

Após a correspondência somente-leitura por `externalItemId`, o fluxo de atualização passou a classificar internamente o resultado do conjunto recebido.

A classificação ocorre somente para pedidos em estado `identified_complete`, com `items` presentes e estruturalmente válidos.

Estados definidos:

- `items_empty`
  - o payload trouxe `items: []`;
  - não significa remoção dos itens existentes.

- `contains_unmatched`
  - pelo menos um `externalItemId` recebido não possui `ExternalOrderItemReference` correspondente;
  - neste checkpoint, isso não significa automaticamente item novo e não gera rejeição.

- `matched_complete_set`
  - todos os itens recebidos possuem correspondência;
  - a quantidade recebida é igual à quantidade de referências externas existentes;
  - representa cobertura completa do conjunto identificado.

- `matched_subset`
  - todos os itens recebidos possuem correspondência;
  - o payload contém somente parte das referências externas existentes;
  - itens ausentes no payload permanecem preservados.

A classificação utiliza `incomingItemMatches`, que já foi construído exclusivamente a partir de `externalItemId`.

A variável `incomingItemMatchState` ainda não controla nenhuma decisão operacional.

Neste checkpoint:

- `items: []` não remove itens;
- item ausente do payload não é considerado removido;
- `externalItemId` desconhecido não é rejeitado;
- `externalItemId` desconhecido não é criado automaticamente;
- nenhuma atualização de `OrderItem` ocorre;
- nenhuma alteração de `ExternalOrderItemReference` ocorre;
- nenhuma reconciliação é executada.

Não existe correspondência alternativa por SKU, título, posição, quantidade ou preço.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas distingue os possíveis resultados da correspondência antes que qualquer política de reconciliação seja autorizada.

### Micro-checkpoint — elegibilidade preparatória para futura atualização de itens

Após a classificação do resultado da correspondência por `externalItemId`, o fluxo passou a classificar internamente se o conjunto recebido pode ser considerado elegível para uma futura atualização de itens.

Foi adicionada a variável:

`itemUpdateEligibility`

Estados definidos:

- `matched_items_only`
  - aplicado quando `incomingItemMatchState` é `matched_complete_set` ou `matched_subset`;
  - somente itens já correspondidos por identidade externa conhecida poderão ser considerados em uma futura etapa;
  - no caso de subset, itens ausentes continuam preservados.

- `blocked_unmatched`
  - aplicado quando `incomingItemMatchState` é `contains_unmatched`;
  - existe pelo menos um `externalItemId` recebido sem referência conhecida;
  - nenhuma escrita de item é autorizada neste checkpoint.

- `preserve_items`
  - aplicado aos demais estados, atualmente incluindo `items_empty`;
  - os itens canônicos existentes permanecem preservados.

Esta classificação ainda não possui efeito operacional.

Neste checkpoint:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- `blocked_unmatched` ainda não gera erro;
- `matched_items_only` ainda não executa update;
- `preserve_items` apenas expressa a política preparatória de preservação;
- não existe inferência por SKU, título, posição, quantidade ou preço;
- não existe interpretação de ausência no payload como remoção.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas define a elegibilidade interna para uma futura reconciliação, sem executar qualquer escrita de item.

### Micro-checkpoint — leitura canônica ampliada para futura comparação de itens

Após a proteção da classificação de elegibilidade dos itens, a leitura transacional do pedido foi ampliada para disponibilizar os campos canônicos necessários a uma futura comparação segura dos itens correspondidos.

Antes deste micro-passo, `order.items` selecionava somente:

- `id`.

A leitura passou a incluir também:

- `productId`;
- `titleSnapshot`;
- `skuSnapshot`;
- `variationSnapshot`;
- `quantity`;
- `unitPrice`.

Esta ampliação ocorre dentro da mesma leitura transacional já utilizada pelo `updateExternalOrder()`.

Este checkpoint ainda é exclusivamente de leitura.

Neste micro-passo:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- `itemUpdateEligibility` continua sem controlar qualquer escrita;
- nenhuma comparação operacional entre payload e item canônico foi adicionada;
- nenhum campo recebido é aplicado ao item canônico;
- não existe inferência por SKU, título, posição, quantidade ou preço;
- ausência de item no payload continua sem significar remoção.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas disponibiliza os dados canônicos necessários para uma futura comparação idempotente, sem executar reconciliação ou escrita de item.

### Micro-checkpoint — vínculo somente-leitura entre identidade externa e item canônico

Após a ampliação da leitura dos `OrderItem`, o fluxo passou a ligar em memória cada identidade externa já conhecida ao respectivo item canônico do pedido.

Foi criado o mapa:

`canonicalOrderItemsById`

Esse mapa utiliza:

`OrderItem.id -> OrderItem`

Durante a construção de `incomingItemMatches`, o fluxo agora:

1. normaliza e localiza o `externalItemId`;
2. encontra a `ExternalOrderItemReference`;
3. utiliza o `orderItemId` dessa referência;
4. localiza o `OrderItem` canônico correspondente;
5. inclui esse objeto no resultado como `canonicalOrderItem`.

A cadeia de identidade utilizada é:

`externalItemId -> ExternalOrderItemReference -> orderItemId -> OrderItem`

Este checkpoint continua exclusivamente de leitura e preparação.

Neste micro-passo:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- nenhum campo recebido é comparado operacionalmente com o item canônico;
- nenhuma diferença entre payload e estado canônico produz escrita;
- `itemUpdateEligibility` continua sem controlar qualquer escrita;
- item desconhecido continua sem ser criado ou rejeitado automaticamente;
- item ausente no payload continua sem significar remoção;
- não existe fallback de identidade por SKU, título, posição, quantidade ou preço.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas disponibiliza, dentro de `incomingItemMatches`, o `OrderItem` canônico associado a uma identidade externa já conhecida.

### Micro-checkpoint — comparação escalar somente-leitura dos itens correspondidos

Após o vínculo entre a identidade externa e o `OrderItem` canônico, o fluxo passou a comparar em memória alguns campos simples do item recebido com os valores atualmente armazenados no item canônico.

Foi adicionada a estrutura:

`scalarItemComparison`

A comparação é produzida somente quando existe `canonicalOrderItem`. Caso contrário, o resultado permanece `null`.

Campos comparados neste checkpoint:

- `titleMatches`
  - compara `titleSnapshot` com `item.title.trim()`.

- `skuMatches`
  - compara `skuSnapshot` com o SKU recebido normalizado por `trim()`;
  - SKU ausente ou vazio é normalizado para `null`, mantendo a mesma regra utilizada na criação.

- `quantityMatches`
  - compara a quantidade canônica com `item.quantity`.

- `unitPriceMatches`
  - converte o preço recebido para `Prisma.Decimal`;
  - compara com `OrderItem.unitPrice` utilizando `Decimal.equals()`.

Este checkpoint continua exclusivamente de leitura e análise.

Neste micro-passo:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- nenhuma diferença detectada produz escrita;
- `itemUpdateEligibility` continua sem controlar qualquer escrita;
- `productId` ainda não é comparado;
- `variationSnapshot` ainda não é comparado;
- item desconhecido continua sem ser criado ou rejeitado automaticamente;
- item ausente no payload continua sem significar remoção;
- não existe fallback de identidade por SKU, título, posição, quantidade ou preço.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas detecta igualdade ou diferença de campos escalares simples em memória, sem executar reconciliação ou escrita.

### Micro-checkpoint — classificação somente-leitura da comparação escalar

Após a criação de `scalarItemComparison`, o fluxo passou a classificar em memória o resultado dessa comparação.

Foi adicionada a estrutura:

`scalarItemComparisonState`

Estados possíveis neste checkpoint:

- `not_comparable`
  - usado quando `scalarItemComparison` é `null`;
  - portanto, não existe `canonicalOrderItem` disponível para comparação.

- `matches`
  - usado somente quando todos os quatro campos escalares comparados são iguais:
    - `titleMatches`;
    - `skuMatches`;
    - `quantityMatches`;
    - `unitPriceMatches`.

- `differs`
  - usado quando existe comparação válida, mas pelo menos um dos quatro campos acima é diferente.

Este checkpoint continua exclusivamente de leitura e classificação em memória.

Neste micro-passo:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- `scalarItemComparisonState` não produz escrita;
- `scalarItemComparisonState` não controla `itemUpdateEligibility`;
- `itemUpdateEligibility` continua sem efeito operacional;
- `productId` continua fora da comparação;
- `variationSnapshot` continua fora da comparação;
- item desconhecido continua sem ser criado ou rejeitado automaticamente;
- item ausente no payload continua sem significar remoção;
- não existe fallback de identidade por SKU, título, posição, quantidade ou preço.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter ./apps/api build` — aprovado.

Este micro-passo apenas transforma o resultado das quatro comparações escalares em um estado explícito de análise, ainda sem executar reconciliação ou escrita.

### Micro-checkpoint — identificação somente-leitura das diferenças escalares

Após a criação de `scalarItemComparisonState`, o fluxo passou também a identificar em memória quais dos campos escalares suportados realmente divergem.

Foi adicionada a estrutura:

`scalarItemDifferences`

Semântica implementada:

- quando `scalarItemComparison` é `null`:
  - `scalarItemDifferences = null`;
  - não existe `OrderItem` canônico disponível para comparação.

- quando todos os quatro campos escalares comparados são iguais:
  - `scalarItemDifferences = []`.

- quando existe uma ou mais divergências:
  - `scalarItemDifferences` contém somente os nomes dos campos divergentes;
  - valores atualmente suportados:
    - `title`;
    - `sku`;
    - `quantity`;
    - `unitPrice`;
  - a lista é derivada exclusivamente de `scalarItemComparison` já calculado.

A ordem atual dos nomes segue a própria comparação:

1. `title`;
2. `sku`;
3. `quantity`;
4. `unitPrice`.

Este checkpoint continua exclusivamente de leitura e análise em memória.

Neste micro-passo:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- `scalarItemDifferences` não produz escrita;
- `scalarItemDifferences` não controla `itemUpdateEligibility`;
- `itemUpdateEligibility` continua sem efeito operacional;
- `productId` continua fora da comparação;
- `variationSnapshot` continua fora da comparação;
- identidade não é inferida por SKU, título, posição, quantidade ou preço;
- item ausente no payload continua sem significar remoção.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter api build` — aprovado;
- teste específico `external-order-ingestion.service.spec.ts` — 10 de 10 testes aprovados;
- suíte completa da API — 8 suítes e 17 de 17 testes aprovados.

Os testes automatizados atuais não possuem asserção direta sobre `scalarItemDifferences`, porque essa estrutura ainda permanece interna ao processamento e não produz saída ou efeito operacional observável. As suítes executadas confirmam ausência de regressão no comportamento já protegido.

Este micro-passo somente torna o estado `differs` explicável em memória, sem executar reconciliação ou escrita.

### Micro-checkpoint — detalhamento somente-leitura das diferenças escalares

Após `scalarItemDifferences`, o fluxo passou também a representar em memória os valores atual e recebido de cada campo escalar que já havia sido identificado como divergente.

Foi adicionada a estrutura:

`scalarItemDifferenceDetails`

Semântica implementada:

- quando não existe `OrderItem` canônico comparável:
  - `scalarItemDifferenceDetails = null`.

- quando existe item comparável e nenhum dos quatro campos escalares diverge:
  - `scalarItemDifferenceDetails = {}`.

- quando existe uma ou mais divergências:
  - a estrutura contém somente os campos realmente divergentes;
  - cada campo registra:
    - `current`: valor presente no `OrderItem` canônico;
    - `incoming`: valor normalizado recebido na atualização externa.

Campos atualmente suportados:

- `title`;
- `sku`;
- `quantity`;
- `unitPrice`.

Valores utilizados:

- `title`:
  - `current`: `canonicalOrderItem.titleSnapshot`;
  - `incoming`: `item.title.trim()`.

- `sku`:
  - `current`: `canonicalOrderItem.skuSnapshot`;
  - `incoming`: `normalizedSku`.

- `quantity`:
  - `current`: `canonicalOrderItem.quantity`;
  - `incoming`: `item.quantity`.

- `unitPrice`:
  - `current`: `canonicalOrderItem.unitPrice`;
  - `incoming`: `incomingUnitPrice`.

`unitPrice` permanece como `Prisma.Decimal` em memória; nenhuma conversão adicional ou persistência foi adicionada.

A estrutura reutiliza exclusivamente os resultados de `scalarItemComparison`.

Ela não cria uma segunda regra para determinar igualdade ou divergência.

Este checkpoint continua exclusivamente de leitura e análise em memória.

Neste micro-passo:

- nenhum `OrderItem` é atualizado;
- nenhum `OrderItem` é criado;
- nenhum `OrderItem` é removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- `scalarItemDifferenceDetails` não produz escrita;
- `scalarItemDifferenceDetails` não controla `itemUpdateEligibility`;
- `itemUpdateEligibility` continua sem efeito operacional;
- `productId` continua fora da comparação;
- `variationSnapshot` continua fora da comparação;
- identidade não é inferida por SKU, título, posição, quantidade ou preço;
- item ausente no payload continua sem significar remoção;
- nenhuma exposição por endpoint foi adicionada.

A alteração foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- `git diff --check` — aprovado;
- build da API com `pnpm --filter api build` — aprovado;
- teste específico `external-order-ingestion.service.spec.ts` — 10 de 10 testes aprovados;
- suíte completa da API — 8 suítes e 17 de 17 testes aprovados.

Os testes automatizados atuais não possuem asserção direta sobre `scalarItemDifferenceDetails`, porque essa estrutura permanece interna ao processamento e ainda não produz saída ou efeito operacional observável. As suítes executadas confirmam ausência de regressão no comportamento já protegido.

Este micro-passo somente detalha em memória diferenças já detectadas, sem executar reconciliação ou escrita.

### Micro-checkpoint — classificação somente-leitura da abrangência das diferenças escalares

Após `scalarItemDifferences` e `scalarItemDifferenceDetails`, o fluxo passou a classificar em memória a abrangência das diferenças escalares já identificadas.

Foi adicionada a estrutura:

`scalarItemDifferenceScope`

Semântica implementada:

- `scalarItemDifferences = null` -> `not_comparable`;
- `scalarItemDifferences = []` -> `no_differences`;
- exatamente uma diferença -> `single_field`;
- duas ou mais diferenças -> `multiple_fields`.

A classificação é derivada exclusivamente de `scalarItemDifferences` já calculado e não repete as comparações de `title`, `sku`, `quantity` ou `unitPrice`.

Este checkpoint continua exclusivamente de leitura e análise em memória.

Neste micro-passo:

- nenhum `OrderItem` é atualizado, criado ou removido;
- nenhuma `ExternalOrderItemReference` é criada ou alterada;
- `scalarItemDifferenceScope` não produz escrita;
- não controla `itemUpdateEligibility`;
- `productId` continua fora da comparação;
- `variationSnapshot` continua fora da comparação;
- identidade não é inferida por SKU, título, posição, quantidade ou preço;
- item ausente no payload continua sem significar remoção;
- nenhuma exposição por endpoint foi adicionada.

A alteração de código foi realizada somente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Validações realizadas:

- build da API — aprovado;
- teste específico `external-order-ingestion.service.spec.ts` — 10/10 aprovado;
- suíte completa da API — 8 suítes e 17/17 testes aprovados;
- `git diff --check` — aprovado.

Os testes atuais não possuem asserção direta sobre `scalarItemDifferenceScope`, pois a estrutura permanece interna e sem efeito operacional observável.

### Micro-checkpoint — resumo agregado das comparações escalares dos itens

Após a classificação individual por `scalarItemDifferenceScope`, o fluxo passou a produzir em memória um resumo agregado das comparações escalares dos itens recebidos.

Foi adicionada a estrutura:

`scalarItemComparisonSummary`

Ela é derivada exclusivamente de `incomingItemMatches` e dos valores de `scalarItemDifferenceScope` já calculados.

Campos implementados:

- `totalItems`;
- `comparableItems`;
- `notComparableItems`;
- `noDifferences`;
- `singleFieldDifferences`;
- `multipleFieldDifferences`.

Semântica implementada:

- `not_comparable`
  - incrementa `notComparableItems`;

- `no_differences`
  - incrementa `comparableItems`;
  - incrementa `noDifferences`;

- `single_field`
  - incrementa `comparableItems`;
  - incrementa `singleFieldDifferences`;

- `multiple_fields`
  - incrementa `comparableItems`;
  - incrementa `multipleFieldDifferences`.

Para `incomingItemMatches = []`, todos os contadores permanecem em zero.

Invariantes:

`totalItems = notComparableItems + noDifferences + singleFieldDifferences + multipleFieldDifferences`

`comparableItems = noDifferences + singleFieldDifferences + multipleFieldDifferences`

A estrutura não repete as comparações de `title`, `sku`, `quantity` ou `unitPrice`.

Este checkpoint continua exclusivamente de leitura e análise em memória.

Neste micro-passo:

- nenhum `OrderItem` foi atualizado, criado ou removido;
- nenhuma `ExternalOrderItemReference` foi criada ou alterada;
- `itemUpdateEligibility` não foi alterado;
- `scalarItemComparisonSummary` não produz escrita;
- nenhuma decisão operacional é tomada com base no resumo;
- `productId` continua fora da comparação;
- `variationSnapshot` continua fora da comparação;
- identidade não é inferida por SKU, título, posição, quantidade ou preço;
- item ausente no payload continua sem significar remoção;
- nenhuma exposição por endpoint foi adicionada;
- nenhuma alteração Prisma ou migration foi realizada.

Validações realizadas:

- build da API — aprovado;
- teste específico `external-order-ingestion.service.spec.ts` — 10/10 aprovado;
- suíte completa da API — 8 suítes e 17/17 testes aprovados;
- `git diff --check` — aprovado;
- alteração do serviço limitada a 37 linhas adicionadas.

Os testes atuais não possuem asserção direta sobre `scalarItemComparisonSummary`, porque a estrutura permanece interna e sem efeito operacional observável.

Checkpoint protegido no Git:

`182ee7a` — `feat(orders): resume comparacoes escalares dos itens`

### Micro-checkpoint — resumo das diferenças escalares por campo

Após `scalarItemComparisonSummary`, o fluxo passou também a resumir em memória em quais campos escalares estão concentradas as diferenças já identificadas.

Foi adicionada a estrutura:

`scalarItemDifferenceFieldSummary`

Ela é derivada exclusivamente de `scalarItemDifferences` já calculado em cada item de `incomingItemMatches`.

Campos implementados:

- `title`;
- `sku`;
- `quantity`;
- `unitPrice`.

Semântica implementada:

- `scalarItemDifferences = null`
  - não incrementa nenhum contador;

- `scalarItemDifferences = []`
  - não incrementa nenhum contador;

- presença de `title`
  - incrementa `title`;

- presença de `sku`
  - incrementa `sku`;

- presença de `quantity`
  - incrementa `quantity`;

- presença de `unitPrice`
  - incrementa `unitPrice`.

Um mesmo item pode incrementar mais de um contador.

Para `incomingItemMatches = []`, todos os contadores permanecem em zero.

A soma dos quatro contadores representa ocorrências de diferenças escalares e não necessariamente quantidade de itens divergentes.

Este checkpoint continua exclusivamente de leitura e análise em memória.

Neste micro-passo:

- nenhum `OrderItem` foi atualizado, criado ou removido;
- nenhuma `ExternalOrderItemReference` foi criada ou alterada;
- `itemUpdateEligibility` não foi alterado;
- nenhuma decisão operacional foi tomada com base no resumo;
- nenhuma comparação adicional de valores foi criada;
- `productId` permaneceu fora da comparação;
- `variationSnapshot` permaneceu fora da comparação;
- nenhuma identidade foi inferida por SKU, título, posição, quantidade ou preço;
- item ausente no payload continuou sem significar remoção;
- nenhuma exposição por endpoint foi criada;
- nenhuma alteração Prisma ou migration foi realizada.

Validações realizadas:

- build da API — aprovado;
- teste específico `external-order-ingestion.service.spec.ts` — 10/10 aprovado;
- suíte completa da API — 8 suítes e 17/17 testes aprovados;
- `git diff --check` — aprovado;
- alteração do serviço limitada a 28 linhas adicionadas.

Os testes atuais não possuem asserção direta sobre `scalarItemDifferenceFieldSummary`, porque a estrutura permanece interna e sem efeito operacional observável.

Checkpoint protegido no Git:

`6994ac2` — `feat(orders): resume diferencas escalares por campo`

### Micro-checkpoint — classificação da prontidão para futura reconciliação

Após `itemUpdateEligibility` e os resumos escalares, o fluxo passou a classificar em memória a situação atual da análise dos itens para uma futura reconciliação.

Foi adicionada a estrutura:

`scalarItemReconciliationReadiness`

Ela reutiliza exclusivamente:

- `itemUpdateEligibility`;
- `scalarItemComparisonSummary`.

Nenhuma comparação de item é repetida.

Estados implementados:

- `preserve_items`;
- `blocked_unmatched`;
- `blocked_not_comparable`;
- `no_scalar_changes`;
- `scalar_changes_detected`.

Precedência implementada:

1. `preserve_items`;
2. `blocked_unmatched`;
3. `blocked_not_comparable`;
4. `no_scalar_changes`;
5. `scalar_changes_detected`.

`blocked_not_comparable` permanece como classificação defensiva.

`scalar_changes_detected` não autoriza atualização de `OrderItem`.

`no_scalar_changes` não significa reconciliação completa do pedido, porque ainda existem dimensões fora da comparação, incluindo:

- `productId`;
- `variationSnapshot`.

Este checkpoint continua exclusivamente de leitura, classificação e análise em memória.

Neste micro-passo:

- nenhum `OrderItem` foi atualizado, criado ou removido;
- nenhuma `ExternalOrderItemReference` foi criada ou alterada;
- `itemUpdateEligibility` não foi modificado;
- nenhum estado de readiness executa escrita;
- item desconhecido não foi rejeitado automaticamente;
- nenhum backfill de item legado foi executado;
- identidade não foi inferida por SKU, título, posição, quantidade ou preço;
- item ausente no payload continuou sem significar remoção;
- `productId` permaneceu fora da comparação;
- `variationSnapshot` permaneceu fora da comparação;
- nenhuma persistência, endpoint, alteração Prisma ou migration foi criada.

Validações realizadas:

- build da API — aprovado;
- teste específico `external-order-ingestion.service.spec.ts` — 10/10 aprovado;
- suíte completa da API — 8 suítes e 17/17 testes aprovados;
- `git diff --check` — aprovado;
- alteração do serviço limitada a 12 linhas adicionadas.

Os testes atuais não possuem asserção direta sobre `scalarItemReconciliationReadiness`, porque a estrutura permanece interna e sem efeito operacional observável.

Checkpoint protegido no Git:

`7b69157` — `feat(orders): classifica prontidao para reconciliacao dos itens`

### Micro-checkpoint — comparação de productId

A definição de `productIdComparisonState` foi protegida inicialmente no Git em:

`81253bf` — `docs: define comparação de productId dos itens externos`

A implementação foi concluída, validada e protegida no Git em:

`16ce1e6` — `feat(orders): classifica comparacao de productId dos itens`

A implementação permanece exclusivamente de leitura e classificação em memória.

Estados implementados:

- `not_comparable`;
- `not_provided`;
- `invalid`;
- `matches`;
- `differs`.

A normalização implementada é:

- `undefined` -> ausência de valor comparável;
- `null` -> ausência de valor comparável;
- string fornecida -> `trim()`;
- string vazia após `trim()` -> `invalid`.

Nenhum estado executa escrita.

Neste checkpoint:

- `OrderItem.productId` não foi alterado;
- nenhuma associação automática entre produto e item foi criada;
- nenhuma `ExternalOrderItemReference` foi criada ou alterada;
- `itemUpdateEligibility` não foi alterado;
- `scalarItemReconciliationReadiness` não foi alterado;
- diferença de `productId` não executa relink automático;
- ausência ou valor inválido de `productId` não apaga vínculo canônico;
- nenhuma persistência adicional foi criada;
- nenhuma alteração Prisma ou migration foi realizada.

Validações realizadas:

- `git diff --check` — aprovado;
- build da API — aprovado;
- teste específico — 10/10 aprovado;
- suíte completa da API — 8 suítes e 17/17 testes aprovados.

Os testes atuais ainda não possuem asserção direta sobre `productIdComparisonState`, porque a estrutura continua interna e sem efeito operacional observável.

## 19. Próxima ação exata

O checkpoint documental que definiu `variationComparisonState` foi protegido no Git em:

`d6bbbb0` — `docs: define comparação estrutural de variation dos itens`

A implementação de `variationComparisonState` está concluída e validada localmente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Também foram adicionados testes focados em:

`apps/api/src/modules/orders/external-order-ingestion.service.spec.ts`

Foi adicionado o helper privado:

`areJsonValuesStructurallyEqual`

Objetivo do helper:

comparar valores JSON estruturalmente, sem depender da ordem textual das propriedades de objetos e sem mutar os valores comparados.

Regras implementadas:

- valores primitivos iguais pelo próprio valor retornam igualdade;
- `null` somente é igual a `null`;
- arrays:
  - precisam possuir o mesmo tamanho;
  - preservam relevância da ordem;
  - são comparados recursivamente posição por posição;
- objetos:
  - precisam possuir o mesmo conjunto de chaves;
  - ignoram a ordem original das propriedades;
  - são comparados recursivamente por chave;
  - chave ausente é diferente de chave presente com valor `null`;
- tipos estruturais incompatíveis resultam em diferença.

A implementação não:

- ordena ou reescreve os objetos;
- muta o valor recebido;
- muta o `variationSnapshot` canônico;
- converte ausência de propriedade em `null`.

Dentro de `incomingItemMatches` foi adicionada a estrutura:

`variationComparisonState`

Estados implementados:

- `not_comparable`
  - quando `canonicalOrderItem === null`;
  - possui precedência sobre os demais estados.

- `not_provided`
  - quando `item.variation === undefined`;
  - ausência não significa remoção de `variationSnapshot`.

- `matches`
  - quando `item.variation` foi fornecido;
  - existe item canônico correspondente;
  - a comparação estrutural retorna igualdade.

- `differs`
  - quando `item.variation` foi fornecido;
  - existe item canônico correspondente;
  - a comparação estrutural retorna diferença.

`variationComparisonState` foi incluído somente no objeto interno retornado por cada entrada de `incomingItemMatches`.

Neste micro-passo:

- nenhum `OrderItem` foi atualizado, criado ou removido;
- `OrderItem.variationSnapshot` não foi alterado;
- nenhuma `ExternalOrderItemReference` foi criada ou alterada;
- `productIdComparisonState` não foi alterado;
- `itemUpdateEligibility` não foi alterado;
- `scalarItemReconciliationReadiness` não foi alterado;
- `variationComparisonState` não autoriza escrita;
- diferença estrutural não executa atualização automática;
- ausência de `variation` não significa remoção;
- item desconhecido não é rejeitado automaticamente;
- nenhum backfill de item legado é executado;
- identidade não é inferida por SKU, título, posição, quantidade ou preço;
- ausência de item no payload continua sem significar remoção;
- nenhuma persistência adicional foi criada;
- nenhum endpoint foi adicionado;
- nenhum timestamp de lifecycle foi alterado;
- o serviço não foi registrado no `OrdersModule`;
- nenhum conector de marketplace foi criado;
- nenhuma alteração Prisma ou migration foi realizada.

Foram adicionados 10 testes focados para `areJsonValuesStructurallyEqual`.

Casos cobertos diretamente:

1. objetos com mesmas chaves e ordem diferente;
2. objetos com valores diferentes;
3. arrays iguais na mesma ordem;
4. arrays com os mesmos valores em ordem diferente;
5. objetos e arrays aninhados;
6. `null` comparado com `null`;
7. `null` comparado com valor não nulo;
8. chave ausente versus chave presente com `null`;
9. objetos com mesmas chaves e valores;
10. primitivas iguais e diferentes.

Validações executadas localmente:

- `git diff --check` no serviço
  - aprovado;

- `git diff --check` no arquivo de testes
  - aprovado;

- `pnpm --filter api build`
  - aprovado;

- `pnpm --filter api test -- external-order-ingestion.service.spec.ts`
  - 1 suíte aprovada;
  - 20 de 20 testes aprovados;
  - 10 testes anteriores preservados;
  - 10 testes estruturais novos aprovados;

- `pnpm --filter api test`
  - 8 de 8 suítes aprovadas;
  - 27 de 27 testes aprovados.

Com `variationComparisonState`, passam a estar cobertas para comparação as dimensões atualmente identificadas de item:

- título;
- SKU;
- quantidade;
- preço unitário;
- `productId`;
- `variationSnapshot`.

Isso ainda não significa reconciliação efetiva e não autoriza escrita automática.

O próximo passo autorizado é somente revisar e proteger este checkpoint no Git.

O commit deste checkpoint deverá conter apenas:

- implementação de `areJsonValuesStructurallyEqual`;
- implementação de `variationComparisonState`;
- testes focados da igualdade estrutural;
- documentação deste checkpoint.

Ainda não implementar:

- atualização efetiva de `OrderItem.variationSnapshot`;
- atualização efetiva de `OrderItem.productId`;
- atualização efetiva dos campos escalares de `OrderItem`;
- criação, remoção ou reconciliação efetiva de itens;
- uso de `variationComparisonState` para executar escrita;
- uso de `productIdComparisonState` para executar escrita;
- uso de `scalarItemReconciliationReadiness` para executar escrita;
- criação ou alteração de `ExternalOrderItemReference`;
- rejeição automática de item desconhecido;
- associação automática ou backfill de item legado;
- inferência de identidade por SKU, título, posição, quantidade ou preço;
- interpretação de ausência de item no payload como remoção;
- timestamps de lifecycle;
- endpoints;
- registro do serviço no `OrdersModule`;
- conectores de marketplace;
- alterações Prisma ou migrations.

O checkpoint acima foi protegido no Git em `aaf3040`. A partir dele, inicia-se abaixo a definição separada do plano consolidado de reconciliação dos itens.

### Plano consolidado de reconciliação dos itens — definição antes da implementação

Depois dos checkpoints já protegidos para:

- comparação dos campos escalares;
- `productIdComparisonState`;
- `variationComparisonState`;

o próximo passo deverá consolidar essas informações em uma decisão por item.

Essa nova estrutura continuará:

- somente em memória;
- somente analítica;
- sem atualizar `OrderItem`;
- sem alterar `ExternalOrderItemReference`;
- sem criar ou remover itens;
- sem executar relink de produto;
- sem interpretar ausência de item como remoção.

Nome conceitual proposto:

`itemReconciliationPlanState`

A estrutura deverá respeitar a identidade já resolvida por:

`externalItemId -> ExternalOrderItemReference -> orderItemId -> OrderItem`

Nenhuma identidade deverá ser inferida por:

- SKU;
- título;
- posição;
- quantidade;
- preço;
- `productId`;
- `variation`.

#### Precedência proposta

A classificação deverá usar a seguinte precedência conservadora.

##### 1. `blocked_not_comparable`

Aplicar quando não existe `canonicalOrderItem`.

Significado:

- não existe item canônico seguro para comparar;
- nenhuma atualização pode ser considerada segura;
- nenhuma tentativa de associação automática deverá ocorrer.

##### 2. `blocked_invalid_product_id`

Aplicar quando:

`productIdComparisonState === 'invalid'`

Significado:

- o campo foi fornecido;
- depois de normalização o valor é inválido;
- isso não autoriza remoção do vínculo existente;
- isso não autoriza relink;
- nenhuma atualização automática relacionada ao produto deverá ocorrer.

##### 3. `blocked_product_relink_required`

Aplicar quando:

`productIdComparisonState === 'differs'`

Significado:

- existe item canônico correspondente;
- existe `productId` externo válido;
- o `productId` recebido é diferente do vínculo canônico atual.

Essa situação não deverá ser tratada como atualização comum de snapshot.

Especialmente:

- diferença de `productId` não deverá ser misturada com diferença de título, SKU, quantidade, preço ou variação;
- nenhum relink automático deverá ocorrer;
- a divergência deverá permanecer bloqueada para uma política específica futura de vínculo entre `OrderItem` e `Product`.

Se houver simultaneamente:

- diferença escalar;
- diferença de `variation`;
- e diferença de `productId`;

a precedência deverá continuar sendo:

`blocked_product_relink_required`

Isso evita que uma possível troca de produto seja escondida dentro de uma atualização aparentemente comum de item.

##### 4. `snapshot_changes_detected`

Aplicar somente quando:

- existe `canonicalOrderItem`;
- `productIdComparisonState` é `matches` ou `not_provided`;
- e pelo menos uma das condições abaixo é verdadeira:
  - existe diferença nos campos escalares;
  - `variationComparisonState === 'differs'`.

Os campos de snapshot atualmente considerados são:

- `titleSnapshot`;
- `skuSnapshot`;
- `quantity`;
- `unitPrice`;
- `variationSnapshot`.

Esse estado significa somente:

há mudanças candidatas nos dados do item.

Ele ainda não autoriza escrita.

Não deverá:

- executar `update` em `OrderItem`;
- persistir `variationSnapshot`;
- alterar `productId`;
- atualizar referências externas;
- criar eventos;
- disparar automações.

##### 5. `no_changes`

Aplicar quando:

- existe `canonicalOrderItem`;
- todos os campos escalares comparáveis são iguais;
- `productIdComparisonState` é `matches` ou `not_provided`;
- `variationComparisonState` é `matches` ou `not_provided`.

Significado:

- nenhuma alteração candidata foi detectada para o item recebido;
- nenhuma escrita é necessária.

#### Campos opcionais e preservação

O contrato atual de `NormalizedExternalOrderItem` define:

- `productId?: string | null`;
- `sku?: string | null`;
- `variation?: Prisma.InputJsonValue`.

Portanto:

- ausência de `productId` não significa remover `OrderItem.productId`;
- `productId: null` também não significa remover o vínculo canônico;
- ausência de `variation` não significa remover `variationSnapshot`;
- ausência de item no payload não significa remover o `OrderItem` correspondente.

#### Conjunto parcial de itens

`incomingItemMatchState === 'matched_subset'` deverá continuar sendo permitido para análise dos itens efetivamente recebidos.

Os itens canônicos não presentes no payload deverão ser preservados.

Um payload parcial não deverá ser convertido automaticamente em:

- remoção de item;
- cancelamento de item;
- redução do conjunto canônico;
- desvinculação de referência externa.

#### Relação com estruturas existentes

`itemReconciliationPlanState` não deverá substituir:

- `itemIdentityState`;
- `incomingItemMatchState`;
- `itemUpdateEligibility`;
- `scalarItemReconciliationReadiness`;
- `productIdComparisonState`;
- `variationComparisonState`.

A nova camada deverá apenas consolidar as informações já produzidas por essas estruturas em uma intenção segura por item.

#### Etapa posterior

Depois da classificação individual estar definida e validada, poderá ser criada separadamente uma agregação do conjunto de itens para distinguir, por exemplo:

- conjunto sem mudanças;
- conjunto com mudanças candidatas de snapshot;
- conjunto contendo bloqueios;
- conjunto preservado por ausência ou falta de identidade segura.

Essa agregação também deverá ser inicialmente somente de leitura e em memória.

Ainda não implementar nesta etapa:

- atualização efetiva de snapshots;
- atualização ou troca de `productId`;
- criação de novos `OrderItem`;
- remoção de `OrderItem`;
- reconciliação automática de item desconhecido;
- backfill de referências;
- inferência de identidade;
- persistência de estados analíticos;
- endpoints;
- conectores;
- alterações Prisma;
- migrations.

### Implementação de `itemReconciliationPlanState`

A definição do plano consolidado de reconciliação dos itens foi protegida anteriormente no Git em:

`1283c5c` — `docs: define plano consolidado de reconciliacao dos itens`

A primeira implementação de `itemReconciliationPlanState` foi concluída localmente em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

Foi adicionado o helper privado:

`getItemReconciliationPlanState`

O helper recebe somente informações já calculadas em memória:

- existência ou não de `canonicalOrderItem`;
- `productIdComparisonState`;
- `variationComparisonState`;
- `scalarItemComparisonState`.

Ele não consulta o banco e não executa persistência.

A precedência implementada é:

1. `blocked_not_comparable`
   - quando não existe `canonicalOrderItem`.

2. `blocked_invalid_product_id`
   - quando `productIdComparisonState === 'invalid'`.

3. `blocked_product_relink_required`
   - quando `productIdComparisonState === 'differs'`.

4. `snapshot_changes_detected`
   - quando existe item canônico;
   - o `productId` não está bloqueado;
   - e existe diferença escalar ou diferença de `variation`.

5. `no_changes`
   - quando nenhuma das condições anteriores é atendida.

Essa precedência garante especialmente que:

- ausência de item canônico bloqueia a reconciliação;
- `productId` inválido vence sobre diferenças de snapshot;
- divergência de `productId` vence sobre diferenças escalares ou de `variation`;
- uma possível troca de produto não é escondida dentro de uma atualização comum de snapshot.

Dentro de `incomingItemMatches`, cada item recebido passa a carregar também:

`itemReconciliationPlanState`

Esse estado continua exclusivamente interno e analítico.

Neste checkpoint:

- nenhum `OrderItem` foi atualizado;
- nenhum `OrderItem` foi criado;
- nenhum `OrderItem` foi removido;
- nenhum `OrderItem.productId` foi alterado;
- nenhum `variationSnapshot` foi persistido;
- nenhuma diferença escalar foi persistida;
- nenhuma `ExternalOrderItemReference` foi criada ou alterada;
- nenhum relink automático de produto foi executado;
- nenhuma identidade foi inferida por SKU, título, posição, quantidade, preço, `productId` ou `variation`;
- ausência de item no payload continua sem significar remoção;
- `itemUpdateEligibility` não foi alterado;
- `scalarItemReconciliationReadiness` não foi alterado;
- nenhum endpoint foi criado;
- nenhum evento adicional foi criado;
- nenhum conector foi criado;
- nenhuma alteração Prisma ou migration foi realizada.

Foram adicionados 7 testes focados para `getItemReconciliationPlanState`.

Casos cobertos diretamente:

1. ausência de item canônico resulta em `blocked_not_comparable`;
2. `productId` inválido possui precedência sobre diferenças de snapshot;
3. divergência de `productId` possui precedência sobre diferenças de snapshot;
4. diferença escalar com identidade de produto segura resulta em `snapshot_changes_detected`;
5. diferença de `variation` com identidade de produto segura resulta em `snapshot_changes_detected`;
6. valores fornecidos e iguais resultam em `no_changes`;
7. ausência de `productId` e `variation`, sem diferença escalar, resulta em `no_changes`.

Validações executadas localmente:

- `git diff --check`
  - aprovado para o serviço e o arquivo de testes;

- `pnpm --filter api build`
  - aprovado;

- `pnpm --filter api test -- external-order-ingestion.service.spec.ts`
  - 1 suíte aprovada;
  - 27 de 27 testes aprovados;
  - 7 testes novos de `getItemReconciliationPlanState` aprovados;

- `pnpm --filter api test`
  - 8 de 8 suítes aprovadas;
  - 34 de 34 testes aprovados.

A implementação atual ainda não constitui reconciliação efetiva.

Ela apenas transforma as comparações já existentes em uma intenção segura por item.

A etapa seguinte prevista é avaliar uma agregação do conjunto de `itemReconciliationPlanState` para distinguir, ainda somente em memória:

- conjunto sem mudanças;
- conjunto com mudanças candidatas;
- conjunto contendo bloqueios;
- conjunto que deve ser preservado.

Ainda não implementar:

- escrita efetiva dos snapshots;
- atualização de `productId`;
- relink de produto;
- criação ou remoção de itens;
- reconciliação automática de item desconhecido;
- backfill;
- inferência de identidade;
- persistência dos estados analíticos;
- endpoints;
- conectores;
- alterações Prisma;
- migrations.

### Agregação do conjunto de reconciliação — definição antes da implementação

O checkpoint anterior implementou e validou:

`itemReconciliationPlanState`

Esse estado responde individualmente o que cada item recebido representa.

O próximo passo deverá agregar esses estados para produzir uma visão do conjunto recebido, ainda:

- somente em memória;
- somente analítica;
- sem atualizar `OrderItem`;
- sem criar ou remover itens;
- sem alterar `ExternalOrderItemReference`;
- sem executar relink de produto;
- sem interpretar ausência de item como remoção.

A agregação não deverá substituir:

- `itemIdentityState`;
- `incomingItemMatchState`;
- `itemUpdateEligibility`;
- `scalarItemReconciliationReadiness`;
- `itemReconciliationPlanState`.

Cada estrutura continuará respondendo uma pergunta diferente.

#### `itemReconciliationPlanSummary`

Deverá ser criado um resumo quantitativo dos estados individuais.

Estrutura conceitual proposta:

`itemReconciliationPlanSummary`

Campos:

- `totalItems`
  - quantidade total de itens recebidos e analisados.

- `noChanges`
  - quantidade de itens com `itemReconciliationPlanState === 'no_changes'`.

- `snapshotChangesDetected`
  - quantidade de itens com `itemReconciliationPlanState === 'snapshot_changes_detected'`.

- `blockedNotComparable`
  - quantidade de itens com `itemReconciliationPlanState === 'blocked_not_comparable'`.

- `blockedInvalidProductId`
  - quantidade de itens com `itemReconciliationPlanState === 'blocked_invalid_product_id'`.

- `blockedProductRelinkRequired`
  - quantidade de itens com `itemReconciliationPlanState === 'blocked_product_relink_required'`.

- `blockedItems`
  - soma de todos os estados individuais bloqueados.

`blockedItems` deverá ser derivado exclusivamente de:

- `blocked_not_comparable`;
- `blocked_invalid_product_id`;
- `blocked_product_relink_required`.

O resumo não deverá:

- alterar nenhum estado individual;
- decidir escrita;
- persistir dados;
- ocultar o motivo específico de um bloqueio.

#### `itemReconciliationSetState`

Além do resumo quantitativo, deverá existir uma classificação agregada do conjunto.

Nome conceitual proposto:

`itemReconciliationSetState`

A precedência deverá ser:

##### 1. `preserve_items`

Aplicar quando:

`itemUpdateEligibility === 'preserve_items'`

Significado:

- o conjunto recebido não deve entrar em reconciliação;
- os itens canônicos devem ser preservados;
- nenhuma ausência deve ser interpretada como remoção.

##### 2. `blocked_unmatched`

Aplicar quando:

`itemUpdateEligibility === 'blocked_unmatched'`

Significado:

- o payload contém pelo menos um item sem correspondência segura;
- nenhuma identidade deverá ser inferida;
- a reconciliação do conjunto permanece bloqueada.

Esse estado deverá ter precedência sobre qualquer mudança detectada nos itens que conseguiram ser identificados.

##### 3. `blocked_item_reconciliation`

Aplicar quando:

- `itemUpdateEligibility === 'matched_items_only'`;
- e `itemReconciliationPlanSummary.blockedItems > 0`.

Significado:

- os itens recebidos foram associados por identidade segura;
- porém pelo menos um item possui bloqueio individual de reconciliação.

Exemplos de causas:

- `productId` inválido;
- divergência de `productId` que exige política específica de relink.

`blocked_not_comparable` continua existindo no resumo individual como estado defensivo e diagnóstico.

Porém, no fluxo consistente atual, quando um item recebido não possui correspondência segura por `externalItemId`, ele produz `orderItemId === null` e o conjunto é classificado antes como:

`blocked_unmatched`

Por isso, `blocked_not_comparable` não deverá ser tratado como causa normal de `blocked_item_reconciliation` enquanto as invariantes atuais de identidade e unicidade forem preservadas.

Se houver simultaneamente:

- itens sem mudança;
- itens com mudanças candidatas de snapshot;
- e pelo menos um item bloqueado;

o estado do conjunto deverá continuar sendo:

`blocked_item_reconciliation`

Um bloqueio não deverá ser escondido por mudanças aparentemente seguras em outros itens.

##### 4. `snapshot_changes_detected`

Aplicar quando:

- `itemUpdateEligibility === 'matched_items_only'`;
- `itemReconciliationPlanSummary.blockedItems === 0`;
- e `itemReconciliationPlanSummary.snapshotChangesDetected > 0`.

Significado:

- não há bloqueio individual;
- existe pelo menos uma mudança candidata de snapshot entre os itens recebidos.

Esse estado ainda não autoriza escrita.

##### 5. `no_changes`

Aplicar quando:

- `itemUpdateEligibility === 'matched_items_only'`;
- não existe item bloqueado;
- não existe `snapshot_changes_detected`.

Significado:

- os itens recebidos e comparáveis não possuem mudanças candidatas;
- nenhuma escrita é necessária.

#### Relação com `matched_subset`

`incomingItemMatchState === 'matched_subset'` deverá continuar sendo semanticamente preservado.

Um conjunto parcial poderá resultar em:

- `no_changes`;
- `snapshot_changes_detected`;
- `blocked_item_reconciliation`;

desde que os itens efetivamente recebidos estejam associados por identidade segura.

Isso não deverá significar que o conjunto canônico inteiro foi recebido.

Itens canônicos ausentes do payload deverão continuar preservados.

Ausência no payload não deverá significar:

- remoção;
- cancelamento;
- redução de quantidade;
- desvinculação;
- criação de evento;
- necessidade automática de correção.

#### Relação com `scalarItemReconciliationReadiness`

`scalarItemReconciliationReadiness` deverá continuar existindo como leitura específica das diferenças escalares.

A nova agregação não deverá substituí-lo.

A diferença é:

- `scalarItemReconciliationReadiness`
  - observa somente o escopo escalar;

- `itemReconciliationSetState`
  - consolida a intenção geral do conjunto considerando:
    - correspondência dos itens;
    - bloqueios de `productId`;
    - diferenças de `variation`;
    - diferenças escalares.

#### Regras conservadoras

A agregação deverá ser determinística.

Ela não deverá:

- executar `update` em `OrderItem`;
- atualizar snapshots;
- alterar `productId`;
- executar relink;
- criar ou remover `OrderItem`;
- criar ou alterar `ExternalOrderItemReference`;
- inferir identidade;
- executar backfill;
- transformar ausência de item em remoção;
- persistir `itemReconciliationPlanSummary`;
- persistir `itemReconciliationSetState`;
- criar endpoint;
- criar evento;
- criar conector;
- alterar Prisma;
- criar migration.

#### Etapa posterior

Somente depois dessa agregação estar implementada, testada e protegida no Git deverá ser definida separadamente qualquer política de escrita efetiva.

A existência de:

`snapshot_changes_detected`

não deverá, por si só, autorizar atualização de `OrderItem`.

A política de escrita deverá ser um checkpoint posterior e explícito.

### Política de escrita efetiva de OrderItem — definição antes da implementação

Com a agregação de `itemReconciliationPlanState` já implementada e protegida, fica definida a política que deverá controlar uma futura escrita dos snapshots de `OrderItem`.

Este checkpoint continua apenas documental.

Nenhuma escrita de item será implementada nesta etapa.

#### Princípio geral

A sincronização externa somente poderá alterar um `OrderItem` já existente quando:

- a sincronização não estiver classificada como stale;
- o pedido possuir identidade externa de itens estruturalmente confiável;
- o item recebido estiver ligado ao item canônico exclusivamente por:

`externalItemId -> ExternalOrderItemReference -> orderItemId -> OrderItem`

- `itemUpdateEligibility === 'matched_items_only'`;
- `itemReconciliationSetState === 'snapshot_changes_detected'`;
- não existir qualquer bloqueio individual no conjunto recebido.

A existência isolada de uma diferença não autoriza escrita.

#### Estados do conjunto e efeito futuro

`preserve_items`

- não executar escrita de `OrderItem`;
- preservar integralmente os itens canônicos.

`blocked_unmatched`

- não executar escrita de nenhum item do conjunto recebido;
- não inferir identidade;
- não criar automaticamente novo `OrderItem`.

`blocked_item_reconciliation`

- não executar escrita de nenhum item do conjunto recebido;
- mesmo que outros itens possuam mudanças aparentemente seguras, a existência de pelo menos um bloqueio impede a reconciliação daquele conjunto.

`no_changes`

- não executar escrita de `OrderItem`.

`snapshot_changes_detected`

- representa o único estado agregado candidato a futura atualização de snapshots;
- ainda deverá respeitar as regras individuais de cada campo;
- somente os itens efetivamente recebidos e identificados poderão ser considerados.

#### Política por campo

##### `titleSnapshot`

`title` é obrigatório no contrato normalizado.

Quando o item estiver elegível e o valor recebido após `trim()` for diferente do snapshot atual:

- poderá atualizar `titleSnapshot`.

Valor igual:

- não deverá gerar escrita.

##### `quantity`

`quantity` é obrigatório e já passa pela validação estrutural comum.

Quando o item estiver elegível e a quantidade recebida for diferente da persistida:

- poderá atualizar `quantity`.

Valor igual:

- não deverá gerar escrita.

##### `unitPrice`

`unitPrice` é obrigatório e já passa pela validação estrutural comum.

A comparação deverá continuar utilizando `Prisma.Decimal`.

Quando o item estiver elegível e o valor recebido for diferente do persistido:

- poderá atualizar `unitPrice`.

Valor equivalente:

- não deverá gerar escrita.

##### `variationSnapshot`

`variation` permanece opcional.

Semântica:

- `variation === undefined` -> não informado nesta sincronização;
- preservar `variationSnapshot`;
- não considerar ausência como remoção.

Quando `variation` for fornecida:

- comparar estruturalmente utilizando a regra já implementada;
- valor estruturalmente igual -> nenhuma escrita;
- valor estruturalmente diferente -> poderá atualizar `variationSnapshot`, desde que todo o conjunto esteja elegível.

##### `skuSnapshot`

O contrato atual permite:

`sku?: string | null`

A futura atualização deverá adotar semântica conservadora:

- `sku === undefined` -> SKU não informado nesta sincronização -> preservar;
- `sku === null` -> SKU não informado nesta sincronização -> preservar;
- string vazia após `trim()` -> SKU não informado nesta sincronização -> preservar;
- somente string não vazia deverá participar da comparação de atualização.

Para uma string não vazia:

- valor igual ao `skuSnapshot` atual -> nenhuma escrita;
- valor diferente -> mudança candidata de snapshot.

Este contrato não possuirá, neste estágio, comando implícito para apagar um SKU existente.

Caso no futuro seja necessário permitir limpeza explícita de SKU, isso deverá possuir semântica própria e deliberada no contrato, sem reutilizar ausência, `null` ou string vazia como comando destrutivo.

#### Pré-condição técnica para SKU

A comparação atualmente existente normaliza:

`item.sku?.trim() || null`

Essa expressão torna indistinguíveis:

- `undefined`;
- `null`;
- string vazia;
- string contendo apenas espaços.

No fluxo de atualização, isso pode fazer a ausência de SKU parecer uma divergência em relação a um `skuSnapshot` já persistido.

Portanto, antes de habilitar qualquer escrita efetiva de `OrderItem`, a comparação de SKU deverá ser ajustada para preservar a distinção entre:

- SKU efetivamente fornecido;
- SKU não informado.

A política de escrita não deverá ser implementada enquanto essa pré-condição não estiver protegida por testes.

#### `productId`

`productId` não faz parte dos snapshots atualizáveis automaticamente.

Semântica já protegida:

- `undefined` -> preservar relação atual;
- `null` -> preservar relação atual;
- valor igual -> nenhuma alteração;
- valor inválido -> bloquear reconciliação;
- valor diferente -> bloquear reconciliação e exigir política específica de relink.

A sincronização normal nunca deverá executar automaticamente:

- troca de `OrderItem.productId`;
- relink para outro `Product`;
- desvinculação do produto atual.

#### Conjunto parcial

`matched_subset` continua permitido.

Quando somente parte dos itens canônicos estiver presente no payload:

- analisar somente os itens recebidos;
- atualizar futuramente somente os itens recebidos que estiverem elegíveis;
- preservar integralmente os itens canônicos ausentes.

Ausência de item no payload não significa:

- remoção;
- cancelamento;
- redução da quantidade daquele item;
- desvinculação;
- criação de evento;
- necessidade automática de correção.

#### Atomicidade do conjunto recebido

Se qualquer item recebido produzir bloqueio que resulte em:

`blocked_item_reconciliation`

nenhum `OrderItem` daquele conjunto recebido deverá ser atualizado.

Não deverá existir reconciliação parcial em que:

- um item bloqueado permaneça intacto;
- enquanto outro item do mesmo payload seja atualizado.

O bloqueio do conjunto deverá vencer sobre mudanças candidatas de snapshot.

Essa regra reduz o risco de persistir um estado parcialmente reconciliado quando o mesmo payload contém uma divergência de identidade ou de produto ainda não resolvida.

#### Idempotência

A futura implementação deverá construir atualização somente para campos realmente diferentes e autorizados.

Uma nova sincronização com os mesmos valores já persistidos deverá:

- não executar atualização desnecessária de `OrderItem`;
- não criar `OrderItem`;
- não remover `OrderItem`;
- não alterar `ExternalOrderItemReference`;
- não gerar evento adicional.

#### Eventos e lifecycle

Mudanças de snapshot de item, por si só, não deverão neste estágio:

- criar `OrderEvent`;
- alterar timestamps de lifecycle;
- alterar `Order.status`;
- disparar automações operacionais.

Qualquer uma dessas consequências deverá possuir regra própria e explícita em checkpoint posterior.

#### Fora do escopo

Esta política não autoriza ainda:

- execução de `tx.orderItem.update`;
- criação de novo `OrderItem` durante atualização;
- remoção de `OrderItem`;
- cancelamento de item;
- alteração de `productId`;
- relink de produto;
- criação ou alteração de `ExternalOrderItemReference`;
- bootstrap/backfill de pedidos legados;
- associação por SKU, título, posição, quantidade, preço, `productId` ou `variation`;
- persistência dos estados analíticos de reconciliação;
- endpoints;
- conectores;
- alterações Prisma;
- migrations.

O próximo passo técnico, antes de qualquer escrita de `OrderItem`, deverá ser corrigir e testar a semântica de comparação de `sku` no fluxo de atualização.

## 20. NÃO FAZER AINDA

- não conectar ainda a API real do Mercado Livre nem criar endpoint, webhook ou polling;
- não integrar Shopee;
- não criar telas de Operação;
- não migrar Cotações;
- não mexer em Pós-venda;
- não alterar a `main`;
- não desativar o HTML;
- não criar segundo `Order` para o Ops;
- não absorver automaticamente novas versões do HTML sem análise do delta.

## Regra de retomada

Ao retomar este trabalho:

1. abrir este arquivo;
2. conferir `Último ponto confirmado`;
3. conferir `Próxima ação exata`;
4. conferir o último commit da branch;
5. continuar somente daí.

### Micro-checkpoint — escrita efetiva segura de snapshots de OrderItem

A pré-condição técnica da política de escrita referente ao SKU foi concluída e protegida no Git em:

`06df6b1` — `fix(orders): preserva sku ausente na reconciliacao`

A partir desse checkpoint:

- `sku === undefined` preserva o snapshot existente;
- `sku === null` preserva o snapshot existente;
- string vazia preserva o snapshot existente;
- string contendo apenas espaços preserva o snapshot existente;
- somente SKU não vazio efetivamente fornecido participa da comparação e de eventual atualização.

Com essa pré-condição protegida, foi implementada localmente a primeira escrita efetiva e conservadora de snapshots de `OrderItem` em:

`apps/api/src/modules/orders/external-order-ingestion.service.ts`

A escrita somente ocorre quando:

- a atualização não foi descartada como stale;
- o pedido possui identidade externa completa e confiável dos itens;
- o item recebido foi identificado exclusivamente pelo caminho:
  `externalItemId -> ExternalOrderItemReference -> orderItemId -> OrderItem`;
- `itemUpdateEligibility === 'matched_items_only'`;
- `itemReconciliationSetState === 'snapshot_changes_detected'`;
- não existe bloqueio individual de reconciliação no conjunto recebido.

Campos autorizados nesta primeira escrita:

- `titleSnapshot`;
- `skuSnapshot`;
- `variationSnapshot`;
- `quantity`;
- `unitPrice`.

Regras preservadas por campo:

- `titleSnapshot`
  - atualiza somente quando o título normalizado é diferente;

- `skuSnapshot`
  - somente SKU não vazio fornecido pode atualizar;
  - ausência, `null`, vazio ou whitespace preservam o valor atual;

- `variationSnapshot`
  - `variation === undefined` preserva o snapshot;
  - valor fornecido somente atualiza quando estruturalmente diferente;

- `quantity`
  - atualiza somente quando diferente;

- `unitPrice`
  - continua sendo comparado por `Prisma.Decimal`;
  - atualiza somente quando diferente.

`productId` continua explicitamente fora da escrita automática.

A sincronização normal continua sem executar:

- alteração de `OrderItem.productId`;
- relink para outro `Product`;
- desvinculação de produto;
- criação de novo `OrderItem` durante update;
- remoção de `OrderItem`;
- cancelamento de item;
- criação ou alteração de `ExternalOrderItemReference`;
- inferência de identidade por SKU, título, posição, quantidade, preço, `productId` ou `variation`;
- bootstrap ou backfill de pedidos legados;
- interpretação de ausência de item no payload como remoção.

A atomicidade do conjunto recebido foi preservada:

- se qualquer item recebido exigir `productId` diferente ou produzir outro bloqueio de reconciliação, nenhum item daquele conjunto é atualizado;
- payload contendo item sem correspondência segura continua bloqueado;
- não existe atualização parcial de um item seguro enquanto outro item do mesmo payload permanece bloqueado.

`matched_subset` continua permitido:

- somente os itens efetivamente recebidos e identificados podem ser atualizados;
- itens canônicos ausentes do payload são preservados integralmente.

A implementação também preserva idempotência:

- somente campos realmente diferentes são adicionados ao `OrderItemUpdateInput`;
- se nenhum campo autorizado estiver diferente, `tx.orderItem.update()` não é executado.

Mudanças de snapshot continuam sem:

- criar `OrderEvent`;
- alterar `Order.status`;
- alterar timestamps de lifecycle;
- disparar automações operacionais.

Foram adicionados 6 testes focados para a escrita de snapshots.

Casos cobertos:

1. atualizar somente snapshots realmente alterados em item identificado;
2. preservar SKU e variation omitidos enquanto outro snapshot é atualizado;
3. bloquear todo o conjunto quando um item exige relink de `productId`;
4. não atualizar itens quando o payload contém item sem correspondência;
5. em `matched_subset`, atualizar somente o item recebido;
6. não executar update quando todos os valores recebidos são equivalentes aos persistidos.

Resultado inicial antes da implementação:

- 46 testes focados executados;
- 43 aprovados;
- 3 falharam exatamente por ausência de `tx.orderItem.update()`.

Resultado após a implementação:

- teste focado:
  - 1 suíte aprovada;
  - 46 de 46 testes aprovados;

- `git diff --check`:
  - aprovado;

- `pnpm --filter api build`:
  - aprovado;

- suíte completa da API:
  - 8 de 8 suítes aprovadas;
  - 53 de 53 testes aprovados.

Estado local validado antes deste registro:

- branch: `feat/marto-ops-integration`;
- HEAD protegido anterior: `06df6b1`;
- arquivos de código alterados:
  - `apps/api/src/modules/orders/external-order-ingestion.service.ts`;
  - `apps/api/src/modules/orders/external-order-ingestion.service.spec.ts`;
- `docs/marto-ia/` permanece untracked e não foi alterado;
- nenhum commit ou push desta implementação havia sido realizado.

Este checkpoint não autoriza ainda novas etapas de integração.

Próxima ação exata:

1. revisar o diff final de serviço, testes e deste MASTER;
2. confirmar que nenhuma alteração fora do escopo foi incluída;
3. proteger esta microetapa em um commit próprio na branch `feat/marto-ops-integration`;
4. executar push da mesma branch somente após a revisão;
5. somente depois definir separadamente o próximo checkpoint técnico.

Ainda não fazer:

- integração Mercado Livre;
- integração Shopee;
- registro de conectores reais;
- telas operacionais;
- migração de Cotações;
- migração de Pós-venda;
- alteração da `main`;
- remoção ou substituição do HTML;
- criação automática de novos itens em update;
- remoção automática de itens;
- relink automático de `productId`;
- bootstrap/backfill automático de itens legados.

### Micro-checkpoint — definição da criação segura de item externo novo em pedido existente

O checkpoint anterior foi implementado, validado e protegido no Git em:

`a77cd68` — `feat(orders): aplica escrita segura de snapshots de itens`

Nesse estado:

- `externalItemId` já conhecido pode localizar e atualizar com segurança o mesmo `OrderItem`;
- snapshots autorizados podem ser atualizados de forma conservadora;
- `productId` não sofre relink automático;
- itens desconhecidos continuam classificados como conjunto bloqueado;
- nenhum novo `OrderItem` é criado durante update.

O próximo comportamento a ser preparado é a criação segura de um item externo realmente novo em um pedido já existente.

Este checkpoint é somente de definição.

Nenhuma criação de item será implementada ainda.

#### Pré-condição estrutural

Um `externalItemId` desconhecido somente poderá futuramente ser considerado candidato a item novo quando o estado do pedido existente, antes de aplicar o payload, for:

`itemIdentityState === 'identified_complete'`

Isso significa que:

- o pedido já possui `OrderItem` canônicos;
- todos os itens canônicos existentes possuem identidade externa vinculada;
- todas as `ExternalOrderItemReference` existentes apontam para itens daquele mesmo pedido;
- não existe lacuna de identidade anterior a ser inferida.

Os seguintes estados não poderão criar automaticamente um novo item:

- `legacy_unlinked`;
- `inconsistent`;
- `empty_unidentified`;
- qualquer estado em que a identidade anterior dos itens não seja confiável.

Em pedido legado sem referências de item, um `externalItemId` desconhecido não poderá ser interpretado como item novo.

#### Identidade

A única identidade permitida continuará sendo:

`externalItemId -> ExternalOrderItemReference -> OrderItem`

Não será permitido inferir que um item recebido é novo ou corresponde a item existente utilizando:

- título;
- SKU;
- posição no array;
- quantidade;
- preço;
- `productId`;
- `variation`;
- combinação desses campos.

#### Validação do item candidato

O item candidato continuará passando pelas validações estruturais comuns:

- `externalItemId` obrigatório e não vazio;
- `externalItemId` único dentro do payload;
- título obrigatório após normalização;
- `quantity` inteira e maior que zero;
- `unitPrice` válido, finito e não negativo.

#### productId do item novo

Para item externo novo:

- `productId === undefined` -> criar futuramente com `productId = null`;
- `productId === null` -> criar futuramente com `productId = null`;
- string vazia após `trim()` -> item não elegível para criação;
- valor informado -> deverá existir e pertencer ao mesmo `Merchant` do `SalesChannel`;
- produto inexistente ou de outro Merchant -> bloquear as escritas de item daquele conjunto;
- nunca criar `Product` fictício;
- nunca executar relink automático.

#### Snapshots iniciais

Quando a criação for futuramente autorizada, o novo `OrderItem` deverá nascer com:

- `titleSnapshot` normalizado;
- `skuSnapshot` normalizado ou `null` quando não informado;
- `variationSnapshot` conforme valor recebido, quando fornecido;
- `quantity`;
- `unitPrice`;
- `productId` validado ou `null`.

#### Criação atômica da identidade

Um novo item externo nunca poderá ser persistido apenas como `OrderItem`.

A futura escrita deverá criar, dentro da mesma transação:

`OrderItem + ExternalOrderItemReference`

A referência deverá utilizar:

- o `OrderItem.id` recém-criado;
- a `ExternalOrderReference.id` do pedido já existente;
- o `externalItemId` recebido.

Se a criação da referência falhar, a criação do `OrderItem` também deverá sofrer rollback.

Não poderá existir `OrderItem` externo novo sem identidade de linha associada.

#### Payload parcial

A existência de item novo em um payload não transforma o payload em snapshot completo do pedido.

Itens canônicos existentes omitidos continuam preservados.

Ausência continua sem significar:

- remoção;
- cancelamento;
- redução de conjunto;
- desvinculação;
- correção automática.

#### Conjunto misto

Um mesmo payload poderá futuramente conter:

- itens externos já conhecidos sem mudanças;
- itens conhecidos com mudanças autorizadas de snapshot;
- itens externos novos candidatos à criação.

As escritas de item daquele payload deverão ser tratadas como um único conjunto atômico.

Antes de executar qualquer escrita de item:

- todos os itens recebidos deverão ser classificados;
- todos os candidatos novos deverão ser validados;
- todos os bloqueios deverão ser conhecidos.

Se existir bloqueio de reconciliação no conjunto:

- não atualizar snapshots de itens conhecidos daquele payload;
- não criar novos `OrderItem`;
- não criar novas `ExternalOrderItemReference`.

Campos independentes do pedido e da referência externa continuarão seguindo suas regras próprias já definidas.

#### Idempotência

Depois que um item externo novo for criado e sua `ExternalOrderItemReference` persistida:

- uma nova sincronização com o mesmo `externalItemId` deverá localizá-lo como item conhecido;
- não deverá criar outro `OrderItem`;
- não deverá criar outra referência;
- valores iguais não deverão gerar update desnecessário.

As constraints existentes continuam sendo proteção adicional:

- `(externalOrderReferenceId, externalItemId)` único;
- `(externalOrderReferenceId, orderItemId)` único.

#### Concorrência

A futura criação de item durante update introduzirá risco de duas sincronizações concorrentes tentarem criar a mesma referência externa.

O update atualmente trata retry transacional para:

`P2034`

Antes de habilitar criação de `ExternalOrderItemReference` nesse fluxo, deverá ser avaliada e protegida também a colisão de unicidade:

`P2002`

A política deverá preservar:

- nenhuma duplicação de `OrderItem`;
- nenhuma duplicação de `ExternalOrderItemReference`;
- nenhuma escrita parcial;
- revalidação transacional após retry.

#### Remoção continua fora do escopo

A criação de item novo não autorizará:

- remover item ausente;
- cancelar item ausente;
- reduzir automaticamente o conjunto canônico;
- apagar `ExternalOrderItemReference`;
- relink de `productId`;
- bootstrap/backfill de pedido legado.

Remoção ou cancelamento somente poderá existir futuramente mediante sinal explícito, inequívoco e confiável da origem.

#### Próxima ação exata

Depois desta definição estar revisada e protegida no Git, a próxima microetapa deverá ser somente a criação de testes focados para esse comportamento.

Os primeiros testes deverão proteger, no mínimo:

1. item desconhecido em pedido `identified_complete` como candidato seguro a novo item;
2. criação futura de `OrderItem + ExternalOrderItemReference` em conjunto;
3. `productId` ausente resultando em `productId = null`;
4. `productId` válido pertencente ao mesmo Merchant;
5. `productId` inválido ou de outro Merchant bloqueando as escritas de item;
6. pedido legado sem identidade completa não criando item desconhecido;
7. payload parcial preservando itens existentes omitidos;
8. conjunto misto com item conhecido e item novo mantendo atomicidade;
9. repetição do mesmo `externalItemId` sem duplicação;
10. proteção de concorrência envolvendo `P2002/P2034`.

Ainda não implementar nesta etapa:

- `tx.orderItem.create()` no fluxo de update;
- `tx.externalOrderItemReference.create()` no fluxo de update;
- mudança da classificação `blocked_unmatched`;
- remoção ou cancelamento de item;
- relink de `productId`;
- bootstrap/backfill;
- endpoints;
- conectores Mercado Livre ou Shopee;
- alteração da `main`.

### Micro-checkpoint — criação segura de item externo novo em pedido existente

A política desta etapa foi definida e protegida anteriormente no Git em:

`5f82482` — `docs(orders): define criacao segura de item externo novo`

A partir dessa definição, foi implementado localmente o comportamento de criação segura de item externo novo em pedido já existente.

Arquivos envolvidos:

- `apps/api/src/modules/orders/external-order-ingestion.service.ts`;
- `apps/api/src/modules/orders/external-order-ingestion.service.spec.ts`.

Nenhum schema Prisma, migration, endpoint ou conector foi alterado.

#### Pré-condição estrutural preservada

A criação automática de novo item continua restrita ao fluxo em que o pedido existente possui identidade externa de itens confiável.

Pedido legado sem cobertura de `ExternalOrderItemReference` continua sem interpretar `externalItemId` desconhecido como item novo.

Assim:

- pedido com identidade completa pode classificar `externalItemId` desconhecido como candidato novo;
- pedido legado sem identidade de item continua preservado;
- nenhuma associação é inferida por SKU, título, posição, preço, quantidade, `productId` ou `variation`.

#### Separação entre itens conhecidos e candidatos novos

O fluxo passou a separar explicitamente:

- itens recebidos já associados a `OrderItem` canônico;
- candidatos novos sem `ExternalOrderItemReference` existente.

Itens conhecidos continuam seguindo a política já protegida de atualização conservadora dos snapshots.

Candidatos novos somente entram no fluxo de criação quando não existe bloqueio no conjunto recebido.

#### productId de item novo

Para candidato novo:

- `productId` ausente ou `null` resulta em novo `OrderItem` com `productId = null`;
- string vazia após normalização é considerada inválida;
- valor informado é validado contra `Product` pertencente ao mesmo `Merchant` do `SalesChannel`;
- produto inexistente ou pertencente a outro Merchant bloqueia todas as escritas de item daquele payload;
- nenhum `Product` fictício é criado;
- nenhum `productId` de item existente sofre relink automático.

A validação dos produtos candidatos ocorre antes de qualquer update ou create de item do conjunto.

#### Criação atômica

Novo item externo é criado como par dentro da mesma transação:

`OrderItem + ExternalOrderItemReference`

O `OrderItem` recebe:

- `orderId` do pedido existente;
- `productId` validado ou `null`;
- `titleSnapshot` normalizado;
- `skuSnapshot` normalizado ou `null`;
- `variationSnapshot` quando fornecido;
- `quantity`;
- `unitPrice`.

Depois da criação do `OrderItem`, é criada a referência com:

- `orderItemId` recém-criado;
- `externalOrderReferenceId` do pedido existente;
- `externalItemId` recebido.

Se qualquer escrita da transação falhar, o par não deverá permanecer parcialmente persistido.

#### Conjunto misto

Payload pode conter simultaneamente:

- item conhecido sem mudanças;
- item conhecido com mudança autorizada de snapshot;
- item externo novo.

Quando o conjunto é válido:

- snapshots autorizados dos itens conhecidos podem ser atualizados;
- novos itens podem ser criados;
- novas `ExternalOrderItemReference` podem ser criadas.

Quando existe bloqueio:

- nenhum snapshot conhecido daquele conjunto é atualizado;
- nenhum `OrderItem` novo é criado;
- nenhuma nova `ExternalOrderItemReference` é criada.

#### Payload parcial

A inclusão de um item novo não transforma a resposta externa em snapshot completo do pedido.

Itens canônicos omitidos continuam preservados.

Ausência continua sem significar:

- remoção;
- cancelamento;
- redução de conjunto;
- desvinculação.

#### Idempotência

`externalItemId` já conhecido continua localizando o mesmo item.

Nesse caso:

- não é criado outro `OrderItem`;
- não é criada outra `ExternalOrderItemReference`;
- snapshots somente são atualizados quando realmente diferentes.

Depois que um item novo for persistido com sua identidade externa, nova sincronização com o mesmo `externalItemId` deverá entrar nesse fluxo de item conhecido.

#### Concorrência

O retry transacional do update foi ampliado para tratar:

- `P2034`;
- `P2002`.

`P2034` já era protegido anteriormente.

`P2002` foi acrescentado porque a criação de nova `ExternalOrderItemReference` durante update introduz possibilidade de colisão de unicidade entre sincronizações concorrentes.

Após retry, toda a transação reexecuta a leitura do estado atual antes das escritas.

#### Testes adicionados

Foram adicionados 12 testes novos nesta microetapa.

Nove testes de comportamento de item novo:

1. criar item para `externalItemId` desconhecido quando a identidade existente é completa;
2. criar `OrderItem + ExternalOrderItemReference` como par;
3. criar com `productId = null` quando `productId` é omitido;
4. aceitar `productId` somente quando pertence ao mesmo Merchant;
5. bloquear todas as escritas de item quando o `productId` novo é inválido;
6. não criar item desconhecido para pedido legado sem identidade de item;
7. preservar itens existentes omitidos em payload parcial;
8. atualizar item conhecido e criar item novo juntos quando não existem bloqueios;
9. não duplicar item quando o `externalItemId` já é conhecido.

Três testes de concorrência:

10. preservar retry do update após `P2034`;
11. executar retry do update após `P2002`;
12. após colisão `P2002`, repetir a transação, reler a identidade externa criada concorrentemente e não tentar criar um segundo `OrderItem`.

#### Ciclo RED

Primeiro conjunto de testes de item novo, antes da implementação:

- 55 testes focados;
- 48 aprovados;
- 7 falharam;
- as 7 falhas corresponderam exatamente aos comportamentos de criação ainda ausentes.

Depois da inclusão dos testes de concorrência:

- 57 testes focados;
- 49 aprovados;
- 8 falharam.

Nesse segundo RED:

- o teste de `P2034` passou;
- o teste de `P2002` falhou;
- a falha de `P2002` ocorreu porque o update ainda rejeitava a exceção em vez de repetir a transação.

Nenhuma regressão inesperada foi observada nos testes já existentes.

#### Resultado GREEN

Depois da implementação:

- teste focado de `ExternalOrderIngestionService`:
  - 1 suíte aprovada;
  - 57 de 57 testes aprovados.

#### Proteção adicional de concorrência após o GREEN inicial

Depois do primeiro GREEN de 57 de 57 testes focados, foi adicionada uma proteção adicional específica para concorrência real de identidade externa.

O novo teste simula:

1. primeira tentativa classificando `externalItemId` como novo;
2. criação local de `OrderItem`;
3. colisão `P2002` ao criar `ExternalOrderItemReference`;
4. rollback da primeira tentativa pela transação;
5. retry do update;
6. nova leitura transacional encontrando o item e a referência criados concorrentemente;
7. reconhecimento do `externalItemId` como item já conhecido;
8. nenhuma segunda tentativa de criação de `OrderItem`.

Resultado após essa proteção adicional:

- teste focado de `ExternalOrderIngestionService`:
  - 1 suíte aprovada;
  - 58 de 58 testes aprovados.

Isso protege explicitamente a regra de que retry por `P2002` deve revalidar o estado atual antes de qualquer nova escrita e não pode duplicar item externo.

#### Validação ampla

Após o GREEN focado:

- `git diff --check`:
  - aprovado;

- `pnpm --filter api build`:
  - aprovado;

- suíte completa da API:
  - 8 de 8 suítes aprovadas;
  - 65 de 65 testes aprovados;
  - 0 snapshots.

Estado local validado:

- branch: `feat/marto-ops-integration`;
- HEAD base protegido: `5f82482`;
- arquivos de código alterados:
  - `apps/api/src/modules/orders/external-order-ingestion.service.ts`;
  - `apps/api/src/modules/orders/external-order-ingestion.service.spec.ts`;
- `docs/marto-ia/` permanece untracked e fora do escopo;
- nenhum commit ou push desta implementação foi realizado.

#### Limites preservados

Esta etapa não autoriza:

- remoção automática de `OrderItem`;
- cancelamento automático de item;
- remoção de `ExternalOrderItemReference`;
- alteração automática de `OrderItem.productId`;
- relink de produto;
- bootstrap/backfill de pedido legado;
- heurística de identidade;
- criação de `Product`;
- endpoints;
- conectores Mercado Livre;
- conectores Shopee;
- telas operacionais;
- alteração da `main`;
- substituição ou remoção do HTML.

#### Próxima ação exata

1. revisar o diff final de:
   - service;
   - spec;
   - este MASTER;
2. confirmar novamente que a implementação respeita os bloqueios e não introduziu escrita fora do escopo;
3. proteger esta microetapa em commit próprio na branch `feat/marto-ops-integration`;
4. executar push somente após revisão;
5. somente então definir o próximo checkpoint técnico.

### Micro-checkpoint — contrato observável do resultado da ingestão externa

A criação segura de item externo novo em pedido existente foi implementada, validada e protegida no Git em:

`3490f68` — `feat(orders): cria itens externos novos com seguranca`

Nesse estado:

- snapshots de itens conhecidos podem ser atualizados com segurança;
- itens externos realmente novos podem ser criados;
- `OrderItem + ExternalOrderItemReference` são persistidos atomicamente;
- `productId` novo é validado pelo Merchant;
- pedido legado sem identidade confiável permanece protegido;
- payload parcial não remove itens omitidos;
- `P2034` e `P2002` possuem retry;
- retry após `P2002` relê a identidade atual e evita duplicação.

O próximo problema arquitetural é a observabilidade do resultado da ingestão.

Hoje o fluxo pode preservar ou bloquear a reconciliação dos itens e, ainda assim, o retorno externo do serviço continuar contendo apenas uma ação ampla como:

`action: 'update'`

Isso não é suficiente para um futuro adapter de canal distinguir:

- pedido totalmente reconciliado;
- pedido atualizado somente em campos independentes;
- itens preservados;
- itens não avaliados;
- reconciliação de itens bloqueada;
- snapshots realmente atualizados;
- novos itens realmente criados.

Antes de registrar `ExternalOrderIngestionService` no `OrdersModule` ou conectá-lo a Mercado Livre, Shopee ou outro canal, o resultado do caso de uso deverá tornar essas decisões observáveis.

Este checkpoint é somente de definição.

Nenhum código será alterado ainda.

#### Contrato conceitual mínimo

Para remover ambiguidade antes da implementação, o resultado de itens deverá possuir conceitualmente uma estrutura equivalente a:

`itemReconciliation`

com os campos:

- `mode`;
- `reason`;
- `itemIdentityState`;
- `decisionState`;
- `receivedItems`;
- `matchedExistingItems`;
- `newItemCandidates`;
- `updatedExistingItems`;
- `createdNewItems`;
- `blockedItems`.

A nomenclatura TypeScript definitiva poderá ser ajustada durante a implementação somente se preservar exatamente esta semântica.

##### `mode`

Estados:

- `initial_creation`
  - utilizado quando `action === 'create'`;
  - representa a criação inicial dos itens junto com o novo pedido;
  - não deve fingir que houve comparação com itens canônicos anteriores.

- `update_reconciliation`
  - utilizado quando um pedido existente teve seus itens efetivamente analisados pela lógica de reconciliação.

- `not_evaluated`
  - utilizado quando a reconciliação de itens deliberadamente não foi executada.

##### `reason`

Quando `mode !== 'not_evaluated'`:

`reason = null`

Quando `mode === 'not_evaluated'`, o motivo deverá ser explícito.

Motivos mínimos inicialmente definidos:

- `stale_update`;
- `items_omitted`;
- `unsafe_item_identity`.

Não utilizar string genérica como:

`unknown`

para esconder um caso já conhecido pelo fluxo.

##### `itemIdentityState`

Quando o pedido existente passou pela classificação de identidade, reutilizar o estado já produzido:

- `items_omitted`;
- `legacy_unlinked`;
- `identified_complete`;
- `empty_unidentified`;
- `inconsistent`.

Para criação inicial, onde não existe conjunto canônico anterior para reconciliar:

`itemIdentityState = null`

##### `decisionState`

Representa a decisão de reconciliação antes de considerar os contadores de efeito.

Quando `mode === 'update_reconciliation'`, reutilizar a decisão já calculada pelo fluxo.

Estados atualmente relevantes:

- `preserve_items`;
- `blocked_item_reconciliation`;
- `no_changes`;
- `snapshot_changes_detected`;
- `new_items_detected`.

Quando não houve reconciliação:

`decisionState = null`

Quando `mode === 'initial_creation'`:

`decisionState = null`

A criação inicial não deverá inventar um estado de update apenas para preencher o retorno.

##### Contadores de efeito

Os contadores deverão representar somente o resultado final da tentativa transacional que concluiu com sucesso.

`receivedItems`

- quantidade de itens presentes no payload;
- para `items` omitido, zero;
- atualização stale poderá informar a quantidade recebida, mas isso não significa que os itens foram avaliados.

`matchedExistingItems`

- itens recebidos ligados com segurança a `OrderItem` já existente.

`newItemCandidates`

- itens externos desconhecidos classificados como candidatos seguros a criação durante update.

`updatedExistingItems`

- quantidade de `OrderItem` existentes que efetivamente receberam `tx.orderItem.update()` na transação concluída.

`createdNewItems`

- quantidade de `OrderItem` efetivamente criados pela ingestão concluída;
- em `initial_creation`, corresponde aos itens criados junto com o novo pedido;
- em update, corresponde apenas aos novos itens externos realmente criados.

`blockedItems`

- quantidade de itens bloqueados segundo a análise efetivamente executada.

Uma escrita executada em tentativa posteriormente revertida por `P2002` ou `P2034` não poderá aparecer nesses contadores finais.

#### Exemplos semânticos obrigatórios

Pedido novo com três itens:

- `action = create`;
- `mode = initial_creation`;
- `reason = null`;
- `decisionState = null`;
- `receivedItems = 3`;
- `createdNewItems = 3`;
- `updatedExistingItems = 0`.

Update stale contendo dois itens:

- `action = ignored_stale`;
- `mode = not_evaluated`;
- `reason = stale_update`;
- `receivedItems = 2`;
- `updatedExistingItems = 0`;
- `createdNewItems = 0`.

Update sem campo `items`:

- `action = update`;
- `mode = not_evaluated`;
- `reason = items_omitted`;
- `receivedItems = 0`;
- `updatedExistingItems = 0`;
- `createdNewItems = 0`.

Pedido legado recebendo itens:

- `action = update`;
- `mode = not_evaluated`;
- `reason = unsafe_item_identity`;
- `itemIdentityState = legacy_unlinked`;
- nenhuma criação automática;
- nenhum update de item.

Item conhecido sem alteração:

- `mode = update_reconciliation`;
- `decisionState = no_changes`;
- `matchedExistingItems = 1`;
- `updatedExistingItems = 0`;
- `createdNewItems = 0`.

Conjunto misto válido contendo um item conhecido alterado e um item externo novo:

- `mode = update_reconciliation`;
- `matchedExistingItems = 1`;
- `newItemCandidates = 1`;
- `updatedExistingItems = 1`;
- `createdNewItems = 1`.

Conjunto bloqueado:

- `mode = update_reconciliation`;
- `decisionState = blocked_item_reconciliation`;
- `blockedItems > 0`;
- `updatedExistingItems = 0`;
- `createdNewItems = 0`.

#### Princípio

O resultado da ingestão deverá continuar possuindo a ação principal:

- `create`;
- `update`;
- `ignored_stale`.

Além dela, deverá existir futuramente um resultado estruturado específico para os itens.

Nome conceitual:

`itemReconciliation`

Esse resultado será informação do caso de uso.

Ele não deverá representar uma nova entidade persistida.

#### Separação entre decisão e efeito

O resultado deverá distinguir:

1. o que foi analisado;
2. qual decisão de reconciliação foi tomada;
3. quais escritas efetivamente ocorreram.

Isso evita tratar:

`mudança detectada`

como sinônimo de:

`mudança persistida`.

Também evita tratar:

`action: update`

como sinônimo de:

`todos os itens foram reconciliados`.

#### Estado de identidade

Quando aplicável, o resultado deverá preservar a classificação já existente:

`itemIdentityState`

Estados já conhecidos:

- `items_omitted`;
- `legacy_unlinked`;
- `identified_complete`;
- `empty_unidentified`;
- `inconsistent`.

Essa informação permitirá saber por que os itens puderam ou não entrar em reconciliação.

#### Estado agregado da reconciliação

Quando os itens forem efetivamente avaliados, o resultado deverá expor a decisão agregada derivada das regras já existentes.

Estados relevantes atualmente:

- `preserve_items`;
- `blocked_item_reconciliation`;
- `no_changes`;
- `snapshot_changes_detected`;
- `new_items_detected`.

Não deverá ser criada uma segunda regra de negócio paralela apenas para construir o retorno.

O resultado deverá reutilizar as decisões já tomadas pelo próprio fluxo.

#### Casos não avaliados

Existem situações em que a reconciliação de itens não deve ser executada.

O resultado deverá representar isso explicitamente.

Exemplos:

- atualização stale;
- `items` omitido;
- identidade anterior não confiável;
- pedido legado sem identidade externa completa.

O caller não deverá precisar inferir esse estado pela ausência de writes no banco.

#### Contadores mínimos

Quando aplicáveis, deverão ser disponibilizados contadores derivados do processamento.

Conjunto mínimo proposto:

- `receivedItems`
  - quantidade de itens presentes no payload recebido;

- `matchedExistingItems`
  - quantidade de itens recebidos identificados como `OrderItem` já existente;

- `newItemCandidates`
  - quantidade de `externalItemId` desconhecidos classificados com segurança como candidatos novos;

- `updatedExistingItems`
  - quantidade de `OrderItem` existentes que efetivamente receberam `update`;

- `createdNewItems`
  - quantidade de novos `OrderItem` efetivamente criados;

- `blockedItems`
  - quantidade de itens cuja reconciliação ficou bloqueada.

Os contadores deverão refletir fatos do processamento atual.

Não deverão estimar nem inferir escritas que não ocorreram.

#### Motivos de bloqueio

Quando a reconciliação estiver bloqueada, o resultado deverá preservar informação suficiente para diagnóstico.

No mínimo deverão permanecer distinguíveis:

- item não comparável com segurança;
- `productId` inválido;
- divergência de `productId` exigindo política específica de relink;
- `productId` de candidato novo inexistente ou pertencente a outro Merchant;
- identidade do pedido inadequada para criação ou reconciliação segura.

O objetivo não é expor todo o objeto interno `incomingItemMatches`.

O resultado deverá fornecer diagnóstico útil sem acoplar callers à implementação interna do algoritmo.

#### Pedido criado

Quando:

`action === 'create'`

o resultado deverá ser coerente com o fato de que os itens iniciais foram criados junto com o pedido.

Deverá ser possível distinguir:

- quantidade recebida;
- quantidade criada;
- ausência de reconciliação de item existente.

Não deverá fingir que a criação inicial passou pelo mesmo processo de comparação de um update.

#### Update stale

Quando:

`action === 'ignored_stale'`

nenhuma reconciliação de item deverá ser apresentada como executada.

O resultado deverá informar explicitamente que os itens não foram avaliados por causa da proteção contra atualização stale.

#### Itens omitidos

Quando `items` não estiver presente no payload:

- os itens canônicos continuam preservados;
- nenhuma reconciliação deverá ser apresentada como executada;
- o resultado deverá permitir distinguir esse caso de um payload com `items: []`.

Ausência do campo continua sem significar remoção.

#### Pedido legado ou identidade insegura

Quando a identidade anterior dos itens não for segura:

- não inferir correspondência;
- não criar novo item automaticamente;
- não executar backfill;
- informar no resultado que a reconciliação de itens não foi executada por causa do estado de identidade.

Isso permitirá futuramente gerar:

- log;
- alerta;
- fila de revisão;
- métrica;
- tarefa operacional;

sem enfraquecer as regras de identidade.

Essas consequências ainda não serão implementadas nesta etapa.

#### Conjunto bloqueado

Quando um conjunto possuir bloqueio:

- `updatedExistingItems` deverá permanecer zero para aquele conjunto;
- `createdNewItems` deverá permanecer zero;
- o resultado deverá deixar claro que nenhuma escrita de item foi aplicada.

Campos independentes do pedido e da `ExternalOrderReference` poderão continuar seguindo suas regras atuais.

#### Conjunto misto

Quando um payload válido possuir simultaneamente:

- item conhecido alterado;
- item novo;
- item conhecido sem alteração;

o resultado deverá permitir observar separadamente:

- quantidade identificada;
- quantidade atualizada;
- quantidade criada;
- quantidade sem necessidade de escrita.

Não deverão ser criadas escritas artificiais apenas para gerar contadores.

#### Idempotência observável

Uma nova sincronização contendo os mesmos valores já persistidos deverá resultar em informação compatível com:

- nenhum novo item criado;
- nenhum item existente atualizado;
- nenhuma referência duplicada;
- nenhuma escrita desnecessária.

A observabilidade deverá refletir a idempotência já protegida pelo fluxo.

#### Concorrência

Quando ocorrer retry por `P2002` ou `P2034`, o resultado final deverá representar somente o estado da tentativa que efetivamente concluiu a transação.

Uma tentativa revertida não poderá inflar:

- `createdNewItems`;
- `updatedExistingItems`;
- outros contadores de efeito.

Especialmente no caso já testado de colisão `P2002`:

- a primeira tentativa pode chegar até uma escrita que será revertida;
- a segunda tentativa relê o banco;
- se o item já existir por ação concorrente, o resultado final não deverá declarar uma nova criação feita por esta ingestão.

#### Sem persistência adicional

Neste estágio, `itemReconciliation` deverá futuramente ser apenas parte do retorno em memória.

Não criar ainda:

- tabela de auditoria;
- coluna adicional;
- JSON persistido;
- evento operacional;
- log estruturado definitivo;
- métrica;
- fila.

Persistência de diagnóstico poderá ser definida separadamente no futuro.

#### Limite de aplicação

Depois que esse contrato de resultado estiver implementado e testado, o próximo passo arquitetural poderá ser registrar:

`ExternalOrderIngestionService`

em:

`OrdersModule`

como provider/export utilizável por adapters internos.

Até lá:

- não criar endpoint público de ingestão;
- não adicionar rota ao `OrdersController`;
- não chamar o serviço diretamente a partir de controller genérico;
- não integrar Mercado Livre;
- não integrar Shopee.

#### Responsabilidade futura dos adapters

Adapters de marketplaces deverão futuramente:

1. receber dados específicos do canal;
2. autenticar/validar a origem conforme a integração;
3. normalizar para `NormalizedExternalOrderInput`;
4. chamar `ExternalOrderIngestionService`;
5. interpretar o resultado estruturado da ingestão.

Adapters não deverão escrever diretamente em:

- `Order`;
- `OrderItem`;
- `ExternalOrderReference`;
- `ExternalOrderItemReference`.

As regras canônicas deverão permanecer concentradas no caso de uso de ingestão.

#### Testes mínimos antes da implementação

A futura implementação deverá começar por testes focados.

Cobertura mínima:

1. criação de pedido informa quantidade de itens criados;
2. update stale informa que itens não foram avaliados;
3. `items` omitido informa preservação sem reconciliação;
4. item conhecido sem mudança informa zero updates e zero creates;
5. mudança de snapshot informa item existente efetivamente atualizado;
6. item externo novo informa criação efetiva;
7. conjunto misto informa separadamente update e create;
8. conjunto bloqueado informa bloqueio e zero writes de item;
9. pedido legado informa identidade não segura e zero writes;
10. retry por `P2002` não contabiliza como criação a tentativa revertida.

#### Próxima ação exata

Depois desta definição estar revisada:

1. proteger este checkpoint documental em commit próprio;
2. criar testes focados para o contrato observável;
3. observar o RED correspondente;
4. implementar somente o resultado estruturado em memória;
5. preservar todas as regras atuais de persistência;
6. executar build e suíte completa;
7. somente depois avaliar o registro de `ExternalOrderIngestionService` no `OrdersModule`.

Ainda não fazer:

- endpoint de ingestão;
- webhook;
- polling;
- Mercado Livre;
- Shopee;
- backfill;
- relink automático de `productId`;
- remoção automática de item;
- alteração da `main`;
- mudanças Prisma;
- migrations.

### Checkpoint implementado — resultado observável da ingestão externa

O contrato definido anteriormente para observabilidade da ingestão externa foi implementado no `ExternalOrderIngestionService`.

Arquivos de código envolvidos:

- `apps/api/src/modules/orders/external-order-ingestion.service.ts`;
- `apps/api/src/modules/orders/external-order-ingestion.service.spec.ts`.

Nenhuma migration, alteração de schema Prisma, controller público, adapter de marketplace ou integração externa foi criada neste checkpoint.

#### Resultado `itemReconciliation`

A ingestão agora devolve um resultado estruturado em memória capaz de separar:

- ação principal da ingestão;
- modo da reconciliação de itens;
- motivo de não avaliação;
- estado de identidade dos itens;
- decisão de reconciliação;
- quantidade recebida;
- itens conhecidos encontrados;
- candidatos a novo item;
- updates efetivamente aplicados;
- novos itens efetivamente criados;
- itens bloqueados;
- motivos de bloqueio.

Modos implementados:

- `initial_creation`;
- `update_reconciliation`;
- `not_evaluated`.

Motivos explícitos de `not_evaluated`:

- `stale_update`;
- `items_omitted`;
- `unsafe_item_identity`.

Estados observáveis de decisão:

- `preserve_items`;
- `blocked_item_reconciliation`;
- `no_changes`;
- `snapshot_changes_detected`;
- `new_items_detected`.

#### Contadores de efeito

Foram implementados os contadores:

- `receivedItems`;
- `matchedExistingItems`;
- `newItemCandidates`;
- `updatedExistingItems`;
- `createdNewItems`;
- `blockedItems`.

`updatedExistingItems` é incrementado somente após um `OrderItem.update()` efetivamente executado na tentativa transacional corrente.

`createdNewItems` é incrementado somente depois da criação do par:

- `OrderItem`;
- `ExternalOrderItemReference`.

Os contadores existem dentro da tentativa transacional.

Assim, uma tentativa revertida por `P2002` ou `P2034` não contamina o resultado retornado pela tentativa posterior que realmente conclui.

#### Diagnóstico de bloqueios

Foi adicionado `blockReasons` para que um adapter futuro não receba apenas um bloqueio genérico.

Motivos atualmente expostos:

- `blocked_not_comparable`;
- `blocked_invalid_product_id`;
- `blocked_product_relink_required`;
- `blocked_new_item_product_id`.

Isso é somente observabilidade.

Os motivos não alteram a decisão de persistência já existente.

#### Regras de persistência preservadas

Este checkpoint não alterou as regras previamente aprovadas.

Continua proibido:

- inferir identidade por título;
- inferir identidade por SKU;
- inferir identidade por posição;
- inferir identidade por quantidade ou preço;
- relink automático de `productId`;
- remover item por ausência no payload;
- cancelar item por ausência no payload;
- backfill automático de identidade legada;
- criar `Product` artificialmente;
- alterar `Product` durante reconciliação;
- remover `ExternalOrderItemReference`.

Pedido legado continua sem reconciliação automática quando a identidade externa segura não existe.

Payload parcial continua preservando itens omitidos.

`productId` continua sendo identidade canônica de catálogo e não snapshot mutável.

#### Comportamentos observáveis protegidos por testes

Os testes agora cobrem explicitamente:

1. criação inicial com contagem de itens criados;
2. update stale como `not_evaluated`;
3. campo `items` omitido como preservação sem reconciliação;
4. item conhecido sem alteração;
5. alteração efetiva de snapshot;
6. criação efetiva de novo item externo;
7. conjunto misto com update + criação;
8. conjunto bloqueado com zero writes;
9. identidade legada insegura;
10. retry `P2002` sem contabilizar criação revertida;
11. bloqueio por relink de `productId`;
12. bloqueio por `productId` inválido;
13. bloqueio de novo item cujo `productId` não é válido para o merchant.

#### Ciclo RED → GREEN confirmado

Primeiro ciclo:

- 68 testes focados;
- 58 passaram;
- 10 falharam;
- as 10 falhas eram exclusivamente pela ausência de `itemReconciliation`.

Após implementação inicial:

- 65/68 passaram;
- 3 falharam;
- causa identificada: o resultado observável estava sendo finalizado dentro do gate de escrita.

Correção aplicada:

- resultado observável passou a ser calculado mesmo quando não existe write;
- regras de persistência permaneceram iguais.

Resultado:

- 68/68 testes focados aprovados.

Depois foi ampliado o diagnóstico de bloqueios com `blockReasons`.

Validação final:

- 71/71 testes focados aprovados;
- `pnpm --filter api build` aprovado;
- 8/8 suítes da API aprovadas;
- 78/78 testes da API aprovados;
- `git diff --check` aprovado.

#### Estado arquitetural após este checkpoint

`ExternalOrderIngestionService` agora possui:

- persistência segura de pedidos externos;
- proteção stale;
- reconciliação segura de snapshots;
- criação segura de novos itens externos;
- proteção contra relink automático;
- retry para `P2002` e `P2034`;
- resultado observável estruturado para consumo futuro por adapters.

Ainda não existe neste checkpoint:

- endpoint público de ingestão;
- webhook;
- polling;
- adapter Mercado Livre;
- adapter Shopee;
- registro público via `OrdersController`;
- backfill;
- remoção/cancelamento de item;
- migration nova.

#### Próxima ação exata

Antes de abrir nova funcionalidade:

1. revisar o diff final dos três arquivos;
2. confirmar que o diff contém somente:
   - testes do contrato observável;
   - retorno estruturado em memória;
   - contadores de efeito;
   - diagnóstico de bloqueios;
   - este registro no MASTER;
3. confirmar novamente ausência de operações proibidas;
4. criar um commit único deste checkpoint;
5. publicar somente em `feat/marto-ops-integration`;
6. confirmar o SHA remoto;
7. somente depois iniciar o próximo checkpoint técnico.

Próximo checkpoint técnico candidato após publicação:

- registrar `ExternalOrderIngestionService` no `OrdersModule` como provider/export para uso interno por adapters futuros.

Ainda não criar endpoint público nem integração Mercado Livre/Shopee nesse passo.

### Checkpoint implementado — registro interno da ingestão externa no OrdersModule

O `ExternalOrderIngestionService` foi registrado no `OrdersModule` para poder ser consumido internamente por futuros componentes de integração.

Arquivos deste checkpoint:

- `apps/api/src/modules/orders/orders.module.ts`;
- `apps/api/src/modules/orders/orders.module.spec.ts`.

Nenhum controller, endpoint, webhook, adapter externo, migration ou schema Prisma foi alterado.

#### Alteração aplicada

`OrdersModule` passou a importar:

- `ExternalOrderIngestionService`.

O service passou a constar em:

- `providers`;
- `exports`.

Isso permite que outros módulos internos possam depender do serviço canônico de ingestão sem duplicar sua lógica de persistência.

`PrismaService` não foi registrado novamente no módulo porque `PrismaModule` já é global.

#### Proteção por teste arquitetural

Foi criado `orders.module.spec.ts` com dois contratos:

1. `ExternalOrderIngestionService` deve estar registrado como provider do `OrdersModule`;
2. `ExternalOrderIngestionService` deve ser exportado pelo `OrdersModule`.

Ciclo RED confirmado antes da implementação:

- 1 suíte executada;
- 2 testes executados;
- 2 testes falharam;
- `providers` continha somente `OrdersService`;
- `exports` continha somente `OrdersService`.

Após a implementação:

- 2/2 testes focados aprovados.

#### Validação completa

Após o registro interno:

- `pnpm --filter api test -- orders.module.spec.ts --runInBand` aprovado;
- 2/2 testes focados aprovados;
- `pnpm --filter api build` aprovado;
- 9/9 suítes da API aprovadas;
- 80/80 testes da API aprovados.

O diff do `OrdersModule` foi mantido mínimo:

- 3 adições;
- 2 remoções.

As mudanças lógicas são somente:

1. import de `ExternalOrderIngestionService`;
2. inclusão em `providers`;
3. inclusão em `exports`.

O arquivo mantém seu formato CRLF original.

Não existe espaço ou TAB real no final das linhas alteradas.

A validação de whitespace do arquivo CRLF foi executada com `core.whitespace=cr-at-eol`.

#### Escopo explicitamente não alterado

Este checkpoint NÃO criou:

- endpoint público de ingestão;
- endpoint administrativo de ingestão;
- webhook;
- polling;
- integração Mercado Livre;
- integração Shopee;
- adapter de marketplace;
- controller novo;
- método novo no `OrdersController`;
- migration;
- alteração no Prisma schema;
- tabela de auditoria;
- backfill;
- relink automático;
- remoção de item externo.

O comportamento e as regras do `ExternalOrderIngestionService` publicado no checkpoint anterior permanecem inalterados.

#### Estado arquitetural após este checkpoint

A cadeia interna passa a permitir:

`futuro adapter de canal -> OrdersModule -> ExternalOrderIngestionService -> Prisma`

O `ExternalOrderIngestionService` continua sendo a fronteira canônica responsável pelas regras de ingestão e reconciliação.

Adapters futuros não devem escrever diretamente em:

- `Order`;
- `OrderItem`;
- `ExternalOrderReference`;
- `ExternalOrderItemReference`.

Eles deverão normalizar os dados externos para o contrato canônico e delegar a persistência ao serviço de ingestão.

#### Próxima ação exata

Antes de abrir outro checkpoint técnico:

1. auditar o diff final de:
   - `orders.module.ts`;
   - `orders.module.spec.ts`;
   - este registro no MASTER;
2. confirmar novamente:
   - diff mínimo do módulo;
   - somente provider/export adicionados;
   - nenhuma rota/controller alterado;
   - nenhuma migration;
   - `docs/marto-ia/` fora do Git;
3. criar um commit único deste checkpoint;
4. publicar somente em `feat/marto-ops-integration`;
5. confirmar o SHA remoto.

Somente depois da publicação iniciar o próximo checkpoint.

Próximo checkpoint técnico candidato:

- definir a fronteira interna do primeiro adapter Mercado Livre para aproximar contas desse canal da ingestão canônica;
- o adapter deverá transformar dados específicos do Mercado Livre em `NormalizedExternalOrderInput`;
- ele não deverá possuir lógica própria de persistência de pedidos;
- ainda não criar endpoint público ou webhook antes de essa fronteira estar definida e testada.

### Definição — fronteira interna do adapter Mercado Livre

Após a publicação do registro interno do `ExternalOrderIngestionService`, o próximo checkpoint técnico será a primeira fronteira específica de canal.

Canal da primeira integração:

`Mercado Livre`

A conta utilizada durante desenvolvimento e testes é selecionada através de um `SalesChannel` cadastrado.

O nome escolhido para essa conta é apenas dado de exibição em `SalesChannel.name` e não faz parte do contrato do adapter.

O adapter Mercado Livre deve funcionar da mesma forma para qualquer conta Mercado Livre conectada ao Marto.

O objetivo desta etapa NÃO é ainda conectar a API real.

O objetivo é definir e testar o componente responsável por transformar dados externos já coletados do Mercado Livre em:

`NormalizedExternalOrderInput`

A persistência continuará exclusivamente em:

`ExternalOrderIngestionService.ingest(...)`

#### Separação das responsabilidades

A arquitetura planejada fica dividida em quatro responsabilidades:

1. descoberta de pedidos;
2. coleta/enriquecimento dos recursos externos;
3. normalização para o contrato canônico;
4. ingestão/persistência canônica.

Fluxo conceitual:

`MercadoLivreClient futuro`

→ `MercadoLivreSyncService futuro`

→ `MercadoLivreOrderAdapter.normalize(...)`

→ `ExternalOrderIngestionService.ingest(...)`

O adapter de normalização será puro.

#### Regra de independência da conta

O adapter Mercado Livre é específico da plataforma Mercado Livre, não de uma loja ou conta específica.

O caller fornecerá o `salesChannelId` da conta que está sendo processada.

O adapter não poderá:

- conhecer o nome escolhido para a conta;
- procurar uma conta por nome;
- comparar nomes como condição de negócio;
- possuir IDs fixos de conta;
- assumir que existe apenas uma conta Mercado Livre por Merchant;
- possuir qualquer constante referente ao nome de uma loja-piloto.

Assim, um mesmo Merchant poderá futuramente possuir múltiplos `SalesChannel` do tipo `MERCADO_LIVRE`, cada um com seu próprio `externalAccountId` e nome de exibição.

Do mesmo modo, vários Merchants poderão utilizar o mesmo adapter sem qualquer alteração de código.

Ele NÃO poderá:

- fazer chamada HTTP;
- conhecer access token;
- renovar token;
- consultar banco;
- usar `PrismaService`;
- criar `Order`;
- criar `OrderItem`;
- criar `ExternalOrderReference`;
- criar `ExternalOrderItemReference`;
- alterar `Product`;
- chamar controller;
- executar polling;
- receber webhook.

#### Local arquitetural candidato

O código específico do Mercado Livre não deverá ser colocado dentro do núcleo canônico de `orders`.

Estrutura candidata:

`apps/api/src/modules/integrations/mercado-livre/`

Primeiro componente:

`mercado-livre-order.adapter.ts`

Teste correspondente:

`mercado-livre-order.adapter.spec.ts`

O módulo Nest e a orquestração HTTP poderão ser criados em checkpoint posterior.

Não criar ainda `MercadoLivreModule` apenas para hospedar um mapper puro.

#### Fonte do pedido

A listagem/search de pedidos deverá futuramente ser usada para:

- descobrir IDs;
- percorrer paginação;
- identificar pedidos que precisam de atualização.

Ela NÃO deverá ser considerada automaticamente o snapshot autoritativo enviado para a ingestão.

Antes de normalizar um pedido, o fluxo futuro deverá obter o detalhe do order correspondente.

Recurso conceitual:

`GET /orders/{order_id}`

O relógio principal usado para:

`externalUpdatedAt`

deverá vir do:

`last_updated`

do detalhe do pedido.

Não usar `date_last_updated` de resultados de busca como substituto automático do `last_updated` autoritativo do detalhe.

Isso protege a regra stale já existente em `ExternalOrderIngestionService`.

#### Identidade do pedido

A identidade externa canônica do pedido Mercado Livre será:

`String(order.id)`

Portanto:

`externalOrderId = String(order.id)`

Nunca usar como `externalOrderId`:

- `pack_id`;
- shipment id;
- payment id;
- buyer id;
- número de NF;
- SKU;
- posição na listagem.

#### Packs

`pack_id` NÃO representa a identidade canônica deste `Order`.

Quando presente, deverá ser preservado apenas como informação externa/metadata.

Um pack poderá futuramente ser utilizado para:

- agrupamento visual;
- logística;
- relacionamento entre orders;
- conferência operacional.

Mas não deverá fazer vários orders externos perderem suas identidades individuais.

Não criar nesta etapa uma entidade Marto específica para pack.

#### Identidade do item externo

Na primeira versão, o detalhe de order Mercado Livre deverá possuir exatamente um item-variação válido para entrar no adapter.

A identidade externa do item será derivada diretamente do identificador externo da publicação:

`externalItemId = item.id`

Essa decisão é válida porque a referência externa de item no Marto já é escopada por:

`ExternalOrderReference`

Portanto a mesma publicação pode aparecer em vários pedidos sem colisão global.

Não usar como identidade:

- título;
- SKU;
- posição do array;
- quantidade;
- preço;
- `productId` Marto.

`variation_id` será snapshot da variação e não será usado para relink automático de catálogo.

Se a estrutura recebida contradizer o contrato esperado — por exemplo, item sem `item.id` — o adapter deverá falhar explicitamente.

Não inventar identificador substituto.

#### `productId` canônico

O campo:

`NormalizedExternalOrderItem.productId`

representa o catálogo canônico do Marto.

Portanto o adapter Mercado Livre NÃO poderá preencher `productId` automaticamente a partir de:

- `item.id`;
- `variation_id`;
- `seller_sku`;
- `seller_custom_field`;
- título;
- categoria;
- posição.

Enquanto não existir uma política explícita e segura de vinculação catálogo ↔ canal:

`productId` deverá permanecer ausente.

Isso preserva a regra já aprovada de que reconciliação de pedido não realiza relink automático de produto.

#### Snapshot do item

O adapter poderá normalizar:

- `externalItemId`;
- título;
- SKU externo;
- variação;
- quantidade;
- preço unitário.

SKU:

1. usar `seller_sku` quando existir e for não vazio;
2. caso contrário, usar `seller_custom_field` quando existir e for não vazio;
3. caso contrário, manter SKU ausente.

SKU continua sendo snapshot.

Não usar SKU como identidade canônica.

Variação poderá preservar, quando disponível:

- `variation_id`;
- `variation_attributes`.

A estrutura deverá continuar sendo JSON de snapshot.

#### Datas

`date_created` deverá alimentar:

`externalCreatedAt`

`last_updated` do detalhe deverá alimentar:

`externalUpdatedAt`

Datas inválidas não deverão ser silenciosamente convertidas em `new Date()` do momento atual.

Não inventar horário.

#### Status externo

O status original do Mercado Livre deverá sempre poder ser preservado em:

`externalStatus`

A conversão para:

`canonicalStatus`

deverá ser explícita e testada.

Não mapear estados apenas por semelhança de nome.

Especialmente:

`confirmed` do Mercado Livre

NÃO deve automaticamente significar:

`CONFIRMED_BY_SELLER`

do Marto.

`CONFIRMED_BY_SELLER` representa uma etapa semântica própria do lifecycle Marto.

#### Política inicial conservadora de status

A primeira implementação deverá começar somente com mapeamentos cuja semântica esteja suficientemente clara.

Base inicial:

- order `paid` → `PAID`;
- order `cancelled` → `CANCELLED`;
- shipment `delivered` → `DELIVERED`;
- shipment `shipped` → `IN_TRANSIT`.

Para `ready_to_ship`, o substatus deverá ser considerado antes do mapeamento.

Casos que indiquem coleta/trânsito, como:

- `picked_up`;
- `authorized_by_carrier`;
- `in_hub`;

poderão ser tratados como candidatos a:

`IN_TRANSIT`

mas essa regra deverá possuir teste explícito antes de ser implementada.

`ready_to_ship` sem evidência de coleta não deverá ser confundido automaticamente com `IN_TRANSIT`.

Estados ainda sem política aprovada não deverão ser inventados.

O adapter deverá falhar de maneira explícita quando um status necessário para criação não possuir mapeamento seguro.

#### Separação Order x Shipment

Dados comerciais do pedido e dados logísticos não deverão ser confundidos.

O snapshot de order poderá fornecer, entre outros:

- ID;
- status comercial;
- datas;
- comprador;
- item;
- quantidade;
- preço;
- pack;
- moeda.

O recurso de shipment deverá futuramente fornecer o enriquecimento logístico.

O adapter deverá aceitar shipment como informação opcional.

Ausência de shipment NÃO deverá fazer o adapter:

- inventar endereço;
- inventar CEP;
- inventar cidade;
- inventar estado;
- inventar destinatário;
- inventar status logístico.

#### Endereço de destino

Quando o snapshot enriquecido de shipment possuir endereço de destino válido, poderão ser normalizados:

- `recipientName`;
- `destinationZipCode`;
- `city`;
- `state`;
- `destinationAddress`.

`destinationAddress` deverá conter um snapshot estruturado dos campos relevantes recebidos.

Não persistir automaticamente o payload bruto inteiro do shipment como endereço.

#### Metadata externa

Informações externas úteis que não possuem campo canônico próprio poderão ser preservadas em `metadata`.

Candidatos iniciais:

- `packId`;
- `shippingId`;
- `currencyId`;
- `totalAmount`;
- `paidAmount`;
- seller externo;
- site do marketplace;
- detalhes externos de status quando necessários.

Metadata não poderá ser usada para duplicar lógica canônica.

#### Dados do comprador

Dados disponíveis do buyer poderão alimentar:

- `buyerName`;
- `buyerContact`.

A composição de nome deverá usar apenas campos recebidos.

Não inventar nome quando os dados estiverem ocultos ou ausentes.

IDs externos do comprador são metadata/contato externo.

Eles NÃO deverão ser tratados como `userId` canônico do Marto.

#### Payload parcial

O adapter deverá respeitar o significado atual de payload parcial.

Se determinado enriquecimento não estiver disponível:

- omitir o campo;
- preservar a ausência;
- não preencher com `null` apenas para apagar snapshot existente.

Especialmente em updates, ausência não deve virar remoção implícita.

#### Limites da primeira implementação

O primeiro `MercadoLivreOrderAdapter` NÃO fará:

- paginação;
- OAuth;
- refresh token;
- HTTP;
- webhook;
- polling;
- persistência;
- lookup de `Product`;
- criação de `Product`;
- backfill;
- agrupamento por pack;
- NF;
- Mercado Pago;
- reclamações;
- devoluções;
- mediações;
- cotação de frete;
- rastreamento ativo.

Essas responsabilidades serão adicionadas em checkpoints separados.

#### Testes mínimos do primeiro adapter

A implementação deverá começar por testes focados.

Cobertura mínima planejada:

1. transforma `order.id` em `externalOrderId` string;
2. usa o `salesChannelId` recebido pelo caller;
3. nunca usa `pack_id` como `externalOrderId`;
4. preserva `pack_id` em metadata quando presente;
5. mapeia `paid` para `PAID`;
6. mapeia `cancelled` para `CANCELLED`;
7. mapeia shipment `delivered` para `DELIVERED`;
8. mapeia shipment `shipped` para `IN_TRANSIT`;
9. não converte automaticamente ML `confirmed` em `CONFIRMED_BY_SELLER`;
10. usa `item.id` como `externalItemId`;
11. não preenche `productId` a partir do item Mercado Livre;
12. preserva SKU somente como snapshot;
13. preserva `variation_id` e atributos como snapshot;
14. normaliza quantidade e preço unitário;
15. usa `date_created` como `externalCreatedAt`;
16. usa `last_updated` do detalhe como `externalUpdatedAt`;
17. rejeita data obrigatória inválida em vez de inventar horário;
18. ausência de shipment não inventa endereço;
19. shipment enriquecido pode preencher CEP/cidade/estado/endereço;
20. item sem identificador externo falha explicitamente;
21. estrutura de item incompatível falha sem inferência por posição/título/SKU;
22. status necessário sem política segura falha explicitamente.

#### Sequência planejada depois desta definição

Depois de proteger esta definição documental:

1. criar somente o spec do mapper;
2. observar RED;
3. implementar o mapper puro;
4. executar testes focados;
5. executar build;
6. executar suíte completa da API;
7. registrar o resultado no MASTER;
8. auditar;
9. commit;
10. push somente em `feat/marto-ops-integration`.

Somente depois avaliar o próximo componente:

`MercadoLivreSyncService`

Esse serviço futuro poderá coordenar:

- descoberta/paginação;
- GET de detalhe;
- GET de shipment;
- chamada ao mapper;
- chamada a `ExternalOrderIngestionService.ingest(...)`.

Ainda não criar endpoint público nem webhook.

### Checkpoint — adapter Mercado Livre publicado e SyncService interno GREEN

A primeira fronteira específica de Mercado Livre avançou da definição para implementação validada.

#### MercadoLivreOrderAdapter — publicado

O mapper puro foi implementado, validado, commitado e publicado na branch:

`feat/marto-ops-integration`

Commit confirmado:

`7f633ca327672f25dd17b877d1ad16710b641732` — `feat(integrations): adiciona adapter Mercado Livre`

Arquivos publicados:

- `apps/api/src/modules/integrations/mercado-livre/mercado-livre-order.adapter.ts`;
- `apps/api/src/modules/integrations/mercado-livre/mercado-livre-order.adapter.spec.ts`.

O adapter permanece puro:

- recebe `salesChannelId` do caller;
- recebe o detalhe bruto do order e shipment opcional;
- normaliza para `NormalizedExternalOrderInput`;
- não consulta banco;
- não usa `PrismaService`;
- não realiza HTTP;
- não conhece OAuth ou tokens;
- não executa webhook ou polling;
- não persiste pedido;
- não infere `productId` Marto;
- não depende do nome da conta ou de STORE5.

Identidades protegidas:

- `externalOrderId = String(order.id)`;
- `pack_id` permanece somente em metadata;
- `externalItemId = item.id`;
- `variation_id` permanece snapshot;
- `productId` continua identidade canônica de catálogo e não é inferido do Mercado Livre.

Política inicial de status protegida:

- order `paid` -> `PAID`;
- order `cancelled` -> `CANCELLED`;
- shipment `shipped` -> `IN_TRANSIT`;
- shipment `delivered` -> `DELIVERED`;
- estados sem política segura falham explicitamente;
- Mercado Livre `confirmed` não é convertido automaticamente em `CONFIRMED_BY_SELLER`.

Validação final do adapter antes da publicação:

- 22/22 contratos focados aprovados;
- Prettier aprovado;
- ESLint aprovado;
- build da API aprovado;
- 10/10 suítes da API aprovadas;
- 102/102 testes da API aprovados.

#### MercadoLivreSyncService — GREEN local

Foi implementada localmente a primeira versão interna de:

`MercadoLivreSyncService`

Arquivos locais desta microetapa:

- `apps/api/src/modules/integrations/mercado-livre/mercado-livre-sync.service.ts`;
- `apps/api/src/modules/integrations/mercado-livre/mercado-livre-sync.service.spec.ts`.

Este serviço ainda NÃO é client HTTP do Mercado Livre.

A responsabilidade atual é deliberadamente mínima:

`raw order/shipment já obtidos -> MercadoLivreOrderAdapter.normalize(...) -> ExternalOrderIngestionService.ingest(...) -> resultado ao caller`

Contrato atual:

- encaminha ao adapter exatamente o `salesChannelId`, order e shipment recebidos;
- preserva ausência de shipment quando o caller não o forneceu;
- entrega à ingestão exatamente o objeto normalizado retornado pelo adapter;
- devolve ao caller exatamente o resultado da ingestão;
- se a normalização falhar, não chama ingestão;
- se a ingestão falhar, propaga o erro;
- não executa retry próprio;
- `syncOrder()` possui fronteira assíncrona consistente.

Ciclo RED confirmado:

- 1 suíte falhou;
- 6/6 contratos falharam exclusivamente porque `MercadoLivreSyncService` ainda não existia.

GREEN confirmado depois da implementação:

- 6/6 contratos do SyncService aprovados;
- Prettier aprovado;
- ESLint aprovado;
- build da API aprovado;
- 11/11 suítes da API aprovadas;
- 108/108 testes da API aprovados.

A primeira implementação síncrona de `syncOrder()` revelou que erro lançado pelo adapter escapava antes da criação de uma Promise.

A fronteira foi corrigida para `async`, preservando a lógica e garantindo que falhas de normalização e ingestão sejam expostas de forma assíncrona consistente ao caller.

#### Limites atuais da integração Mercado Livre

Ainda NÃO existe:

- `MercadoLivreClient`;
- chamada HTTP para a API real;
- access token ou refresh token;
- fluxo OAuth;
- descoberta ou paginação de pedidos;
- GET real de detalhe de order;
- GET real de shipment;
- webhook;
- polling;
- endpoint público ou administrativo de sincronização;
- `MercadoLivreModule`;
- persistência específica fora de `ExternalOrderIngestionService`;
- integração Shopee;
- migration desta etapa.

O `MercadoLivreSyncService` atual também não deve ser interpretado como responsável por descoberta ou HTTP.

A coleta de recursos externos continuará sendo uma fronteira separada e deverá ser definida antes de qualquer conexão real.

#### Estado local deste checkpoint

Base publicada antes desta microetapa:

`7f633ca327672f25dd17b877d1ad16710b641732`

No estado GREEN atual:

- `mercado-livre-sync.service.ts` está novo e ainda não commitado;
- `mercado-livre-sync.service.spec.ts` está novo e ainda não commitado;
- este registro no `INTEGRATION_MASTER.md` ainda não está commitado;
- `docs/marto-ia/` permanece untracked e fora do escopo;
- nenhum push desta microetapa foi realizado;
- `main` permanece intocada.

#### Próxima ação exata

1. auditar o diff final de `mercado-livre-sync.service.ts`, `mercado-livre-sync.service.spec.ts` e deste MASTER;
2. confirmar que somente esses três arquivos pertencem ao checkpoint;
3. confirmar novamente que `docs/marto-ia/` permanece fora do Git;
4. proteger os três arquivos em um único commit na branch `feat/marto-ops-integration`;
5. executar push somente dessa branch;
6. confirmar o SHA remoto;
7. somente depois definir a fronteira do `MercadoLivreClient` e da coleta real de dados externos.

Ainda não fazer nesta microetapa:

- conexão com a API real do Mercado Livre;
- OAuth ou armazenamento de tokens;
- descoberta/paginação real;
- webhook;
- polling;
- endpoint público;
- endpoint administrativo de sincronização;
- criação de `MercadoLivreModule`;
- integração Shopee;
- alteração da `main`;
- alteração ou commit de `docs/marto-ia/`.

### Definição — fronteira interna do MercadoLivreClient

O checkpoint anterior foi publicado na branch `feat/marto-ops-integration` em:

`9d9b803536d1f2ed4686c0377c9156539d090d06` — `feat(integrations): adiciona sync interno Mercado Livre`

Com isso, a próxima fronteira técnica é o componente de leitura HTTP da API do Mercado Livre.

Este checkpoint é somente documental.

Nenhum client HTTP, credencial, chamada real ou biblioteca de rede será criado nesta etapa.

#### Responsabilidade

O `MercadoLivreClient` será uma fronteira de infraestrutura específica do Mercado Livre.

Ele poderá:

- montar requests HTTP;
- incluir `Authorization: Bearer <accessToken>`;
- incluir headers exigidos pelo recurso;
- encaminhar query parameters;
- receber status, headers e body externos;
- devolver payload externo sem normalização de negócio.

Ele NÃO poderá:

- consultar Prisma;
- conhecer `Merchant`;
- procurar `SalesChannel`;
- procurar conta por nome;
- conhecer STORE5;
- decidir `OrderStatus`;
- produzir `NormalizedExternalOrderInput`;
- persistir pedido ou item;
- chamar `ExternalOrderIngestionService`;
- renovar token silenciosamente;
- armazenar refresh token;
- executar retry automático nesta primeira versão;
- executar polling;
- receber webhook.

#### Credencial

Cada operação privada receberá um `accessToken` válido do caller.

OAuth e refresh permanecerão em uma fronteira separada.

Essa separação é obrigatória porque o refresh token do Mercado Livre é rotativo e de uso único: cada renovação devolve um novo refresh token que substitui o anterior.

#### Transporte

A API do Marto atualmente não possui Axios ou `@nestjs/axios` como dependência.

Portanto não será instalada biblioteca de rede neste checkpoint.

O client deverá ser testável inicialmente através de uma porta de transporte fake/injetável.

Conceito:

`MercadoLivreClient -> MercadoLivreHttpTransport`

O transporte concreto será decidido somente depois dos contratos do client estarem protegidos por testes.

#### searchOrdersPage

Recurso:

`GET /orders/search`

Busca de vendedor:

`seller=<sellerId>`

O client deverá executar UMA página por chamada.

Não percorrer toda a paginação automaticamente.

Parâmetros inicialmente autorizados:

- `seller`;
- `offset`;
- `limit`;
- `order.date_last_updated.from`;
- `order.date_last_updated.to`.

O retorno deverá preservar:

- `paging`;
- `results`.

Os objetos de `results` são usados para descoberta.

Eles NÃO serão tratados como snapshot autoritativo para a ingestão.

Cada order selecionada deverá ser consultada individualmente antes de passar pelo adapter.

#### getOrder

Recurso:

`GET /orders/{orderId}`

O body do detalhe será o snapshot de order entregue posteriormente ao `MercadoLivreOrderAdapter`.

O client não deverá alterar os campos recebidos.

Respostas válidas inicialmente:

- `200 OK`;
- `206 Partial Content`.

No caso de `206`, o client deverá preservar também a informação do header:

`X-Content-Missing`

O client não deverá:

- inventar campos ausentes;
- completar o detalhe com dados da busca;
- transformar automaticamente 206 em 200;
- esconder que o conteúdo veio parcial.

A camada posterior decidirá se o payload contém dados suficientes para normalização.

#### getOrderShipments

Recurso atual para relacionar order e shipments:

`GET /orders/{orderId}/shipments`

O client deverá solicitar a Hosted View com:

`X-New-Domain: true`

A resposta válida é uma coleção contendo referências como:

`{ id, type }`

Tipos relevantes incluem:

- `forward`;
- `return`;
- `return_to_buyer`.

`204 No Content` deverá ser representado somente como coleção vazia:

`[]`

Isso significa que naquele momento não existem shipments associados ou sua propagação ainda não terminou.

O client NÃO deverá selecionar automaticamente o primeiro elemento.

A futura orquestração deverá procurar explicitamente:

`type === "forward"`

para localizar o envio original da compra.

Shipments de devolução deverão permanecer distinguíveis para a futura evolução de devoluções e pós-venda.

#### getShipment

Recurso:

`GET /shipments/{shipmentId}`

O request deverá utilizar:

`x-format-new: true`

O client retornará o payload externo recebido sem transformar:

- status;
- substatus;
- endereço;
- destinatário;
- datas;
- tracking;
- modalidade logística.

Se determinado dado de endereço não estiver presente na resposta recebida, o client não deverá inventá-lo.

O adapter já possui política conservadora para ausência de shipment ou ausência de endereço.

#### Fluxo futuro

A futura camada de orquestração poderá executar:

1. descobrir IDs por `searchOrdersPage`;
2. obter o detalhe com `getOrder`;
3. consultar referências com `getOrderShipments`;
4. localizar explicitamente o shipment `forward`;
5. quando existir, consultar seu detalhe com `getShipment`;
6. entregar `order + shipment?` ao `MercadoLivreOrderAdapter`;
7. entregar o resultado normalizado ao `ExternalOrderIngestionService`.

Ainda não está decidido se essa orquestração ampliará o `MercadoLivreSyncService` atual ou ficará em um coordenador separado.

Essa decisão será tomada em checkpoint próprio para evitar sobrecarregar o serviço mínimo já protegido.

#### Relógio da atualização

A busca poderá usar `order.date_last_updated` para descoberta e janela temporal.

O snapshot autoritativo continua sendo `getOrder()`.

O adapter já utiliza:

`order.last_updated -> externalUpdatedAt`

Não substituir por `date_last_updated` da listagem.

#### Erros HTTP

Nesta primeira versão, respostas não autorizadas pelo contrato deverão falhar explicitamente.

Não haverá inicialmente:

- retry automático;
- refresh automático;
- fallback para endpoint alternativo;
- body default inventado;
- resposta fake de produção.

Políticas futuras de 401, 403, 429, 500 e 503 serão definidas separadamente.

#### Local arquitetural candidato

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.client.ts`

Teste:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.client.spec.ts`

Não criar `MercadoLivreModule` ainda.

#### RED planejado

A primeira suíte deverá usar transporte fake e proteger pelo menos:

1. search usa `GET /orders/search`;
2. search envia Bearer token;
3. search envia `seller`;
4. search preserva `offset` e `limit`;
5. search preserva janela `order.date_last_updated.from/to`;
6. search retorna `paging + results` sem normalizar;
7. getOrder usa `GET /orders/{id}`;
8. getOrder aceita 200;
9. getOrder aceita 206 e preserva `X-Content-Missing`;
10. getOrder não usa search como fallback;
11. getOrderShipments usa `GET /orders/{id}/shipments`;
12. getOrderShipments envia `X-New-Domain: true`;
13. coleção de shipment refs é preservada;
14. 204 de getOrderShipments resulta em `[]`;
15. client não escolhe o primeiro shipment nem o `forward`;
16. getShipment envia `x-format-new: true`;
17. erro HTTP inesperado falha explicitamente;
18. nenhuma operação executa retry ou refresh automático;
19. client não conhece `salesChannelId`, Merchant ou nome de conta;
20. client não normaliza nem persiste dados.

#### Próxima ação exata

1. auditar esta definição;
2. confirmar que somente o MASTER foi alterado;
3. proteger a definição em commit documental próprio;
4. publicar somente na branch `feat/marto-ops-integration`;
5. somente depois criar o spec RED do `MercadoLivreClient`;
6. implementar o client apenas depois do RED confirmado.

Ainda não fazer:

- chamada real à API do Mercado Livre;
- access token real;
- OAuth;
- refresh token;
- instalação de biblioteca HTTP;
- endpoint;
- webhook;
- polling;
- migration;
- integração Shopee;
- alteração da `main`;
- alteração ou commit de `docs/marto-ia/`.

### Checkpoint — MercadoLivreClient interno GREEN com transporte abstrato

A definição da fronteira do `MercadoLivreClient` foi protegida e publicada na branch `feat/marto-ops-integration`.

Commit publicado anterior:

`716a740fec3f747a7fee4a063f9ab3831e607120` — `docs(integrations): define fronteira MercadoLivreClient`

Depois dessa publicação foi executado o primeiro ciclo RED -> GREEN do client.

#### Arquivos desta microetapa

- `apps/api/src/modules/integrations/mercado-livre/mercado-livre.client.ts`;
- `apps/api/src/modules/integrations/mercado-livre/mercado-livre.client.spec.ts`.

No momento deste registro ambos permanecem locais e ainda não commitados.

#### RED confirmado

Foi criada primeiro somente a suíte do client.

Resultado:

- 1 suíte focada falhou;
- 20/20 contratos falharam;
- a causa exclusiva foi a ausência de `./mercado-livre.client`;
- nenhum client existia;
- nenhuma rede real foi utilizada.

#### GREEN confirmado

Depois foi criado somente o `MercadoLivreClient` contra uma porta abstrata de transporte.

Validação final:

- Prettier aprovado;
- ESLint aprovado;
- 1/1 suíte focada aprovada;
- 20/20 contratos do client aprovados;
- build da API aprovado;
- 12/12 suítes da API aprovadas;
- 128/128 testes da API aprovados.

#### Fronteira implementada

Foram introduzidos:

- `MercadoLivreHttpRequest`;
- `MercadoLivreHttpResponse`;
- `MercadoLivreHttpTransport`;
- `SearchOrdersPageInput`;
- `GetOrderInput`;
- `GetOrderShipmentsInput`;
- `GetShipmentInput`;
- `MercadoLivreClient`.

A relação permanece:

`MercadoLivreClient -> MercadoLivreHttpTransport`

O transporte concreto ainda não existe.

#### searchOrdersPage

Implementado:

- `GET /orders/search`;
- `Authorization: Bearer ...`;
- `seller`;
- `offset` opcional;
- `limit` opcional;
- `order.date_last_updated.from` opcional;
- `order.date_last_updated.to` opcional;
- uma única chamada de transporte;
- retorno de `paging` e `results` sem normalização.

O client não percorre paginação automaticamente.

#### getOrder

Implementado:

- `GET /orders/{orderId}`;
- Bearer token;
- HTTP 200;
- HTTP 206;
- headers preservados;
- body bruto preservado.

Isso permite manter `X-Content-Missing` quando recebido.

Não existe fallback automático para a busca.

#### getOrderShipments

Implementado:

- `GET /orders/{orderId}/shipments`;
- Bearer token;
- `X-New-Domain: true`;
- coleção bruta preservada;
- somente HTTP 204 vira `[]`.

O client não seleciona shipment por posição ou tipo.

A futura orquestração continuará responsável por procurar explicitamente `type === "forward"`.

#### getShipment

Implementado:

- `GET /shipments/{shipmentId}`;
- Bearer token;
- `x-format-new: true`;
- body bruto preservado.

Nenhum status logístico, endereço, tracking ou lifecycle é convertido pelo client.

#### Falhas de transporte

Status HTTP fora dos contratos permitidos geram erro explícito.

Não existe:

- retry automático;
- refresh automático;
- fallback automático;
- polling;
- webhook.

Cada método público realiza no máximo uma chamada da porta de transporte.

#### Separação arquitetural preservada

O client NÃO conhece:

- `Merchant`;
- `SalesChannel`;
- `salesChannelId`;
- nome de conta;
- STORE5;
- Prisma;
- `MercadoLivreOrderAdapter`;
- `ExternalOrderIngestionService`;
- persistência;
- reconciliação de itens.

A cadeia permanece conceitualmente:

`credencial futura -> transporte HTTP futuro -> MercadoLivreClient -> orquestração -> MercadoLivreOrderAdapter -> ExternalOrderIngestionService`

O `MercadoLivreSyncService` já publicado permanece mínimo e ainda não foi ampliado.

#### Limites atuais

Ainda NÃO existe:

- implementação concreta de `MercadoLivreHttpTransport`;
- request real para a API do Mercado Livre;
- biblioteca HTTP nova;
- access token real;
- armazenamento de credenciais;
- OAuth;
- refresh token;
- sincronização de conta real;
- paginação automática;
- seleção operacional do shipment `forward`;
- endpoint de sincronização;
- webhook;
- polling;
- `MercadoLivreModule`;
- migration.

`docs/marto-ia/` permanece untracked e fora do escopo.

`main` permanece intocada.

#### Próxima ação exata

1. auditar `mercado-livre.client.ts`, `mercado-livre.client.spec.ts` e este MASTER;
2. confirmar exatamente esses três arquivos no checkpoint;
3. manter `docs/marto-ia/` fora do Git;
4. proteger os três arquivos em um único commit;
5. publicar somente `feat/marto-ops-integration`;
6. confirmar o SHA remoto;
7. somente depois definir a fronteira seguinte entre transporte HTTP concreto, credenciais e orquestração real.

Ainda não fazer:

- chamada HTTP real;
- token real;
- OAuth;
- refresh automático;
- endpoint;
- webhook;
- polling;
- `MercadoLivreModule`;
- migration;
- integração Shopee;
- alteração da `main`;
- alteração ou commit de `docs/marto-ia/`.

### Correção — getShipment solicita explicitamente os dados de destino

Depois da publicação inicial do `MercadoLivreClient`, foi identificada uma lacuna no contrato de leitura do shipment.

Checkpoint publicado anterior:

`632f051aa5dbe2ec801b567fd9a9a29c5a487ca0` — `feat(integrations): adiciona client Mercado Livre`

#### Motivo

O adapter utiliza `shipment.receiver_address` para preencher dados operacionais do pedido, incluindo:

- `recipientName`;
- `destinationZipCode`;
- `city`;
- `state`;
- `destinationAddress`.

O contrato externo vigente exige solicitação explícita da view de destino para disponibilizar `receiver_address`.

Além disso, dados PII do destinatário, como `receiver_name`, dependem da versão 2 da API.

Por isso, `getShipment()` não deve consultar somente `/shipments/{shipmentId}` com `x-format-new`.

#### RED

Foram adicionados primeiro dois contratos ao `mercado-livre.client.spec.ts`:

1. `getShipment()` deve enviar `views=destination`;
2. `getShipment()` deve enviar `X-Api-Version: 2`.

Resultado RED confirmado:

- 22 contratos totais;
- 20 contratos anteriores continuaram GREEN;
- exatamente 2 contratos novos ficaram RED;
- nenhuma regressão anterior foi detectada.

#### GREEN

A implementação de `getShipment()` foi alterada somente para acrescentar:

```text
query:
  views=destination

headers:
  x-format-new=true
  X-Api-Version=2
```

Nenhuma outra responsabilidade foi adicionada ao `MercadoLivreClient`.

#### Resultado validado

- Prettier aprovado;
- ESLint aprovado;
- 1/1 suíte focada aprovada;
- 22/22 contratos do `MercadoLivreClient` aprovados;
- build da API aprovado;
- 12/12 suítes da API aprovadas;
- 130/130 testes da API aprovados.

#### Consequência operacional

Quando o shipment externo disponibilizar os dados permitidos ao caller, o Marto poderá receber o endereço necessário para o adapter preencher o snapshot de destino sem inventar informações ausentes.

A política conservadora permanece:

- dado ausente continua ausente;
- o client não inventa endereço;
- o adapter não deve preencher campos não recebidos;
- nenhuma informação externa é tratada como identidade interna do Marto.

#### Fronteira preservada

Continuam fora do `MercadoLivreClient`:

- OAuth;
- refresh token;
- persistência de credenciais;
- `SalesChannel`;
- `Merchant`;
- Prisma;
- normalização de pedido;
- ingestão;
- seleção do shipment `forward`;
- paginação automática;
- retry automático.

Ainda não existe transporte HTTP concreto.

Nenhuma chamada real ao Mercado Livre foi realizada nesta correção.

`docs/marto-ia/` continua fora do Git.

`main` continua intocada.

#### Próxima ação exata

1. auditar o diff desta correção em `mercado-livre.client.ts`, `mercado-livre.client.spec.ts` e neste MASTER;
2. confirmar novamente 22/22 contratos e o escopo de exatamente três arquivos;
3. proteger a correção em commit próprio;
4. publicar somente na branch `feat/marto-ops-integration`;
5. somente depois definir o transporte HTTP concreto;
6. manter credenciais/OAuth como fronteira separada do transporte.

Ainda não fazer:

- chamada HTTP real;
- access token real;
- OAuth;
- refresh token;
- migration de credencial;
- endpoint;
- webhook;
- polling;
- integração Shopee;
- alteração da `main`;
- alteração ou commit de `docs/marto-ia/`.

### Definição — transporte HTTP concreto do Mercado Livre

A correção de destino do `MercadoLivreClient` está publicada em:

`7c4e7548efe2a8b333f29170ed13de16dec854e1` — `fix(integrations): solicita destino no shipment Mercado Livre`

O próximo componente será somente a implementação concreta da porta `MercadoLivreHttpTransport`.

#### Objetivo

Transformar o contrato abstrato já utilizado pelo `MercadoLivreClient` em uma chamada HTTP real, sem introduzir OAuth, persistência de credenciais ou regras de sincronização.

Nome candidato:

`MercadoLivreFetchTransport`

Arquivo candidato:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.fetch-transport.ts`

Teste candidato:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.fetch-transport.spec.ts`

#### Dependência HTTP

Não instalar inicialmente:

- Axios;
- `@nestjs/axios`;
- `HttpService`;
- Undici como dependência direta.

A API atual já executa em runtime Node moderno e poderá utilizar o `fetch` global.

Nos testes, a função responsável pelo fetch deverá ser injetável para que nenhuma chamada externa seja realizada.

Forma conceitual:

`MercadoLivreClient -> MercadoLivreHttpTransport -> MercadoLivreFetchTransport -> fetch`

#### Base URL

A base padrão será:

`https://api.mercadolibre.com`

O caller continuará fornecendo somente paths relativos da API, por exemplo:

- `/orders/search`;
- `/orders/{id}`;
- `/orders/{id}/shipments`;
- `/shipments/{id}`.

#### Segurança do path

O transporte não deverá aceitar URL externa fornecida como `path`.

O path deverá:

- iniciar com `/`;
- não iniciar com `//`;
- permanecer relativo à base oficial configurada.

Isso impede que um path acidental ou malformado troque silenciosamente o host de destino.

#### Construção da URL

O transporte deverá:

1. combinar base URL e path;
2. acrescentar cada entrada de `query`;
3. converter valores numéricos para texto;
4. usar encoding de URL padrão;
5. preservar nomes de parâmetros como `order.date_last_updated.from`;
6. não modificar semanticamente os valores recebidos.

Exemplo conceitual:

`/orders/search + seller + offset + limit -> https://api.mercadolibre.com/orders/search?...`

#### Request

O transporte deverá encaminhar:

- método recebido no contrato atual (`GET`);
- headers recebidos do `MercadoLivreClient`;
- URL construída;
- exatamente uma chamada de fetch por `request()`.

O transporte não cria Bearer token.

O transporte apenas encaminha `Authorization` quando esse header foi fornecido pelo client.

O mesmo vale para:

- `X-New-Domain`;
- `x-format-new`;
- `X-Api-Version`;
- futuros headers explicitamente definidos pelo client.

#### Response

O transporte retornará o formato já definido:

`MercadoLivreHttpResponse`

Preservando:

- `status`;
- headers;
- body.

O transporte NÃO decide se um status HTTP é aceito pelo caso de uso.

Exemplos:

- 200 continua sendo 200;
- 206 continua sendo 206;
- 204 continua sendo 204;
- 401 continua sendo 401;
- 429 continua sendo 429;
- 500 continua sendo 500.

A política de status permanece no `MercadoLivreClient` ou em camada superior.

#### Headers de resposta

Os nomes dos headers retornados pelo transporte deverão ser normalizados para minúsculas.

Exemplo:

`X-Content-Missing -> x-content-missing`

Isso evita dependência de capitalização, já que nomes de headers HTTP são case-insensitive.

Quando a integração precisar consultar `X-Content-Missing`, deverá considerar a representação normalizada.

#### Body

Política inicial de leitura:

1. HTTP 204 retorna `body: undefined` sem exigir JSON;
2. nos demais status, o corpo é lido uma única vez como texto;
3. corpo vazio resulta em `undefined`;
4. se o texto representar JSON válido, retornar o valor JSON parseado;
5. se não representar JSON válido, preservar o texto recebido.

O transporte não inventa objeto vazio.

O transporte não converte arrays em objetos.

O transporte não normaliza payload do Mercado Livre.

#### Erros de rede

Falhas da própria execução do fetch deverão ser propagadas.

Nesta primeira versão não haverá política Marto de:

- retry automático;
- refresh de token;
- fallback de host;
- polling;
- repetição silenciosa da chamada.

Uma chamada de `request()` deve resultar em no máximo uma chamada de fetch.

Timeout/retry resiliente poderá ser definido separadamente antes da operação contínua em produção.

#### Separação de OAuth

O transporte NÃO deverá conhecer:

- `client_id`;
- `client_secret`;
- authorization code;
- access token armazenado;
- refresh token;
- expiração de token;
- rotação de refresh token.

Credenciais/OAuth continuarão em fronteira própria.

#### Separação de domínio Marto

O transporte NÃO deverá conhecer:

- `Merchant`;
- `SalesChannel`;
- `salesChannelId`;
- nome de conta;
- STORE5;
- Prisma;
- `Order`;
- `MercadoLivreOrderAdapter`;
- `ExternalOrderIngestionService`;
- lifecycle de pedido.

Sua responsabilidade termina em HTTP.

#### Instanciação

A primeira implementação poderá receber:

- uma função fetch injetável para testes;
- base URL opcional para isolamento técnico, com padrão `https://api.mercadolibre.com`.

Isso não significa permitir troca arbitrária de host por dados externos.

A base é configuração de infraestrutura controlada pela aplicação.

#### RED planejado

A primeira suíte do `MercadoLivreFetchTransport` deverá proteger pelo menos:

1. usa `https://api.mercadolibre.com` como base padrão;
2. combina corretamente base + path;
3. encaminha método GET;
4. encaminha headers recebidos;
5. serializa query string;
6. preserva parâmetros com pontos no nome;
7. serializa valores numéricos de query;
8. realiza exatamente uma chamada de fetch;
9. preserva o status HTTP;
10. normaliza nomes de headers de resposta para minúsculas;
11. parseia body JSON de objeto;
12. preserva body JSON que seja array;
13. HTTP 204 resulta em body ausente;
14. body vazio resulta em body ausente;
15. body não JSON é preservado como texto;
16. erro de rede é propagado sem retry;
17. rejeita path absoluto ou protocol-relative antes do fetch.

#### Próxima ação exata

1. auditar esta definição;
2. confirmar que somente o MASTER foi alterado;
3. proteger esta definição em commit documental próprio;
4. publicar somente na branch `feat/marto-ops-integration`;
5. somente depois criar o spec RED de `MercadoLivreFetchTransport`;
6. implementar o transporte apenas depois do RED confirmado.

Ainda não fazer:

- chamada real ao Mercado Livre;
- access token real;
- OAuth;
- refresh token;
- migration de credenciais;
- `MercadoLivreModule`;
- orquestração de conta;
- endpoint;
- webhook;
- polling;
- integração Shopee;
- alteração da `main`;
- alteração ou commit de `docs/marto-ia/`.

### Checkpoint — MercadoLivreFetchTransport GREEN

A fronteira documental do transporte HTTP foi publicada em:

`e99a39e7cabbf15737df2f7af27d7b16e4e30a92` — `docs(integrations): define fetch transport Mercado Livre`

Depois desse checkpoint, foi executado o ciclo RED -> GREEN do transporte HTTP concreto.

#### RED confirmado

Foi criado primeiro somente:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.fetch-transport.spec.ts`

O RED protege 17 contratos.

Após ajuste exclusivamente de tipagem/estilo dos mocks para atender ESLint:

- Prettier aprovado;
- ESLint aprovado;
- 1/1 suíte falhou;
- 17/17 contratos falharam;
- a causa exclusiva foi a ausência de `mercado-livre.fetch-transport.ts`;
- nenhuma implementação existia naquele ponto;
- nenhuma chamada externa foi executada.

#### GREEN implementado

Foi criado somente:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.fetch-transport.ts`

A implementação concreta é `MercadoLivreFetchTransport` e implementa a porta `MercadoLivreHttpTransport` já consumida pelo `MercadoLivreClient`.

Fluxo técnico atual:

`MercadoLivreClient -> MercadoLivreHttpTransport -> MercadoLivreFetchTransport -> fetch`

#### Responsabilidades implementadas

O transporte:

- usa `https://api.mercadolibre.com` como base padrão;
- aceita função fetch injetável para testes;
- encaminha o método HTTP recebido;
- encaminha os headers recebidos sem criar autenticação;
- combina base URL + path relativo;
- serializa query string;
- preserva nomes de query com pontos;
- converte valores numéricos de query para texto;
- realiza exatamente uma chamada de fetch por `request()`;
- preserva o status HTTP recebido;
- normaliza nomes de headers de resposta para minúsculas;
- lê body JSON de objeto;
- preserva JSON array como array;
- trata HTTP 204 sem tentar ler body;
- trata body vazio como ausente;
- preserva body não JSON como texto;
- propaga erro de rede sem retry;
- rejeita path absoluto, protocol-relative ou não relativo antes do fetch.

#### Resultado GREEN

- 17/17 contratos do `MercadoLivreFetchTransport` aprovados;
- Prettier aprovado;
- ESLint aprovado;
- build da API aprovado;
- 13/13 suítes aprovadas;
- 147/147 testes aprovados.

#### Limites preservados

O transporte NÃO conhece:

- access token armazenado;
- refresh token;
- OAuth;
- `client_id`;
- `client_secret`;
- `SalesChannel`;
- `Merchant`;
- Prisma;
- pedido Marto;
- adapter;
- ingestão;
- STORE5.

Nenhuma dependência HTTP adicional foi instalada.

Não foram adicionados Axios, `@nestjs/axios` ou `HttpService`.

Nenhuma chamada real ao Mercado Livre foi executada durante o RED/GREEN.

#### Estado da integração após este checkpoint

A cadeia interna já possui:

1. `MercadoLivreOrderAdapter`;
2. `MercadoLivreSyncService`;
3. `MercadoLivreClient`;
4. `MercadoLivreHttpTransport`;
5. `MercadoLivreFetchTransport`.

Portanto, a camada de leitura HTTP está tecnicamente preparada, mas ainda não existe conexão autorizada com uma conta real.

Ainda faltam, separadamente:

1. modelo seguro de credenciais por `SalesChannel`;
2. OAuth/autorização da conta;
3. persistência segura de access token e refresh token;
4. rotação concorrente segura do refresh token;
5. orquestração que liga `SalesChannel` + credencial + client + adapter + ingestão;
6. primeira sincronização controlada de uma conta real.

#### Próxima ação exata

1. auditar os dois arquivos do fetch transport e este checkpoint no MASTER;
2. confirmar novamente 17/17 contratos;
3. proteger implementação + spec + MASTER em um único commit;
4. publicar somente em `feat/marto-ops-integration`;
5. depois definir documentalmente a fronteira de credenciais/OAuth ligada a `SalesChannel`;
6. não conectar conta real antes dessa fronteira estar definida e testada.

Ainda não fazer:

- token real;
- OAuth real;
- migration de credenciais sem desenho prévio;
- refresh automático;
- endpoint público;
- webhook;
- polling;
- sincronização automática;
- alteração da `main`;
- alteração ou commit de `docs/marto-ia/`.

### Definição — credenciais e OAuth por SalesChannel

Esta definição começa somente depois da publicação do `MercadoLivreFetchTransport` em:

`9cfc1be39b2a88839ee70ef48e75813aae22dc7d` — `feat(integrations): adiciona fetch transport Mercado Livre`

Neste ponto, a leitura HTTP está pronta, mas nenhuma conta real do Mercado Livre está autorizada no Marto.

O objetivo desta fronteira é definir como uma conta externa será autorizada, identificada, armazenada e renovada com segurança antes de qualquer chamada real autenticada.

#### Regra arquitetural principal

`SalesChannel` continua representando identidade e configuração operacional do canal.

`SalesChannel` NÃO deve armazenar access token, refresh token, client secret ou qualquer outro segredo OAuth diretamente.

A relação continua:

`Merchant -> SalesChannel -> ExternalOrderReference -> Order`

A credencial será uma responsabilidade separada:

`SalesChannel -> SalesChannelCredential`

A relação planejada é 1:1 entre um `SalesChannel` conectado e sua credencial externa.

O nome `SalesChannelCredential` é conceitual nesta definição. Nenhuma migration ou model Prisma deve ser criado antes da auditoria desta fronteira.

#### Separação entre identidade do canal e segredo

`SalesChannel` mantém:

- `id`;
- `merchantId`;
- `type`;
- `name`;
- `externalAccountId`;
- `status`;
- `lastSyncedAt`;
- timestamps.

`SalesChannelCredential` será responsável somente por material de autorização e estado técnico da autorização.

Nunca usar `SalesChannel.name` para decidir qual conta externa utilizar.

A identidade externa continua baseada em:

`SalesChannel.externalAccountId`

Para Mercado Livre, a identidade retornada pela autorização deve ser compatível com o `user_id` autorizado.

#### Client ID e Client Secret

`client_id`, `client_secret` e configuração de redirect URI pertencem à aplicação Marto registrada no provedor.

Eles NÃO pertencem individualmente a cada `SalesChannel` de vendedor.

Na primeira implementação, esses dados devem vir de configuração segura do backend / ambiente de execução.

Nunca armazenar `client_secret` em:

- frontend;
- localStorage;
- código-fonte;
- Git;
- `SalesChannel`;
- logs;
- metadata de pedido.

#### Material planejado da credencial

A futura entidade de credencial deverá ser capaz de representar, no mínimo:

- `id`;
- `salesChannelId` único;
- access token criptografado;
- refresh token criptografado;
- `tokenType`;
- `scope`;
- `accessTokenExpiresAt`;
- identidade externa retornada pelo provedor;
- versão/geração da credencial;
- versão da chave de criptografia;
- instante da última rotação bem-sucedida;
- estado técnico da credencial;
- timestamps.

Os nomes exatos dos campos Prisma ainda NÃO estão aprovados neste checkpoint.

Primeiro será criado o contrato; depois schema/migration serão implementados e testados separadamente.

#### Criptografia em repouso

Access token e refresh token NÃO podem ser persistidos em texto puro.

A aplicação deverá criptografar os tokens antes da persistência e descriptografá-los somente no backend quando estritamente necessário.

A chave mestra de criptografia NÃO será armazenada na mesma tabela dos tokens.

A chave deverá vir de secret/configuração externa ao banco e ao Git.

A representação persistida precisa permitir rotação futura da chave, portanto deve existir identificação da versão da chave ou mecanismo equivalente.

IV/nonce/tag e ciphertext poderão ser empacotados em um envelope criptográfico, desde que o formato seja autenticado e versionado.

A escolha exata do algoritmo e formato será uma implementação separada.

#### Regra de logs

É proibido registrar em logs:

- access token;
- refresh token;
- authorization code;
- client secret;
- corpo integral de resposta OAuth contendo tokens.

Erros podem registrar somente informações não secretas, como:

- provider;
- `salesChannelId`;
- código de erro OAuth;
- status HTTP;
- timestamp;
- correlation/request id interno.

#### OAuth é separado do MercadoLivreClient de leitura

O atual `MercadoLivreClient` foi desenhado para leitura de recursos do Mercado Livre.

O atual `MercadoLivreHttpTransport` aceita somente `GET`.

Não ampliar esse contrato apenas para encaixar OAuth.

A troca de authorization code e a renovação de token usam um fluxo próprio e deverão ficar em componente separado, por exemplo:

`MercadoLivreOAuthClient`

O nome é conceitual até a implementação.

Fluxo pretendido:

`OAuth orchestration -> MercadoLivreOAuthClient -> POST /oauth/token`

Isso preserva:

`MercadoLivreClient -> MercadoLivreHttpTransport -> MercadoLivreFetchTransport -> recursos de negócio`

#### Requisição de token

A chamada OAuth deverá usar:

`POST https://api.mercadolibre.com/oauth/token`

Os parâmetros sensíveis e de autorização deverão ser enviados no body apropriado, nunca montados como query string.

O cliente OAuth não deve imprimir o body da requisição ou resposta em logs.

#### Authorization Code

No fluxo inicial de autorização:

1. Marto inicia uma intenção de autorização para um merchant/canal;
2. gera `state` imprevisível, de uso único e com expiração;
3. vincula o `state` ao contexto que iniciou a conexão;
4. usa PKCE quando configurado para a aplicação;
5. redireciona o usuário para autorização do Mercado Livre;
6. recebe o callback;
7. valida o `state` antes de trocar qualquer code;
8. usa o authorization code somente uma vez;
9. troca o code por tokens no backend;
10. valida a identidade externa retornada;
11. só depois persiste a conexão.

Authorization code nunca deve chegar ao frontend como segredo reutilizável nem ser persistido como credencial permanente.

#### Primeira conexão versus reconexão

Na primeira conexão, o Marto poderá conhecer o identificador externo somente depois da autorização.

Nesse caso, a identidade retornada pelo provedor deverá ser a origem de `externalAccountId` na criação do `SalesChannel`.

Em uma reconexão de `SalesChannel` existente, a identidade retornada pelo provedor deve corresponder ao `externalAccountId` já associado.

Se houver divergência de identidade, a credencial NÃO deve ser anexada silenciosamente ao canal existente.

Nunca trocar a conta externa de um `SalesChannel` apenas porque uma nova autorização retornou outro usuário.

#### Access token e expires_in

Não hardcodar a duração do access token.

Embora a documentação textual do Mercado Livre atualmente descreva validade de 6 horas, exemplos oficiais podem retornar valores específicos de `expires_in`.

O Marto deverá usar o `expires_in` efetivamente retornado pela resposta OAuth para calcular `accessTokenExpiresAt`.

Regra:

`accessTokenExpiresAt = instante de recebimento + expires_in`

Pode existir uma pequena margem operacional de segurança para evitar usar token no limite da expiração, mas essa margem deverá ser explícita e testada.

#### Refresh token rotativo

No Mercado Livre, refresh token deve ser tratado como token rotativo de uso único.

Depois de uma renovação bem-sucedida:

- o novo access token substitui o anterior;
- o novo refresh token substitui o anterior;
- o refresh token anterior não pode continuar sendo reutilizado;
- a nova geração deve ser persistida como uma unidade.

Nunca manter uma política que tente reutilizar indefinidamente o refresh token anterior.

#### Não renovar em toda chamada

A obtenção de credencial válida deverá verificar `accessTokenExpiresAt`.

Se o access token ainda estiver válido além da margem de segurança, ele deve ser reutilizado.

O refresh não deve acontecer em toda leitura de pedido.

Isso evita chamadas desnecessárias ao endpoint OAuth e reduz risco de corrida na rotação do refresh token.

#### Concorrência — requisito crítico

Como o refresh token é rotativo e de uso único, duas instâncias do Marto NÃO podem renovar a mesma credencial simultaneamente.

O futuro coordenador deverá garantir single-flight/lock por credencial ou `salesChannelId` antes da chamada de refresh.

Esse lock precisa funcionar entre processos/instâncias, não apenas dentro de uma única instância Node.

Fluxo obrigatório:

1. detectar necessidade de refresh;
2. adquirir exclusividade da credencial;
3. reler a credencial após adquirir a exclusividade;
4. se outro processo já renovou, usar a nova geração e NÃO chamar OAuth novamente;
5. se ainda for necessário, usar exatamente o refresh token atual;
6. executar uma única tentativa controlada;
7. persistir access token + refresh token novos como a nova geração;
8. liberar exclusividade.

Um mutex somente em memória NÃO é suficiente para produção com múltiplas instâncias.

A escolha concreta entre lock PostgreSQL, mecanismo transacional, Redis ou equivalente será feita em checkpoint posterior.

#### Janela crítica de rotação

Existe uma condição que precisa ser tratada explicitamente:

o provedor pode aceitar o refresh token e retornar a nova geração, mas a persistência local pode falhar depois da resposta externa.

Nesse cenário, o refresh token antigo pode já estar inutilizado.

Portanto, depois de uma resposta de refresh bem-sucedida:

- persistir a nova geração imediatamente;
- não repetir cegamente o refresh com o token antigo;
- tratar estado de resultado incerto de forma conservadora;
- se a nova geração não puder ser recuperada/persistida com segurança, exigir recuperação/reautorização em vez de criar loop com token antigo.

A implementação deverá ter estado durável de refresh em andamento, geração/versionamento ou mecanismo equivalente suficiente para detectar uma rotação incerta.

#### Estado da credencial

A futura credencial deverá distinguir pelo menos semanticamente:

- autorização utilizável;
- renovação em andamento ou estado equivalente;
- reautorização necessária;
- erro transitório.

Os nomes finais do enum ainda serão definidos antes da migration.

Não usar `SalesChannelStatus.ERROR` como único lugar para representar toda a máquina de estados de OAuth.

O status operacional do canal e o estado técnico da credencial são conceitos relacionados, mas diferentes.

#### Tratamento de invalid_grant

Um `invalid_grant` não deve iniciar loop de refresh.

Quando indicar refresh token inválido, expirado, já utilizado ou autorização revogada, a credencial deverá caminhar para reautorização controlada.

Nunca apagar silenciosamente o histórico da conexão para esconder o erro.

#### Erros transitórios

Erro de rede, 429 ou erro 5xx do OAuth não significa automaticamente que o usuário revogou a autorização.

Esses erros deverão ser classificados separadamente de `invalid_grant`.

Nenhum retry infinito ou agressivo será embutido no cliente OAuth.

Retry/backoff, se necessário, será uma política explícita da camada de orquestração.

#### Uso posterior pelo sincronizador

O futuro sincronizador real não receberá token hardcoded.

Fluxo esperado:

`SalesChannel -> credential provider -> access token válido -> MercadoLivreClient -> adapter -> ingestion`

O `MercadoLivreClient` continuará recebendo o access token necessário para cada operação, mas não será responsável por armazenar ou renovar esse token.

#### externalAccountId

Para Mercado Livre, `SalesChannel.externalAccountId` será a identidade da conta externa utilizada pela integração.

O futuro coordenador poderá usar essa identidade como seller nas operações que exigem seller id, depois de validar a autorização correspondente.

Nenhuma integração deve depender de nome de loja para determinar seller.

#### Escopo da primeira implementação

A primeira implementação de credenciais deverá ser mínima e orientada ao Mercado Livre, mas sem criar arquitetura STORE5-específica.

Ela não deve implementar Shopee, Amazon, Magalu ou Mercado Pago antecipadamente.

O armazenamento pode possuir desenho reaproveitável por `SalesChannel`, enquanto a lógica OAuth permanece específica do provedor.

Mercado Livre e Mercado Pago não devem compartilhar tokens apenas por pertencerem ao mesmo ecossistema empresarial.

#### Contratos que deverão existir antes de conectar conta real

A fase de credenciais/OAuth deverá proteger por testes, no mínimo:

1. `SalesChannel` continua sem tokens em texto puro;
2. credencial possui vínculo único com o canal;
3. access token é criptografado antes da persistência;
4. refresh token é criptografado antes da persistência;
5. tokens descriptografados não aparecem em logs;
6. chave de criptografia não vem do banco da credencial;
7. `client_secret` não é persistido por `SalesChannel`;
8. authorization code é trocado por POST no body;
9. refresh token é enviado por POST no body;
10. query string OAuth não recebe segredos;
11. `state` inválido bloqueia troca do authorization code;
12. `state` expirado bloqueia troca do authorization code;
13. `state` só pode ser consumido uma vez;
14. identidade externa divergente bloqueia associação silenciosa;
15. `expires_in` retornado determina `accessTokenExpiresAt`;
16. access token ainda válido não provoca refresh;
17. access token vencido provoca refresh controlado;
18. refresh bem-sucedido substitui access token e refresh token juntos;
19. geração anterior não continua sendo usada depois da rotação;
20. duas solicitações concorrentes não executam dois refreshes para a mesma geração;
21. após adquirir o lock, a credencial é relida antes do refresh;
22. `invalid_grant` não entra em retry infinito;
23. `invalid_grant` pode exigir reautorização;
24. erro 429/5xx não é confundido automaticamente com revogação;
25. falha de persistência após refresh não permite reutilização cega do token antigo;
26. `MercadoLivreClient` continua sem responsabilidade de renovar token;
27. OAuth permanece separado do `MercadoLivreHttpTransport` GET atual;
28. nenhuma conta real é chamada durante testes unitários.

Esses 28 pontos são contratos arquiteturais planejados, não significam que todos serão implementados em um único arquivo ou um único passo.

#### Ordem de implementação planejada

A implementação será dividida para manter baixo risco:

1. auditar e publicar esta definição documental;
2. definir o modelo Prisma mínimo de credencial e seus estados, ainda sem token real;
3. testar schema/migration;
4. criar serviço criptográfico isolado e testado;
5. criar cliente OAuth isolado e totalmente mockado;
6. criar fluxo de authorization code com `state` e identidade externa;
7. criar coordenador de acesso/refresh com proteção contra concorrência;
8. testar rotação e falhas críticas;
9. somente então configurar credenciais reais da aplicação;
10. fazer primeira autorização controlada;
11. validar identidade da conta;
12. fazer primeira chamada autenticada pequena e controlada;
13. depois ligar essa credencial ao sincronizador de pedidos.

#### Ainda NÃO fazer

- não criar migration neste passo;
- não alterar `schema.prisma` neste passo;
- não criar tabela de credenciais neste passo;
- não colocar token em `.env` para teste improvisado;
- não inserir access token em código;
- não inserir refresh token em código;
- não criar endpoint OAuth ainda;
- não abrir callback público ainda;
- não executar `/oauth/token`;
- não chamar `/users/me`;
- não puxar pedido real;
- não criar polling;
- não criar webhook;
- não alterar `MercadoLivreClient`;
- não alterar `MercadoLivreFetchTransport`;
- não alterar `SalesChannel` ainda;
- não tocar na `main`;
- não tocar em `docs/marto-ia/`.

#### Próxima ação exata

Depois que esta fronteira documental estiver auditada e publicada, o próximo microstep será desenhar o modelo Prisma mínimo de `SalesChannelCredential` e os estados necessários, ainda sem executar migration e sem armazenar qualquer segredo real.

### Definição — modelo Prisma mínimo de SalesChannelCredential

Esta definição acontece depois da publicação da fronteira de credenciais/OAuth em:

`dd29589b83bf7f35c97aad1a599db93cbab933be` — `docs(integrations): define credenciais OAuth Mercado Livre`

Neste checkpoint ainda NÃO será alterado `schema.prisma` e nenhuma migration será criada.

O objetivo é fechar o desenho mínimo do armazenamento antes de transformar o desenho em schema executável.

#### Decisão principal

A credencial será uma entidade 1:1 subordinada a `SalesChannel`:

`SalesChannel -> SalesChannelCredential`

`SalesChannel` continua sendo a identidade operacional do canal.

`SalesChannelCredential` guarda somente estado técnico de autorização e material secreto criptografado.

Não duplicar `merchantId` na credencial.

Não duplicar `SalesChannel.type` na credencial.

Essas informações são obtidas pela relação com `SalesChannel`.

#### Enum proposto

```prisma
enum SalesChannelCredentialStatus {
  ACTIVE
  REFRESHING
  TRANSIENT_ERROR
  ROTATION_UNCERTAIN
  REAUTH_REQUIRED
}
```

#### Semântica dos estados

`ACTIVE`:

- existe uma geração de credencial persistida;
- ela pode ser utilizada diretamente se o access token ainda estiver válido;
- ela pode entrar em refresh controlado quando necessário.

`REFRESHING`:

- uma tentativa exclusiva de rotação está em andamento;
- nenhuma segunda tentativa deve utilizar a mesma geração de refresh token;
- `refreshAttemptId` e `refreshStartedAt` identificam a tentativa.

`TRANSIENT_ERROR`:

- ocorreu falha classificada como recuperável;
- não significa revogação;
- não autoriza retry infinito;
- uma nova tentativa só acontece por política controlada.

`ROTATION_UNCERTAIN`:

- existe dúvida se o provedor já consumiu o refresh token atual;
- inclui falha de persistência depois de resposta OAuth bem-sucedida;
- inclui resultado de rede realmente ambíguo quando não é seguro afirmar que o token não foi consumido;
- o refresh token antigo NÃO pode ser reutilizado cegamente;
- recuperação futura deverá reconciliar o estado ou exigir reautorização.

`REAUTH_REQUIRED`:

- a credencial não pode continuar sendo recuperada automaticamente com segurança;
- autorização OAuth nova é necessária;
- `invalid_grant`, revogação ou rotação irrecuperável podem levar a este estado.

#### Model proposto

```prisma
model SalesChannelCredential {
  id                          String                       @id @default(uuid())
  salesChannelId              String                       @unique
  status                      SalesChannelCredentialStatus @default(ACTIVE)

  accessTokenEncrypted        String
  refreshTokenEncrypted       String
  encryptionKeyVersion        String

  tokenType                   String?
  scope                       String?
  accessTokenExpiresAt        DateTime
  authorizedExternalAccountId String

  tokenGeneration             Int                          @default(1)
  refreshAttemptId            String?
  refreshStartedAt            DateTime?
  lastRotatedAt               DateTime?

  lastErrorCode               String?
  lastErrorAt                 DateTime?

  createdAt                   DateTime                     @default(now())
  updatedAt                   DateTime                     @updatedAt

  salesChannel SalesChannel @relation(fields: [salesChannelId], references: [id], onDelete: Cascade)

  @@index([status])
  @@index([accessTokenExpiresAt])
}
```

E em `SalesChannel` será adicionada somente a relação inversa opcional:

```prisma
credential SalesChannelCredential?
```

#### salesChannelId

`salesChannelId` é `@unique`.

Isso implementa a relação 1:1.

Um mesmo `SalesChannel` não pode possuir duas credenciais OAuth ativas em registros diferentes.

A chave estrangeira usa `onDelete: Cascade` porque a credencial é material subordinado ao canal e não deve sobreviver como segredo órfão depois da remoção do `SalesChannel`.

As restrições já existentes sobre pedidos externos continuam podendo impedir a exclusão do canal em outros pontos do modelo.

#### accessTokenEncrypted e refreshTokenEncrypted

Apesar do nome dos campos, eles NÃO contêm token em texto puro.

Cada valor deverá representar um envelope criptográfico autenticado produzido pelo serviço criptográfico do backend.

O formato interno do envelope ainda será definido no checkpoint do serviço criptográfico.

Ele deverá ser suficiente para transportar os dados necessários à descriptografia autenticada, como nonce/IV, ciphertext e authentication tag ou representação equivalente.

Nunca usar esses campos para salvar temporariamente token puro.

#### encryptionKeyVersion

`encryptionKeyVersion` identifica qual versão da chave externa foi utilizada para proteger a geração armazenada.

A chave propriamente dita NÃO fica no banco.

Esse campo permite futura rotação/recriptografia sem adivinhar qual chave deve abrir o envelope.

Access token e refresh token da mesma geração devem ser persistidos de forma coerente com essa versão.

#### authorizedExternalAccountId

`authorizedExternalAccountId` registra a identidade externa devolvida/confirmada durante a autorização.

Ele existe para validação e auditoria da credencial.

A identidade canônica do canal continua sendo:

`SalesChannel.externalAccountId`

Na criação e reconexão, os dois valores devem ser compatíveis.

O campo da credencial não deve substituir silenciosamente `SalesChannel.externalAccountId`.

Nenhuma operação de pedido deverá escolher seller usando apenas `authorizedExternalAccountId` ignorando o canal.

#### accessTokenExpiresAt

O banco persiste a expiração absoluta.

Ela será calculada a partir do `expires_in` efetivamente recebido pelo OAuth.

Não será persistida uma duração hardcoded do Mercado Livre.

A margem de segurança para refresh antecipado pertence à política do credential provider, não ao schema.

#### tokenGeneration

`tokenGeneration` começa em `1` porque o registro só deve ser criado depois de uma autorização inicial bem-sucedida com uma primeira geração válida.

Cada refresh persistido com sucesso incrementa a geração exatamente uma vez.

O campo auxilia:

- detecção de concorrência;
- compare-and-swap/controle otimista quando aplicável;
- releitura depois de lock;
- diagnóstico sem registrar qualquer segredo.

Iniciar um refresh NÃO incrementa `tokenGeneration`.

A geração só avança quando access token novo + refresh token novo + nova expiração foram persistidos com sucesso.

#### refreshAttemptId e refreshStartedAt

Ao começar uma rotação controlada, a camada de coordenação poderá registrar:

- um `refreshAttemptId` imprevisível;
- `refreshStartedAt`;
- status `REFRESHING`.

Esses campos não substituem o lock distribuído.

Eles fornecem estado durável para diagnóstico e recuperação após crash.

Depois de uma rotação confirmada e persistida:

- `refreshAttemptId` volta a `null`;
- `refreshStartedAt` volta a `null`;
- `lastRotatedAt` recebe o instante da rotação;
- `tokenGeneration` é incrementado;
- status volta a `ACTIVE`.

#### ROTATION_UNCERTAIN

Este estado é deliberado e não deve ser eliminado para simplificar a implementação.

Exemplo crítico:

1. Marto envia refresh token geração 4;
2. Mercado Livre aceita e cria geração 5;
3. Marto recebe ou pode ter recebido a resposta;
4. a persistência da geração 5 falha ou o processo cai;
5. o banco ainda contém material da geração 4.

Nesse cenário não podemos assumir que geração 4 continua válida.

Por isso:

- não repetir automaticamente o refresh antigo;
- preservar evidência da tentativa;
- marcar/interpretar a credencial como rotação incerta;
- reconciliar de forma segura ou exigir reautorização.

#### lastErrorCode e lastErrorAt

Somente código/classificação não secreta do último erro pode ser persistido.

Não haverá `lastErrorBody` nem armazenamento bruto da resposta OAuth.

`lastErrorCode` pode representar valores sanitizados como:

- `invalid_grant`;
- `rate_limited`;
- `provider_unavailable`;
- `network_error`;
- classificações internas equivalentes.

Nunca persistir access token, refresh token, authorization code ou client secret em campo de erro.

#### Campos deliberadamente ausentes

O modelo NÃO terá:

- `merchantId`;
- `provider`;
- `clientId`;
- `clientSecret`;
- authorization code;
- OAuth `state`;
- PKCE verifier;
- token em texto puro;
- metadata genérica para esconder segredos;
- pedido;
- `orderId`;
- seller name;
- STORE5.

`merchantId` e provider são derivados de `SalesChannel`.

`client_id` e `client_secret` pertencem à configuração da aplicação.

`state` e PKCE pertencem a uma futura tentativa temporária de autorização, não à credencial permanente.

#### Criação da primeira credencial

O registro `SalesChannelCredential` não deve ser criado vazio antes da conclusão da troca do authorization code.

Na criação inicial bem-sucedida:

1. validar `state`;
2. trocar authorization code no backend;
3. validar a identidade externa;
4. criptografar access token;
5. criptografar refresh token;
6. calcular `accessTokenExpiresAt`;
7. criar a credencial em `ACTIVE`;
8. iniciar `tokenGeneration = 1`;
9. não persistir authorization code.

#### Reconexão

Se o canal já possuir credencial, uma nova autorização não deve criar uma segunda linha.

A reconexão deverá:

- validar a identidade externa;
- substituir os envelopes criptográficos de maneira controlada;
- reiniciar uma geração coerente segundo a política que será definida na implementação;
- limpar estados de erro que tenham sido resolvidos.

Nenhuma autorização de outra conta externa pode sobrescrever silenciosamente a credencial do canal.

#### Refresh — atualização atômica

Depois de resposta OAuth de refresh confirmadamente bem-sucedida, a persistência da nova geração precisa atualizar como uma unidade lógica:

- `accessTokenEncrypted`;
- `refreshTokenEncrypted`;
- `encryptionKeyVersion`;
- `accessTokenExpiresAt`;
- `tokenType`;
- `scope`;
- `tokenGeneration`;
- `lastRotatedAt`;
- status;
- campos da tentativa.

Nunca persistir o access token novo e deixar o refresh token antigo por falha parcial da aplicação.

#### Estado do SalesChannel

`SalesChannelStatus` e `SalesChannelCredentialStatus` continuam separados.

Exemplos:

- erro OAuth transitório não precisa transformar imediatamente o canal em `SalesChannelStatus.ERROR`;
- `REAUTH_REQUIRED` pode posteriormente refletir em experiência operacional de canal desconectado/erro, por política explícita;
- pausa operacional do canal não significa que a credencial foi revogada.

A sincronização desses dois estados será uma regra de serviço posterior, não uma constraint implícita do banco.

#### Desconexão explícita

Quando futuramente o usuário desconectar uma integração, a política poderá remover a linha de credencial e apagar o material criptografado, mantendo `SalesChannel` como registro operacional/histórico conforme as regras do produto.

Essa política não será implementada neste checkpoint.

#### Índices

`salesChannelId @unique` já fornece o acesso principal 1:1.

`@@index([status])` permite localizar credenciais que exigem ação operacional.

`@@index([accessTokenExpiresAt])` permite futuras rotinas controladas de diagnóstico/manutenção sem varrer a tabela inteira.

Nenhum índice é necessário sobre token criptografado.

#### Invariantes a testar quando o schema for implementado

A próxima implementação deverá provar pelo menos:

1. existe no máximo uma credencial por `SalesChannel`;
2. `SalesChannel` aceita zero ou uma credencial;
3. a credencial não possui `merchantId` duplicado;
4. a credencial não possui `clientSecret`;
5. a credencial não possui token plaintext;
6. `accessTokenEncrypted` é obrigatório;
7. `refreshTokenEncrypted` é obrigatório;
8. `encryptionKeyVersion` é obrigatório;
9. `accessTokenExpiresAt` é obrigatório;
10. `authorizedExternalAccountId` é obrigatório;
11. `tokenGeneration` inicia em 1;
12. status inicia em `ACTIVE`;
13. `REFRESHING` existe no enum;
14. `TRANSIENT_ERROR` existe no enum;
15. `ROTATION_UNCERTAIN` existe no enum;
16. `REAUTH_REQUIRED` existe no enum;
17. relação inversa em `SalesChannel` é opcional;
18. exclusão do canal não deixa credencial órfã;
19. não existe migration contendo segredo real;
20. Prisma valida e gera client com o novo modelo.

Esses são contratos de schema, não contratos de OAuth HTTP ainda.

#### Próxima sequência

Depois de auditar e publicar esta definição:

1. aplicar somente o enum, model e relação no `schema.prisma`;
2. executar `prisma format`;
3. validar o schema;
4. gerar/inspecionar migration sem qualquer dado real;
5. revisar SQL gerado;
6. executar testes/build necessários;
7. documentar o resultado;
8. somente depois publicar o checkpoint de schema.

O serviço criptográfico virá depois desse checkpoint de banco.

#### Ainda NÃO fazer

- não alterar `schema.prisma` neste passo;
- não criar migration neste passo;
- não executar migration neste passo;
- não criar serviço criptográfico ainda;
- não criar `MercadoLivreOAuthClient` ainda;
- não criar endpoint OAuth;
- não criar callback;
- não criar tabela de OAuth state ainda;
- não configurar `client_secret`;
- não usar access token real;
- não usar refresh token real;
- não conectar conta;
- não chamar Mercado Livre;
- não alterar `MercadoLivreClient`;
- não alterar `MercadoLivreFetchTransport`;
- não tocar na `main`;
- não tocar em `docs/marto-ia/`.

#### Próxima ação exata

Auditar esta definição do modelo mínimo, confirmar que somente o MASTER mudou e proteger o desenho documental antes de alterar uma única linha do Prisma.

---

### Checkpoint — implementação Prisma de SalesChannelCredential

O desenho documental de `SalesChannelCredential`, publicado anteriormente no commit:

`4024e882652c01eb18efbf3b94a77392e1e7dc99` — `docs(integrations): define modelo de credencial SalesChannel`

foi transformado em schema Prisma e migration auditada.

Este checkpoint implementa somente a persistência estrutural da credencial.

Ainda NÃO implementa criptografia, OAuth HTTP, authorization code, refresh, callback, conexão de conta real ou sincronização autenticada.

#### Schema implementado

Foram adicionados:

- `SalesChannelCredentialStatus`;
- `SalesChannelCredential`;
- relação inversa opcional `SalesChannel.credential`.

Estados persistidos:

- `ACTIVE`;
- `REFRESHING`;
- `TRANSIENT_ERROR`;
- `ROTATION_UNCERTAIN`;
- `REAUTH_REQUIRED`.

A relação é 1:1 por:

`SalesChannelCredential.salesChannelId @unique`

A credencial permanece subordinada a `SalesChannel` e usa:

`onDelete: Cascade`

Não foram adicionados à credencial:

- `merchantId`;
- `clientId`;
- `clientSecret`;
- authorization code;
- OAuth state;
- PKCE verifier;
- token plaintext;
- `orderId`;
- qualquer regra específica de STORE5.

Os campos de token existentes no schema são somente:

- `accessTokenEncrypted`;
- `refreshTokenEncrypted`.

Nenhum token real ou segredo real foi utilizado nesta implementação.

#### Diff do schema

O diff final auditado do `schema.prisma` contém:

- `40` linhas adicionadas;
- `0` linhas removidas;
- `31` linhas funcionais;
- `9` linhas vazias de organização.

Blob auditado do schema:

`05512acbab91243fe21bbe95ac488cee90e5a3db`

Nenhuma alteração antiga ou cosmética do restante do schema foi misturada neste checkpoint.

#### Prisma format

O `prisma format` foi testado inicialmente em cópia temporária do schema.

Foi identificado que o formatter atual normalizaria conteúdo preexistente fora do escopo desta implementação.

A auditoria da cópia formatada confirmou:

- mesmos `50` models;
- mesmos `40` enums antes desta implementação;
- `0` deltas de tokens significativos;
- alteração não semântica de formatação preexistente.

Por esse motivo, `prisma format` NÃO foi executado sobre o arquivo real.

A implementação foi mantida cirúrgica e o schema real foi validado com `prisma validate`.

Isso evita misturar uma reforma cosmética global com a criação de `SalesChannelCredential`.

#### Migration

Migration criada:

`20261031135015_add_sales_channel_credential`

Arquivo:

`packages/db/prisma/migrations/20261031135015_add_sales_channel_credential/migration.sql`

O SQL foi gerado por comparação direta entre:

`schema do HEAD -> schema novo auditado`

usando `prisma migrate diff` com:

- `--from-schema-datamodel`;
- `--to-schema-datamodel`;
- `--script`.

Esse método foi utilizado deliberadamente para inspecionar o SQL sem executar `migrate dev`, sem shadow database para essa geração e sem aplicar qualquer alteração ao banco.

O SQL final possui:

- `38` linhas;
- `1562` bytes;
- SHA-256 `c206a757c352f2e0c93ed2ef50f01b19460363e3a9b43d53c2aca2090fcbe32a`.

Operações estruturais auditadas:

- `1 CREATE TYPE`;
- `1 CREATE TABLE`;
- `1 CREATE UNIQUE INDEX`;
- `2 CREATE INDEX`;
- `1 ALTER TABLE`, somente na nova `SalesChannelCredential`, para adicionar a foreign key.

Foreign key:

`SalesChannelCredential.salesChannelId -> SalesChannel.id`

Ações referenciais geradas:

- `ON DELETE CASCADE`;
- `ON UPDATE CASCADE`.

O SQL não contém:

- `DROP`;
- DML de `UPDATE`;
- `INSERT`;
- `DELETE`;
- `TRUNCATE`;
- alteração estrutural em tabelas existentes.

A migration materializada foi comparada byte a byte com o SQL regenerado pelo Prisma e é idêntica ao preview aprovado.

#### Validações executadas

Foram concluídas com sucesso:

- `prisma validate`;
- geração do Prisma Client;
- build completo da API NestJS;
- suíte completa de testes da API;
- `git diff --check`;
- auditoria do diff do schema;
- auditoria estrutural do SQL;
- regeneração do SQL com hash idêntico;
- comparação byte a byte entre preview e `migration.sql`.

A geração do Prisma Client não criou alteração tracked adicional.

O build e os testes também não produziram alteração tracked ou untracked inesperada.

#### Estado do banco

A migration existe no repositório local, porém ainda NÃO foi aplicada.

Até este checkpoint não foi executado:

- `prisma migrate dev`;
- `prisma migrate deploy`;
- `prisma db execute`;
- SQL manual.

Portanto:

> O banco continua intocado por esta migration.

Esse estado é deliberado: schema e SQL foram validados antes de qualquer escrita no PostgreSQL.

#### Arquivos deste checkpoint técnico

- `packages/db/prisma/schema.prisma`;
- `packages/db/prisma/migrations/20261031135015_add_sales_channel_credential/migration.sql`;
- `docs/marto-ops/INTEGRATION_MASTER.md`.

`docs/marto-ia/` continua explicitamente fora do Git.

#### Limite desta implementação

Este checkpoint prova somente que o banco possui um desenho válido para armazenar futuramente credenciais criptografadas por `SalesChannel`.

Ele ainda NÃO prova:

- implementação do envelope criptográfico;
- armazenamento real criptografado;
- gestão da chave externa;
- troca de authorization code;
- OAuth state;
- PKCE;
- refresh token rotation;
- lock distribuído;
- tratamento real de `invalid_grant`;
- reconexão;
- chamada autenticada ao Mercado Livre.

Esses itens pertencem aos próximos checkpoints e não devem ser inferidos apenas porque o modelo Prisma agora existe.

#### Próxima ação exata

Auditar este checkpoint documental junto com o schema e a migration.

Depois da auditoria, publicar o checkpoint de schema/migration no Git.

Somente depois desse checkpoint publicado iniciar o serviço criptográfico isolado e seus testes.

---

### Checkpoint — serviço criptográfico de credenciais

Depois da publicação do modelo Prisma de `SalesChannelCredential` no commit:

`727bbf31355be3c7647982eb7f008a120be27cbb` — `feat(db): adiciona credencial de SalesChannel`

foi implementado e testado o serviço criptográfico isolado responsável por proteger valores secretos que futuramente poderão ser persistidos nos campos criptografados da credencial.

Este checkpoint NÃO integra o serviço ao Prisma e NÃO utiliza credencial real.

#### Arquivos

- `apps/api/src/modules/integrations/credentials/sales-channel-credential-crypto.service.ts`;
- `apps/api/src/modules/integrations/credentials/sales-channel-credential-crypto.service.spec.ts`.

O serviço foi colocado em `integrations/credentials` e deliberadamente não dentro da pasta do Mercado Livre.

Motivo: proteção criptográfica de credenciais é infraestrutura genérica de `SalesChannel`, e não regra específica de um marketplace.

#### Algoritmo

A implementação utiliza exclusivamente o módulo nativo:

`node:crypto`

Algoritmo:

`AES-256-GCM`

Parâmetros fixados:

- chave de `32` bytes;
- nonce aleatório de `12` bytes por criptografia;
- authentication tag de `16` bytes;
- authenticated additional data (AAD) fixa para separar o contexto criptográfico do Marto.

Nenhuma dependência criptográfica externa foi adicionada.

#### Envelope

Formato persistível atual:

`v1.<nonce>.<ciphertext>.<tag>`

Os três segmentos binários são codificados em Base64URL.

O envelope contém:

- versão do formato;
- nonce;
- ciphertext;
- authentication tag.

O envelope NÃO contém a chave de criptografia.

O envelope também NÃO contém `keyVersion`.

A versão da chave permanece separada porque o modelo Prisma já possui:

`SalesChannelCredential.encryptionKeyVersion`

Isso permite localizar externamente a chave correta sem misturar identidade da chave com o ciphertext.

#### Keyring

O serviço não lê variável de ambiente diretamente.

Ele recebe uma abstração:

`SalesChannelCredentialKeyring`

com duas responsabilidades:

- fornecer a chave atual para novas criptografias;
- resolver uma chave anterior por versão para leitura de valores antigos.

Essa separação permite rotação de chave sem reescrever o núcleo criptográfico.

O serviço criptográfico NÃO conhece:

- `ConfigService`;
- `process.env`;
- Prisma;
- banco;
- Mercado Livre;
- OAuth;
- HTTP;
- merchant;
- STORE5.

A implementação concreta do keyring/configuração externa será um checkpoint posterior.

#### Rotação de chave

Uma nova criptografia sempre usa a chave indicada por `keyring.current()`.

A descriptografia recebe separadamente:

- `encryptedValue`;
- `keyVersion`.

Assim, depois de trocar a chave atual, dados criptografados com uma versão anterior continuam legíveis enquanto essa versão permanecer disponível no keyring.

A auditoria confirmou leitura de valor produzido com `key-v1` mesmo quando `key-v2` passou a ser a chave corrente.

Isso é rotação de chave de criptografia do Marto e não deve ser confundido com rotação de refresh token OAuth.

#### Autenticação e adulteração

AES-GCM autentica o conteúdo do envelope.

Os testes provaram rejeição de adulteração em:

- ciphertext;
- nonce;
- authentication tag.

Também foram rejeitados:

- versão de envelope desconhecida;
- envelope malformado;
- nonce vazio;
- ciphertext vazio;
- authentication tag vazia;
- chave incorreta para a mesma versão;
- chave com tamanho diferente de 32 bytes.

O mesmo plaintext criptografado duas vezes produz envelopes diferentes porque um nonce novo é gerado para cada operação.

#### Erros sanitizados

Os erros públicos do serviço são deliberadamente curtos e não incluem material secreto.

Contratos atuais:

- `credential_plaintext_required`;
- `credential_encryption_key_not_found`;
- `credential_encryption_key_invalid`;
- `credential_decryption_failed`.

Falhas de autenticação ou parsing não retornam plaintext, chave, ciphertext original ou erro interno bruto do OpenSSL/Node.

Também não existe logging dentro do serviço.

#### Contratos testados

O primeiro ciclo RED definiu 12 contratos antes da implementação.

Depois do GREEN, a auditoria adversarial adicionou mais 4 contratos explícitos sem alterar uma única linha da implementação.

Resultado final focado:

`16/16 contratos PASS`

Entre os contratos comprovados estão:

1. encrypt/decrypt preserva valor opaco;
2. versão da chave utilizada é retornada separadamente;
3. envelope é `v1` e não contém plaintext;
4. mesmo plaintext gera envelopes diferentes;
5. chave antiga continua resolvível depois de rotação;
6. versão de chave inexistente falha de forma sanitizada;
7. ciphertext adulterado é rejeitado;
8. chave incorreta é rejeitada;
9. envelope malformado é rejeitado;
10. plaintext vazio é rejeitado;
11. chave deve ter exatamente 32 bytes;
12. erro de autenticação não vaza token ou chave;
13. nonce adulterado é rejeitado;
14. authentication tag adulterada é rejeitada;
15. versão de envelope desconhecida é rejeitada;
16. segmentos vazios são rejeitados.

#### Evidência por hash

Spec final após auditoria adversarial:

`e74512ac8255b688b93415d912736fe5cf743e88726f4359090f3f15539f26be`

Implementação:

`454b858ed18fd19751a255543512e7e869c282bb386468daff1b9ebb18d95b1c`

A implementação permaneceu byte-idêntica durante toda a auditoria adversarial.

Ou seja, os quatro novos testes não exigiram enfraquecimento, remendo ou alteração posterior do algoritmo.

#### Validações

Concluídas com sucesso:

- 16/16 testes focados do serviço criptográfico;
- suíte completa de testes da API;
- build completo da API NestJS;
- auditoria estática da fronteira;
- auditoria de ausência de logging de segredo;
- auditoria de ausência de dependência nova.

#### Estado de segurança neste checkpoint

Ainda NÃO existe:

- chave real de produção;
- access token real;
- refresh token real;
- client secret real;
- `.env` novo para criptografia;
- `ConfigService` conectado ao serviço;
- keyring concreto de ambiente;
- leitura ou escrita de `SalesChannelCredential` no Prisma;
- endpoint OAuth;
- callback OAuth;
- authorization code;
- state OAuth;
- PKCE;
- refresh automático;
- chamada autenticada ao Mercado Livre.

Nenhum banco foi acessado por este serviço.

A migration de `SalesChannelCredential` continua não aplicada neste checkpoint.

#### Fronteira seguinte

O próximo passo depois de publicar este checkpoint é definir e testar como as chaves criptográficas externas serão fornecidas ao serviço.

Essa próxima camada deverá resolver configuração/keyring sem colocar chave no banco, sem colocar segredo no Git e sem acoplar o núcleo criptográfico ao Mercado Livre.

Ainda não será necessário conectar conta real ou executar OAuth apenas para definir essa fronteira.

---

### Fronteira — keyring externo de credenciais

O serviço criptográfico de `SalesChannelCredential` foi publicado no commit:

`8464517b6e22d8f5683e5fb83d9cf51f2d0a81ab` — `feat(integrations): adiciona criptografia de credenciais`

Esse serviço já define a abstração:

`SalesChannelCredentialKeyring`

com as operações:

- `current()` para obter a chave ativa usada em novas criptografias;
- `resolve(version)` para recuperar uma chave específica usada em dados antigos.

Este checkpoint fixa como a implementação concreta desse keyring deverá receber configuração externa.

Nenhuma chave real é criada ou configurada neste checkpoint.

#### Princípio

Chaves criptográficas são configuração operacional secreta e não dado de domínio.

Portanto, material de chave NÃO deverá ser armazenado em:

- PostgreSQL;
- Prisma;
- `SalesChannelCredential`;
- Git;
- código-fonte;
- documentação;
- logs.

O banco guarda apenas:

`encryptionKeyVersion`

A chave correspondente permanece fora do banco.

#### Variáveis de configuração previstas

A futura camada de wiring utilizará dois nomes de configuração:

`MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`

e:

`MARTO_CREDENTIAL_ENCRYPTION_KEYS`

`MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION` contém somente o identificador da chave atualmente ativa.

Esse identificador não é material criptográfico.

`MARTO_CREDENTIAL_ENCRYPTION_KEYS` contém um objeto JSON com o keyring.

Estrutura conceitual:

`{"key-v1":"<base64>","key-v2":"<base64>"}`

Os valores reais representados por `<base64>` nunca devem ser colocados neste documento, em `.env.example` ou no Git.

#### Codificação das chaves

Cada chave será representada externamente como Base64 canônico.

Depois da decodificação, o material deve possuir exatamente:

`32 bytes`

porque o serviço utiliza AES-256-GCM.

O parser não poderá aceitar silenciosamente:

- string vazia;
- chave menor que 32 bytes;
- chave maior que 32 bytes;
- Base64 malformado;
- representação Base64 não canônica;
- valor não textual.

#### Implementação planejada

A implementação concreta será:

`SalesChannelCredentialConfigKeyring`

Ela implementará:

`SalesChannelCredentialKeyring`

O núcleo do keyring continuará sem acessar `process.env` diretamente.

A classe receberá um snapshot de configuração contendo conceitualmente:

- `currentKeyVersion`;
- `keys` serializadas.

A responsabilidade de ler `ConfigService` ficará na futura camada de wiring do NestJS.

Assim, o fluxo pretendido será:

`ConfigService -> wiring/factory -> SalesChannelCredentialConfigKeyring -> SalesChannelCredentialCryptoService`

O `SalesChannelCredentialCryptoService` continuará sem conhecer `ConfigService`.

#### Validação no startup

O keyring deverá falhar cedo durante construção/configuração se o estado for inválido.

Será obrigatório validar:

1. versão corrente presente e não vazia;
2. JSON do keyring presente e válido;
3. raiz JSON como objeto simples;
4. pelo menos uma chave cadastrada;
5. versões de chave não vazias;
6. valores de chave como string;
7. Base64 canônico;
8. cada chave decodificada com exatamente 32 bytes;
9. a versão corrente existente dentro do keyring.

Nenhum fallback automático para outra versão será permitido.

Nenhuma chave será gerada automaticamente quando a configuração estiver ausente.

Configuração inválida deve impedir o uso do serviço em vez de produzir criptografia com estado imprevisível.

#### Erros sanitizados

Erros de configuração não devem incluir material secreto.

Contratos previstos:

- `credential_keyring_config_invalid`;
- `credential_keyring_current_key_not_found`.

`credential_keyring_config_invalid` cobrirá configuração ausente, JSON inválido, formato inválido ou material de chave inválido.

`credential_keyring_current_key_not_found` será usado quando uma versão corrente válida for declarada, porém não existir no conjunto de chaves.

Nenhum erro deve incorporar:

- conteúdo de `MARTO_CREDENTIAL_ENCRYPTION_KEYS`;
- chave Base64;
- Buffer decodificado;
- token;
- segredo OAuth.

#### Imutabilidade

O keyring será carregado como snapshot no bootstrap da aplicação.

Não haverá hot reload de chave dentro do mesmo processo neste checkpoint.

`current()` e `resolve()` deverão devolver cópias do Buffer armazenado, evitando que um consumidor externo altere o material mantido internamente.

Alterar um Buffer retornado pelo keyring não poderá modificar chamadas futuras.

#### Resolução

`current()` deverá retornar:

- versão corrente;
- cópia da chave corrente.

`resolve(version)` deverá:

- retornar uma cópia da chave quando a versão existir;
- retornar `undefined` quando a versão for desconhecida.

A ausência de uma versão histórica será convertida pelo serviço criptográfico em:

`credential_encryption_key_not_found`

#### Rotação

A rotação planejada será explícita.

Procedimento operacional conceitual:

1. adicionar a nova chave ao keyring externo;
2. manter as chaves antigas disponíveis;
3. alterar `MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION` para a nova versão;
4. reiniciar/reimplantar a aplicação;
5. novas criptografias passam a utilizar a nova versão;
6. dados antigos continuam descriptografáveis pelas versões anteriores.

Uma chave antiga não poderá ser removida enquanto existirem registros cujo `encryptionKeyVersion` dependa dela.

Recriptografia em massa e aposentadoria segura de versões antigas são assuntos posteriores.

#### Separação de responsabilidades

O keyring não realizará:

- criptografia;
- descriptografia;
- persistência Prisma;
- leitura de `SalesChannelCredential`;
- escrita de `SalesChannelCredential`;
- OAuth;
- refresh de token;
- HTTP;
- chamadas ao Mercado Livre;
- geração de chaves;
- rotação automática;
- logging de material secreto.

Sua única responsabilidade será transformar uma configuração externa validada em material de chave versionado para o serviço criptográfico.

#### ConfigService

`@nestjs/config` já existe na API e `ConfigModule` já é global.

Mesmo assim, o parser/keyring não será acoplado diretamente ao NestJS.

A futura composição poderá utilizar `ConfigService` em uma factory/provider fina para obter os dois valores e construir o keyring.

Isso mantém o componente criptográfico testável sem Nest, sem `.env` e sem processo real.

#### `.env.example`

Quando o wiring for implementado, `.env.example` poderá receber somente os nomes:

`MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION=`

`MARTO_CREDENTIAL_ENCRYPTION_KEYS=`

Nenhuma chave de exemplo semelhante a uma chave real será necessária.

Nenhum `.env` real será criado ou alterado automaticamente.

#### Testes obrigatórios antes de implementação ser aceita

O RED/GREEN do keyring deverá cobrir no mínimo:

1. chave corrente válida;
2. resolução de chave histórica;
3. versão desconhecida retorna `undefined`;
4. rotação muda somente a chave corrente;
5. chave antiga permanece resolvível;
6. configuração ausente é rejeitada;
7. JSON inválido é rejeitado;
8. array JSON é rejeitado;
9. objeto vazio é rejeitado;
10. versão corrente ausente é rejeitada;
11. versão corrente não existente é rejeitada;
12. chave Base64 inválida é rejeitada;
13. chave com tamanho diferente de 32 bytes é rejeitada;
14. material secreto não aparece em erros;
15. Buffer retornado por `current()` não permite mutação interna;
16. Buffer retornado por `resolve()` não permite mutação interna.

#### Estado deste checkpoint

Ainda NÃO existe:

- `SalesChannelCredentialConfigKeyring`;
- provider Nest para o keyring;
- uso de `ConfigService` para chaves;
- variáveis de criptografia em `.env.example`;
- chave real;
- `.env` real de criptografia;
- integração Prisma do serviço criptográfico;
- OAuth;
- access token real;
- refresh token real;
- client secret real.

Nenhum banco será acessado para definir ou testar esse keyring.

#### Próximo passo

Depois de publicar esta fronteira, o próximo checkpoint será RED/GREEN de `SalesChannelCredentialConfigKeyring` como componente puro.

Primeiro serão criados os contratos de teste.

Somente depois será escrita a implementação.

O wiring NestJS com `ConfigService` continuará separado para um passo posterior.

---

### Checkpoint — keyring externo de credenciais

A fronteira do keyring externo foi publicada no commit:

`2d0681098471f05411ee13cd468e44081e072dae` — `docs(integrations): define keyring externo de credenciais`

Depois dessa fronteira foi executado RED/GREEN e auditoria adversarial do componente puro:

`SalesChannelCredentialConfigKeyring`

Arquivos:

- `apps/api/src/modules/integrations/credentials/sales-channel-credential-config.keyring.ts`;
- `apps/api/src/modules/integrations/credentials/sales-channel-credential-config.keyring.spec.ts`.

O componente implementa a interface já definida pelo núcleo criptográfico:

`SalesChannelCredentialKeyring`

e permanece separado de NestJS, ambiente, banco e marketplace.

#### Entrada

O construtor recebe somente um snapshot explícito:

- `currentKeyVersion`;
- `serializedKeys`.

Nenhuma leitura de `process.env` é feita pelo keyring.

Nenhum `ConfigService` é injetado no keyring.

Essa separação preserva a arquitetura definida anteriormente:

`ConfigService -> wiring/factory -> SalesChannelCredentialConfigKeyring -> SalesChannelCredentialCryptoService`

A camada `ConfigService -> wiring/factory` ainda NÃO foi implementada.

#### Parsing do keyring

`serializedKeys` deve ser um JSON válido cuja raiz seja um objeto.

O parser rejeita:

- configuração ausente;
- string vazia;
- JSON inválido;
- `null`;
- string JSON como raiz;
- número JSON como raiz;
- boolean JSON como raiz;
- array JSON;
- objeto vazio.

Cada entrada representa:

`versão -> chave codificada`

A versão cadastrada deve ser string de nome não vazio e não pode possuir whitespace adicional no início ou no fim.

O valor da chave deve ser uma string.

#### Base64 canônico

O material externo aceito é Base64 padrão canônico.

O parser valida estrutura e depois exige que:

`decoded.toString('base64') === value`

Isso impede aceitar representações alternativas do mesmo material.

São rejeitados explicitamente:

- Base64 sem padding quando o padding é necessário;
- Base64 com whitespace;
- Base64URL no lugar de Base64 padrão;
- caracteres fora do alfabeto esperado;
- material não textual.

Depois da decodificação, cada chave deve possuir exatamente:

`32 bytes`

compatíveis com AES-256.

Chaves de 31 ou 33 bytes são rejeitadas.

#### Versão corrente

`currentKeyVersion` é obrigatória.

São rejeitados:

- valor ausente;
- string vazia;
- somente whitespace;
- valor com whitespace adicional no início ou fim.

Além disso, a versão corrente declarada precisa existir no keyring carregado.

Se a configuração estrutural é inválida, o erro é:

`credential_keyring_config_invalid`

Se a versão corrente foi declarada corretamente, porém não existe no conjunto carregado, o erro é:

`credential_keyring_current_key_not_found`

#### current()

`current()` retorna:

- a versão corrente;
- uma cópia do Buffer da chave correspondente.

O Buffer interno nunca é devolvido diretamente.

Modificar o Buffer recebido pelo consumidor não altera o material mantido pelo keyring.

#### resolve(version)

`resolve(version)` retorna uma cópia do Buffer da versão solicitada quando ela existe.

Quando a versão é desconhecida retorna:

`undefined`

Isso permite que o `SalesChannelCredentialCryptoService` preserve sua própria semântica:

`credential_encryption_key_not_found`

#### Rotação por snapshot

O keyring é imutável como snapshot de bootstrap.

A rotação não muta uma instância existente.

Uma nova instância pode receber o mesmo conjunto de chaves com outra `currentKeyVersion`.

Nesse cenário:

- `current()` passa a usar a nova versão;
- versões antigas continuam disponíveis em `resolve()`;
- nenhuma chave histórica é removida automaticamente.

Isso confirma o modelo operacional previsto para implantação/restart controlado.

#### Erros sanitizados

Os testes verificam que material inválido enviado na configuração não aparece na mensagem de erro.

O keyring não inclui em erros:

- chave Base64;
- conteúdo completo de `serializedKeys`;
- Buffer decodificado;
- token;
- segredo OAuth.

#### RED

Antes da implementação foram definidos 16 contratos.

O RED foi confirmado com:

- `1` suite falhando;
- `16/16` testes falhando;
- motivo esperado: módulo `./sales-channel-credential-config.keyring` ainda inexistente.

Nenhuma implementação existia naquele momento.

#### GREEN

Depois da implementação mínima:

`16/16 contratos focados PASS`

e:

`API build PASS`

A spec RED permaneceu byte-idêntica durante esse primeiro GREEN.

#### Auditoria adversarial

Depois do GREEN foram adicionados mais 5 contratos sem alterar a implementação.

Os novos casos verificaram:

17. raiz JSON `null` ou primitiva rejeitada;
18. valor de chave não textual rejeitado;
19. versão cadastrada com whitespace rejeitada;
20. Base64 contendo whitespace rejeitado;
21. Base64URL rejeitado quando Base64 padrão canônico é exigido.

Resultado final:

`21/21 contratos focados PASS`

Também foram concluídos com sucesso:

- suíte completa de testes da API;
- build completo da API;
- auditoria estática de fronteiras.

A implementação permaneceu byte-idêntica durante toda a auditoria adversarial.

O serviço AES também permaneceu byte-idêntico.

#### Evidência por hash

Spec final após auditoria adversarial:

`d0b0a24d741e4aee5598d2876a80e29e1a2adaa2d93fe1478468ab6c852b885d`

Git blob da spec:

`9c6e571616668332b96872992a1fe49b30daeb4a`

Implementação:

`a55e37f19860241894a4d4c15b744b0bc10ac9f57b835abf27a4dd045d596d5c`

Git blob da implementação:

`d8edf2a5b24177ed9391f6d76dc166cc614a4829`

Serviço AES preservado:

`454b858ed18fd19751a255543512e7e869c282bb386468daff1b9ebb18d95b1c`

#### Fronteira comprovada

`SalesChannelCredentialConfigKeyring` NÃO utiliza:

- `ConfigService`;
- `process.env`;
- `@nestjs/config`;
- Prisma;
- banco;
- Mercado Livre;
- OAuth;
- HTTP;
- `fetch`;
- `axios`;
- logging;
- operações criptográficas AES.

Criptografia e descriptografia continuam exclusivamente sob responsabilidade de:

`SalesChannelCredentialCryptoService`

#### Estado deste checkpoint

Ainda NÃO existe:

- provider/factory NestJS para composição do keyring;
- leitura real de `MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`;
- leitura real de `MARTO_CREDENTIAL_ENCRYPTION_KEYS`;
- alteração de `.env.example`;
- alteração de `.env` real;
- chave criptográfica real;
- integração Prisma com `SalesChannelCredential`;
- OAuth;
- access token real;
- refresh token real;
- client secret real;
- refresh automático.

Nenhum banco foi acessado neste checkpoint.

A migration de `SalesChannelCredential` continua não aplicada.

#### Próxima fronteira

Depois da publicação deste checkpoint, o próximo passo deve ser projetar a composição NestJS que lê configuração externa e constrói o keyring.

Essa camada deverá ser fina e testável, sem deslocar parsing ou validação para `ConfigService`.

O núcleo criptográfico e o ConfigKeyring devem continuar independentes de OAuth e Prisma.

---

### Fronteira — composição NestJS do keyring de credenciais

O keyring externo de credenciais foi publicado no commit:

`69f49f4e49e839014d1054924819cdb1eb10dd66` — `feat(integrations): adiciona keyring externo de credenciais`

A próxima fronteira é conectar configuração NestJS ao keyring sem contaminar os componentes puros com dependências de framework.

#### Estado atual da API

O `AppModule` já possui:

`ConfigModule.forRoot({ isGlobal: true })`

Portanto `ConfigService` já pertence à infraestrutura disponível da aplicação.

O núcleo de credenciais continua deliberadamente independente do NestJS:

- `SalesChannelCredentialConfigKeyring` não usa `ConfigService`;
- `SalesChannelCredentialConfigKeyring` não usa `process.env`;
- `SalesChannelCredentialCryptoService` não possui `@Injectable()`;
- `SalesChannelCredentialCryptoService` não usa `ConfigService`;
- nenhum dos dois componentes deve receber decorators Nest.

Essa separação deve permanecer.

#### Módulo planejado

A composição será encapsulada em:

`SalesChannelCredentialModule`

Arquivo planejado:

`apps/api/src/modules/integrations/credentials/sales-channel-credential.module.ts`

O módulo será responsável somente por composição de dependências.

Não possuirá controller.

Não possuirá endpoint.

Não possuirá regra OAuth.

Não possuirá acesso Prisma.

#### Token de injeção

`SalesChannelCredentialKeyring` é uma interface TypeScript e não existe em runtime.

Portanto o NestJS não deverá tentar injetar essa interface diretamente.

Será criado um token explícito:

`SALES_CHANNEL_CREDENTIAL_KEYRING`

O token deverá ser um `Symbol`, evitando colisão acidental com strings de outros módulos.

Arquivo planejado:

`apps/api/src/modules/integrations/credentials/sales-channel-credential.tokens.ts`

O token não contém segredo e não representa uma chave criptográfica.

#### Provider do keyring

O keyring será criado por factory provider.

Fluxo:

`ConfigService -> factory provider -> SalesChannelCredentialConfigKeyring`

A factory lerá exclusivamente:

`MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`

e:

`MARTO_CREDENTIAL_ENCRYPTION_KEYS`

A factory passará os valores crus ao construtor já testado de `SalesChannelCredentialConfigKeyring`.

A factory NÃO deverá duplicar parsing ou validação.

Em especial, ela não deverá:

- fazer `JSON.parse`;
- decodificar Base64;
- validar tamanho da chave;
- escolher fallback;
- gerar chave;
- normalizar whitespace.

Toda essa responsabilidade continua no `SalesChannelCredentialConfigKeyring`.

#### Leitura com ConfigService

A factory deverá utilizar `ConfigService.get<string>()` para obter os dois valores.

Não será usado fallback.

Não será usado valor default.

Não será usado acesso direto a `process.env`.

Também não será necessário usar `getOrThrow()` nessa camada.

Motivo: ausência ou invalidade deve continuar chegando ao `SalesChannelCredentialConfigKeyring`, que já possui os erros sanitizados e estáveis:

- `credential_keyring_config_invalid`;
- `credential_keyring_current_key_not_found`.

Assim evitamos introduzir uma segunda semântica de erro para a mesma configuração.

#### Provider do serviço criptográfico

`SalesChannelCredentialCryptoService` também permanecerá uma classe pura, sem decorator Nest.

O NestJS deverá construí-lo por factory provider:

`SALES_CHANNEL_CREDENTIAL_KEYRING -> factory provider -> SalesChannelCredentialCryptoService`

A factory receberá o keyring pelo token `SALES_CHANNEL_CREDENTIAL_KEYRING` e executará somente:

`new SalesChannelCredentialCryptoService(keyring)`

Nenhuma chave deverá ser extraída ou manipulada nessa factory.

#### Providers planejados

Conceitualmente o módulo terá dois providers:

1. `SALES_CHANNEL_CREDENTIAL_KEYRING`;
2. `SalesChannelCredentialCryptoService`.

O primeiro será produzido a partir de `ConfigService`.

O segundo será produzido a partir do primeiro.

#### Exports planejados

O módulo exportará:

- `SALES_CHANNEL_CREDENTIAL_KEYRING`;
- `SalesChannelCredentialCryptoService`.

Isso permitirá que futuros módulos consumidores escolham a abstração adequada.

Nenhum consumidor deverá conhecer o JSON do keyring.

Nenhum consumidor deverá receber `ConfigService` apenas para obter chave criptográfica.

#### Não será @Global

`SalesChannelCredentialModule` NÃO será marcado com `@Global()`.

O acesso a credenciais deve ser explícito por import de módulo.

Isso evita tornar infraestrutura sensível disponível implicitamente em toda a aplicação.

#### AppModule ainda não será alterado

`SalesChannelCredentialModule` NÃO será importado no `AppModule` neste checkpoint de implementação.

Essa decisão é intencional.

O keyring possui validação fail-fast.

Se o módulo fosse ativado agora no grafo raiz, qualquer ambiente que ainda não possui configuração criptográfica passaria a falhar no bootstrap mesmo sem utilizar integrações autenticadas.

A ativação deverá acontecer somente quando existir o primeiro fluxo que realmente dependa de credenciais externas.

O candidato natural será o futuro módulo de integração autenticada/OAuth do marketplace.

Nesse momento o módulo consumidor importará explicitamente `SalesChannelCredentialModule`.

#### ConfigModule

O módulo de credenciais poderá declarar `ConfigModule` como dependência explícita para tornar claro que sua factory usa `ConfigService`.

Não deverá executar outro `ConfigModule.forRoot()`.

A configuração raiz continua sendo responsabilidade do `AppModule`.

#### .env.example

Este próximo checkpoint de wiring NÃO precisa alterar `.env.example`.

Os nomes de configuração já estão fixados documentalmente.

Adicionar placeholders ao `.env.example` deverá ocorrer junto da ativação real do módulo, não antes.

Nenhum `.env` real será criado ou alterado.

#### Segurança

A composição NestJS não poderá registrar:

- `MARTO_CREDENTIAL_ENCRYPTION_KEYS`;
- conteúdo Base64;
- Buffer de chave;
- access token;
- refresh token;
- client secret.

Nenhum `Logger`, `console.log` ou `console.error` deverá ser necessário nesses providers.

Erros de bootstrap deverão continuar sanitizados pelo ConfigKeyring.

#### Imutabilidade

A factory cria uma única instância do keyring no container NestJS.

O snapshot continua imutável durante a vida do processo.

Não haverá hot reload das variáveis.

Mudança de versão corrente continuará exigindo restart/redeploy.

#### Arquivos previstos para o RED/GREEN

O próximo RED deverá trabalhar somente na camada NestJS e poderá introduzir:

- `sales-channel-credential.tokens.ts`;
- `sales-channel-credential.module.ts`;
- `sales-channel-credential.module.spec.ts`.

Os arquivos já publicados NÃO deverão ser alterados:

- `sales-channel-credential-config.keyring.ts`;
- `sales-channel-credential-config.keyring.spec.ts`;
- `sales-channel-credential-crypto.service.ts`;
- `sales-channel-credential-crypto.service.spec.ts`.

#### Contratos mínimos do próximo RED

A composição NestJS deverá provar no mínimo:

1. existe um token runtime dedicado para `SalesChannelCredentialKeyring`;
2. o token é um `Symbol`;
3. a factory lê exatamente `MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`;
4. a factory lê exatamente `MARTO_CREDENTIAL_ENCRYPTION_KEYS`;
5. configuração válida produz keyring funcional;
6. chave histórica permanece resolvível pelo provider;
7. configuração ausente propaga `credential_keyring_config_invalid`;
8. versão corrente inexistente propaga `credential_keyring_current_key_not_found`;
9. provider criptográfico recebe o keyring pelo token dedicado;
10. serviço criptográfico produzido realiza round-trip com fixture falsa;
11. módulo exporta o token do keyring;
12. módulo exporta `SalesChannelCredentialCryptoService`;
13. módulo não possui controller;
14. módulo não é global;
15. nenhuma factory lê `process.env`;
16. nenhuma factory contém parsing JSON/Base64;
17. nenhum segredo aparece em erro;
18. `AppModule` permanece sem importar `SalesChannelCredentialModule`.

Fixtures dos testes continuarão usando apenas Buffers sintéticos, como `Buffer.alloc(32, ...)`.

Nenhuma chave real será utilizada.

#### Estado desta fronteira

Ainda NÃO existe:

- `SalesChannelCredentialModule`;
- token NestJS do keyring;
- provider factory do keyring;
- provider factory do crypto service;
- import do módulo de credenciais no `AppModule`;
- leitura operacional das variáveis de criptografia;
- alteração de `.env.example`;
- `.env` real de criptografia;
- chave criptográfica real;
- acesso Prisma às credenciais;
- OAuth;
- access token real;
- refresh token real;
- client secret real.

A migration de `SalesChannelCredential` continua não aplicada.

#### Próximo passo

Depois de publicar esta fronteira documental, será criado primeiro o RED da composição NestJS.

Somente depois dos contratos falharem pela ausência do módulo/tokens será escrita a implementação mínima.

---

### Checkpoint — composição NestJS do keyring de credenciais

A composição NestJS planejada para o keyring externo foi implementada e validada localmente.

O HEAD publicado utilizado como base continua sendo:

`a2f129ef135ec694adc83f8937e9397cfe8bd53c` — `docs(integrations): define composicao NestJS do keyring`

#### Arquivos implementados

`apps/api/src/modules/integrations/credentials/sales-channel-credential.tokens.ts`

`apps/api/src/modules/integrations/credentials/sales-channel-credential.module.ts`

`apps/api/src/modules/integrations/credentials/sales-channel-credential.module.spec.ts`

Nenhum outro arquivo de implementação foi alterado.

#### Token runtime

Foi criado:

`SALES_CHANNEL_CREDENTIAL_KEYRING`

O token é um `Symbol` e existe exclusivamente como identidade runtime da abstração `SalesChannelCredentialKeyring` dentro do container NestJS.

O arquivo de token não conhece:

- `ConfigService`;
- nomes de variáveis de configuração;
- `process.env`;
- material criptográfico;
- Buffer de chave;
- Prisma;
- OAuth.

#### SalesChannelCredentialModule

`SalesChannelCredentialModule` foi implementado como camada fina de composição.

O módulo importa `ConfigModule`, mas NÃO executa outro `ConfigModule.forRoot()`.

O módulo possui exatamente dois factory providers.

Provider 1:

`ConfigService -> SalesChannelCredentialConfigKeyring -> SALES_CHANNEL_CREDENTIAL_KEYRING`

Provider 2:

`SALES_CHANNEL_CREDENTIAL_KEYRING -> SalesChannelCredentialCryptoService`

#### Configuração lida

O provider do keyring consulta exatamente:

`MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`

e:

`MARTO_CREDENTIAL_ENCRYPTION_KEYS`

Cada configuração é lida exatamente uma vez.

`ConfigService.get<string>()` é chamado sem argumento default.

Não existe fallback.

Não existe `getOrThrow()`.

Não existe acesso direto a `process.env`.

#### Parsing e validação

A camada NestJS não duplica parsing ou validação do keyring.

O módulo NÃO contém:

- `JSON.parse`;
- decodificação Base64;
- `Buffer.from()` para material de chave;
- validação de 32 bytes;
- geração automática de chave;
- normalização de whitespace.

Essas responsabilidades continuam exclusivamente no `SalesChannelCredentialConfigKeyring` publicado anteriormente.

#### Erros

A factory preserva os erros sanitizados do ConfigKeyring.

Foram comprovados:

- configuração obrigatória ausente -> `credential_keyring_config_invalid`;
- JSON malformado -> `credential_keyring_config_invalid`;
- versão corrente em branco -> `credential_keyring_config_invalid`;
- versão corrente inexistente no conjunto -> `credential_keyring_current_key_not_found`.

Material sintético inválido não aparece na mensagem de erro.

#### CryptoService

`SalesChannelCredentialCryptoService` continua sem decorator Nest e sem `ConfigService`.

O módulo o instancia por factory usando o keyring injetado pelo token dedicado.

Round-trip criptográfico com fixture sintética foi validado.

#### Exports

O módulo exporta:

- `SALES_CHANNEL_CREDENTIAL_KEYRING`;
- `SalesChannelCredentialCryptoService`.

#### Isolamento do módulo

`SalesChannelCredentialModule` não possui controller.

`SalesChannelCredentialModule` não é `@Global()`.

`AppModule` continua sem importar `SalesChannelCredentialModule`.

Portanto a existência do módulo ainda não torna a configuração criptográfica obrigatória no bootstrap geral da API.

A ativação no grafo operacional continua reservada para um futuro consumidor real de credenciais externas.

#### RED

O primeiro RED foi criado somente com a spec NestJS.

Foram definidos 18 contratos.

Resultado RED:

`18/18 contratos falharam`

A falha ocorreu pela ausência esperada de:

- `sales-channel-credential.tokens.ts`;
- `sales-channel-credential.module.ts`.

Spec RED original:

SHA256:

`8b47621ce10e2c9bccb43fb34fcf267e8ac389e643a17ee11eca32a2a3cf8003`

Git blob:

`97dcdea56f13027f1e8cb24fa60c9b818a3949c5`

#### GREEN inicial

Foram criados somente o token e o módulo planejados.

Resultado:

`18/18 contratos focados PASS`

`API build PASS`

A spec permaneceu byte-idêntica durante o GREEN inicial.

#### Auditoria adversarial

A spec foi expandida com 6 contratos adversariais adicionais.

Total final:

`24/24 contratos focados PASS`

Os contratos adicionais comprovaram:

1. exatamente dois factory providers;
2. cada configuração lida exatamente uma vez e sem argumento default;
3. JSON malformado preserva `credential_keyring_config_invalid`;
4. versão corrente em branco preserva `credential_keyring_config_invalid`;
5. resolução real do keyring e do CryptoService por um `TestingModule` Nest compilado;
6. arquivo de token permanece sem configuração ou tratamento de segredo.

A auditoria também comprovou:

`Suite completa da API PASS`

`API build PASS`

Os totais globais exatos de `Test Suites` e `Tests` não são registrados neste checkpoint porque não foram capturados no resumo fornecido; nenhum total é inferido.

#### Hashes finais

Spec adversarial final:

SHA256:

`200edb935a3d30357ad4450ed03cd903f05e1e9713fb292924e41b80ceab2c55`

Git blob:

`81871f371a74f423bcd991019f70685ab2c7c1d2`

Token runtime:

SHA256:

`9aae804ba80df403d4852c11f7bde408854a46bffa10ed2da3545422a2b83196`

Git blob:

`e05b2dc3e404a86c8c83368a9c64a8abfc6b611a`

Módulo NestJS:

SHA256:

`41b7532176525dece861e5d0468a2f2615a5d987f23f15cdcd5574f44431fca8`

Git blob:

`4083fb300829d156378f4f6ee6eec91d68ee6906`

`sales-channel-credential.tokens.ts` e `sales-channel-credential.module.ts` permaneceram byte-idênticos durante toda a auditoria adversarial.

`SalesChannelCredentialConfigKeyring` e `SalesChannelCredentialCryptoService` também permaneceram byte-idênticos.

#### Fora desta fronteira

Ainda NÃO foi feito:

- import de `SalesChannelCredentialModule` no `AppModule`;
- alteração de `.env.example`;
- criação ou alteração de `.env` real;
- inclusão de chave criptográfica real;
- leitura/escrita Prisma de `SalesChannelCredential`;
- aplicação da migration de `SalesChannelCredential`;
- implementação OAuth;
- armazenamento de access token real;
- armazenamento de refresh token real;
- client secret real;
- refresh concorrente;
- rotação operacional de credenciais.

A migration de `SalesChannelCredential` continua não aplicada.

#### Estado

A composição NestJS está implementada e testada, mas ainda não está ativada no grafo operacional da aplicação.

Esse estado é intencional e preserva o fail-fast do keyring sem exigir configuração secreta em ambientes que ainda não utilizam integrações autenticadas.

---

### Fronteira — MercadoLivreOAuthClient isolado

Depois da publicação da composição NestJS do keyring de credenciais em:

`8a9a9b34b0805b4ac1a50a0ce2e430e60913adc0` — `feat(integrations): adiciona composicao NestJS do keyring`

a próxima fronteira é implementar o cliente OAuth HTTP do Mercado Livre como componente isolado, totalmente mockado nos testes e ainda sem conectar conta real.

Essa etapa corresponde ao próximo ponto da ordem de implementação OAuth já aprovada: criar o cliente OAuth isolado antes de authorization flow, state, persistência e refresh coordenado.

#### Revalidação da documentação oficial

A documentação oficial do Mercado Livre foi revalidada em 2026-11-01 antes deste desenho.

O endpoint de token continua sendo:

`POST https://api.mercadolibre.com/oauth/token`

Os parâmetros da troca devem ser enviados no body com:

`Content-Type: application/x-www-form-urlencoded`

e NÃO em query string.

O fluxo de authorization code utiliza:

- `grant_type=authorization_code`;
- `client_id`;
- `client_secret`;
- `code`;
- `redirect_uri`;
- `code_verifier` quando PKCE estiver habilitado/aplicável.

O fluxo de refresh utiliza:

- `grant_type=refresh_token`;
- `client_id`;
- `client_secret`;
- `refresh_token`.

O refresh token deve continuar sendo tratado como rotativo e de uso único.

Exemplos oficiais apresentam valores distintos de `expires_in`; portanto o Marto NÃO deverá hardcodar duração de access token.

O cliente deve devolver o `expires_in` efetivamente recebido.

O cálculo de `accessTokenExpiresAt` pertence a uma camada posterior de orquestração/persistência.

#### Separação do MercadoLivreClient atual

O atual `MercadoLivreClient` e seu `MercadoLivreHttpTransport` permanecem exclusivamente orientados a recursos de negócio por GET.

Eles NÃO serão ampliados para suportar OAuth.

A nova fronteira utilizará abstração separada:

`MercadoLivreOAuthClient -> MercadoLivreOAuthHttpTransport -> POST /oauth/token`

Neste checkpoint será implementado somente o client e o port de transporte.

Nenhum transporte `fetch` OAuth real será criado ainda.

#### Arquivos planejados

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.oauth-client.ts`

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.oauth-client.spec.ts`

O port `MercadoLivreOAuthHttpTransport` ficará definido junto ao client nesta primeira implementação, assim como o atual client de recursos define seu próprio contrato de transporte.

Não será criado módulo NestJS para OAuth neste checkpoint.

#### Request de transporte OAuth

O contrato lógico do transporte deverá representar:

- método `POST`;
- path `/oauth/token`;
- headers;
- campos de formulário.

O contrato NÃO deverá possuir mecanismo de query para segredos OAuth.

Forma conceitual:

```ts
type MercadoLivreOAuthHttpRequest = {
  method: 'POST';
  path: string;
  headers: Record<string, string>;
  form: Record<string, string>;
};
```

A codificação concreta do formulário em `URLSearchParams`/body pertence ao futuro transporte HTTP real, não ao client.

#### Exchange de authorization code

O client deverá expor uma operação semanticamente equivalente a:

`exchangeAuthorizationCode(input)`

Input planejado:

- `clientId`;
- `clientSecret`;
- `code`;
- `redirectUri`;
- `codeVerifier?`.

A operação deverá montar exatamente um request para:

`POST /oauth/token`

com:

`grant_type=authorization_code`

`code_verifier` será incluído somente quando fornecido.

O client NÃO gera `code_verifier`.

O client NÃO gera `code_challenge`.

O client NÃO gera `state`.

Essas responsabilidades pertencem ao futuro authorization flow.

#### Refresh

O client deverá expor uma operação semanticamente equivalente a:

`refreshAccessToken(input)`

Input planejado:

- `clientId`;
- `clientSecret`;
- `refreshToken`.

A operação deverá executar exatamente um request com:

`grant_type=refresh_token`

O client não decide QUANDO fazer refresh.

O client não possui margem de expiração.

O client não possui lock.

O client não possui retry automático.

O client não reutiliza refresh token.

Essas políticas pertencem ao futuro coordenador de credenciais.

#### Resultado normalizado

Uma resposta OAuth válida deverá ser normalizada para estrutura contendo:

- `accessToken`;
- `tokenType`;
- `expiresIn`;
- `scope?`;
- `userId`;
- `refreshToken`.

`user_id` externo deverá ser normalizado para string para poder ser comparado futuramente com `SalesChannel.externalAccountId`.

`expires_in` deverá permanecer como duração retornada pelo provedor.

O client NÃO calcula `accessTokenExpiresAt`.

O client NÃO persiste a resposta.

O client NÃO criptografa tokens.

#### Validação da resposta

Uma resposta considerada válida deverá exigir pelo menos:

- `access_token` string não vazia;
- `token_type` string não vazia;
- `expires_in` número finito positivo;
- `user_id` string ou número válido para normalização;
- `refresh_token` string não vazia.

`scope` poderá ser opcional; quando presente deverá ser string.

Payload estruturalmente inválido deverá falhar com erro estável e sanitizado, sem reproduzir tokens.

#### Erros OAuth

O client deverá distinguir erro HTTP OAuth sem assumir política de negócio.

Será criado um erro tipado/estruturado semanticamente equivalente a:

`MercadoLivreOAuthHttpError`

Ele poderá expor somente informação não secreta necessária para a futura orquestração, como:

- status HTTP;
- código OAuth sanitizado, por exemplo `invalid_grant`.

A mensagem de erro não deverá conter:

- access token;
- refresh token;
- authorization code;
- client secret;
- body OAuth integral.

`error_description` não será necessário para decisão automática nesta primeira implementação e não deverá ser incorporado à mensagem de erro.

O client NÃO decidirá que `invalid_grant` significa reautorização.

Ele apenas preservará o código sanitizado para o futuro coordenador decidir.

Da mesma forma, HTTP 429 e 5xx serão reportados sem serem convertidos automaticamente em revogação.

#### Network errors

Falhas lançadas pelo transport serão propagadas.

O client não executará retry.

Cada chamada pública deverá causar no máximo uma chamada ao transport.

Retry/backoff pertence à camada futura de orquestração.

#### Segurança

O client NÃO poderá:

- usar `console.log`;
- usar `console.error`;
- logar request body;
- logar response body;
- ler `process.env`;
- conhecer `ConfigService`;
- conhecer Prisma;
- acessar `SalesChannelCredential`;
- chamar `SalesChannelCredentialCryptoService`;
- persistir tokens;
- receber segredo real em testes.

Todas as fixtures serão sintéticas.

#### Fronteiras mantidas

O client OAuth NÃO será responsável por:

- construir URL de autorização do usuário;
- gerar/armazenar `state`;
- validar `state`;
- gerar PKCE;
- persistir authorization code;
- validar ownership Marto do canal;
- criar `SalesChannel`;
- alterar `externalAccountId`;
- criptografar access token;
- criptografar refresh token;
- ler/escrever `SalesChannelCredential`;
- calcular `accessTokenExpiresAt`;
- decidir se token atual ainda é válido;
- coordenar refresh;
- adquirir lock distribuído;
- classificar credencial como `REAUTH_REQUIRED`;
- executar `/users/me`;
- executar sync de pedidos.

#### Contratos previstos para o RED

A primeira spec deverá proteger pelo menos estes 24 contratos:

1. authorization code usa `POST`;
2. authorization code usa exatamente `/oauth/token`;
3. request usa `accept: application/json`;
4. request usa `content-type: application/x-www-form-urlencoded`;
5. authorization body possui `grant_type=authorization_code`;
6. authorization body contém `client_id`, `client_secret`, `code` e `redirect_uri`;
7. `code_verifier` é incluído quando fornecido;
8. `code_verifier` é omitido quando ausente;
9. refresh usa `POST /oauth/token`;
10. refresh body possui `grant_type=refresh_token`;
11. refresh body contém somente os campos OAuth esperados para refresh;
12. nenhum segredo é enviado em query;
13. resposta válida normaliza `access_token`;
14. `user_id` numérico é normalizado para string;
15. `expires_in` retornado é preservado sem hardcode;
16. `refresh_token` novo é retornado ao caller;
17. payload OAuth inválido falha com erro sanitizado;
18. HTTP não bem-sucedido produz `MercadoLivreOAuthHttpError`;
19. `invalid_grant` pode ser exposto como código OAuth sanitizado;
20. 429/5xx permanecem erros HTTP e não viram decisão de reautorização;
21. network error do transport é propagado sem retry;
22. cada operação chama o transport exatamente uma vez;
23. client não utiliza Prisma, ConfigService, process.env, crypto service ou logs;
24. client não altera o atual `MercadoLivreClient`/`MercadoLivreHttpTransport` GET.

Contratos adversariais adicionais poderão ser acrescentados depois do primeiro GREEN sem enfraquecer estes 24.

#### Sequência RED/GREEN planejada

Depois desta fronteira documental estar auditada e publicada:

1. criar somente `mercado-livre.oauth-client.spec.ts`;
2. comprovar RED pela ausência do OAuth client;
3. criar `mercado-livre.oauth-client.ts` mínimo;
4. fazer os contratos focados passarem;
5. executar auditoria adversarial;
6. executar suíte completa da API;
7. executar build da API;
8. documentar hashes/resultados;
9. auditar o commit;
10. somente então publicar.

#### Ainda NÃO fazer

- não criar `MercadoLivreOAuthFetchTransport`;
- não executar `fetch`;
- não chamar `/oauth/token` real;
- não criar endpoint OAuth;
- não criar callback;
- não criar authorization URL;
- não criar state store;
- não criar PKCE generator;
- não alterar `SalesChannelCredentialModule`;
- não importar módulo novo no `AppModule`;
- não alterar `.env.example`;
- não alterar `.env` real;
- não adicionar `client_id` real;
- não adicionar `client_secret` real;
- não adicionar token real;
- não aplicar migration;
- não ler/escrever banco;
- não alterar `MercadoLivreClient`;
- não alterar `MercadoLivreFetchTransport`;
- não tocar na `main`;
- não tocar em `docs/marto-ia/`.

A migration de `SalesChannelCredential` continua não aplicada.

#### Próxima ação exata

Auditar e publicar esta definição documental.

Somente depois iniciar o RED do `MercadoLivreOAuthClient`, criando primeiro apenas a spec e sem transporte HTTP real.

---

### Checkpoint — implementação do MercadoLivreOAuthClient

A fronteira documental do cliente OAuth foi publicada em:

`806b139843c1ff96795e5c12ea1937151775c8c2` — `docs(integrations): define cliente OAuth Mercado Livre`

Depois dessa fronteira foi implementado e testado o `MercadoLivreOAuthClient` isolado, ainda sem transporte HTTP real e sem conexão de conta.

#### Arquivos

- `apps/api/src/modules/integrations/mercado-livre/mercado-livre.oauth-client.ts`;
- `apps/api/src/modules/integrations/mercado-livre/mercado-livre.oauth-client.spec.ts`.

Nenhum `MercadoLivreOAuthFetchTransport` foi criado.

#### Fluxo implementado

`caller -> MercadoLivreOAuthClient -> MercadoLivreOAuthHttpTransport -> POST /oauth/token`

O client OAuth permanece separado do fluxo GET existente.

#### Authorization code

A troca utiliza `POST /oauth/token` com `application/x-www-form-urlencoded` e:

- `grant_type=authorization_code`;
- `client_id`;
- `client_secret`;
- `code`;
- `redirect_uri`;
- `code_verifier` somente quando fornecido.

O client não gera state, code verifier ou code challenge.

#### Refresh

O refresh utiliza `POST /oauth/token` com:

- `grant_type=refresh_token`;
- `client_id`;
- `client_secret`;
- `refresh_token`.

O client não decide quando fazer refresh, não possui lock e não executa retry automático.

#### Resultado

A resposta válida é normalizada para:

- `accessToken`;
- `tokenType`;
- `expiresIn`;
- `scope?`;
- `userId`;
- `refreshToken`.

`user_id` numérico é convertido para string.

`user_id` string válido é preservado.

`scope` é opcional.

`expires_in` é preservado sem hardcode.

O client não calcula `accessTokenExpiresAt`.

#### Segurança e erros

Payload inválido produz:

`Mercado Livre OAuth returned an invalid token payload.`

Foi implementado `MercadoLivreOAuthHttpError`, expondo apenas status HTTP e código OAuth sanitizado quando válido.

`error_description`, access token, refresh token, authorization code e client secret não são incorporados à mensagem.

`invalid_grant` permanece somente como código OAuth; o client não decide reautorização.

HTTP 429 e 5xx permanecem erros HTTP.

Falhas de rede são propagadas sem retry.

#### Isolamento

O client não utiliza Prisma, `ConfigService`, `process.env`, `SalesChannelCredentialCryptoService`, NestJS, Redis, BullMQ, fetch, axios ou logging.

Também não incorpora estado operacional como `REAUTH_REQUIRED`, `ROTATION_UNCERTAIN`, `REFRESHING`, `refreshAttemptId`, `tokenGeneration` ou `accessTokenExpiresAt`.

#### RED

A primeira spec possuía 24 contratos.

`24/24 contratos falharam`

A falha esperada foi a ausência do OAuth client.

Spec RED original SHA256:

`4b1e67612e8f348b0ea5e53427e6f424031e2fdea7a0b103d39e6a5654a24478`

Spec RED original Git blob:

`28a5cd20c71633cdb2144b1d003622a9a46ac91c`

#### GREEN inicial

Foi criado somente `mercado-livre.oauth-client.ts`.

`24/24 contratos focados PASS`

`API build PASS`

A spec RED permaneceu byte-idêntica no GREEN inicial.

#### Auditoria adversarial

Foram acrescentados 8 contratos.

`32/32 contratos focados PASS`

Foram comprovados adicionalmente:

1. `scope` ausente é aceito;
2. `user_id` string é preservado;
3. payloads inválidos usam erro sanitizado estável;
4. body HTTP não objeto não produz `oauthCode`;
5. código OAuth vazio ou não-string é ignorado;
6. mensagens não vazam segredos nem `error_description`;
7. request com `code_verifier` contém exatamente os campos planejados;
8. client continua sem estado de orquestração/persistência.

O `MercadoLivreOAuthClient` permaneceu byte-idêntico durante a auditoria adversarial.

#### Suíte completa

`Test Suites: 17 passed, 17 total`

`Tests: 240 passed, 240 total`

`Suite completa API PASS`

`API build PASS`

#### Hashes finais

Spec adversarial SHA256:

`8f9b1797ccf2583d67a6cbf6a436536fb4bcd4ac45c94e6130d3244e3714d075`

Spec adversarial Git blob:

`3a19da434a84fd407f3e034e0fd7b2631af9e106`

OAuth Client SHA256:

`a6f3b4a75edc1367bfd6f6091361420790c66119d3d552c0d63ae50ad501d184`

OAuth Client Git blob:

`ac92182d82ac3836a6a5e40ecb9692ab6a2c1e2b`

#### Fora desta fronteira

Ainda NÃO foi feito:

- `MercadoLivreOAuthFetchTransport`;
- fetch OAuth real;
- chamada real a `/oauth/token`;
- endpoint/callback OAuth;
- state store;
- geração PKCE;
- validação operacional de identidade externa;
- persistência Prisma de tokens;
- criptografia operacional de tokens;
- cálculo/persistência de `accessTokenExpiresAt`;
- coordenador de refresh;
- lock distribuído;
- credenciais reais;
- conexão de conta;
- sincronização autenticada.

A migration de `SalesChannelCredential` continua não aplicada.

`SalesChannelCredentialModule` continua sem ser importado no `AppModule`.

#### Estado

O cliente OAuth puro está implementado e testado, mas ainda não possui transporte HTTP real nem está ligado ao fluxo operacional de autorização.

---

### Fronteira — MercadoLivreAuthorizationFlow

Depois da publicação do cliente OAuth isolado em:

`d33433f3e4425aae9a1779c0c067de8383cc5c1f` — `feat(integrations): adiciona cliente OAuth Mercado Livre`

a próxima fronteira da ordem OAuth aprovada é:

`fluxo de authorization code com state e identidade externa`

Esta etapa continuará isolada de endpoint público, banco real, segredo real e transporte HTTP real.

#### Decisão principal

Será criado posteriormente um componente puro:

`MercadoLivreAuthorizationFlow`

Fluxo conceitual:

`iniciar autorização -> state -> contexto server-side -> PKCE opcional -> callback lógico -> consumir state -> trocar code -> validar identidade externa`

O flow não persistirá credenciais.

O flow não criará nem alterará `SalesChannel`.

O flow não chamará a rede diretamente.

#### Arquivos planejados

Primeiro RED:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-authorization-flow.spec.ts`

Depois do RED:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-authorization-flow.ts`

Nenhum controller NestJS será criado nesta fronteira.

Nenhum módulo NestJS novo será criado nesta fronteira.

#### Ports abstratos

O flow dependerá somente de contratos abstratos equivalentes a:

`MercadoLivreAuthorizationStateGenerator`

`MercadoLivreAuthorizationStateStore`

`MercadoLivrePkceGenerator`

`MercadoLivreAuthorizationTargetPort`

`MercadoLivreOAuthClientPort`

`MercadoLivreAuthorizationClock`

Nenhuma implementação concreta desses ports será criada no desenho documental.

#### State

O state deverá ser:

- opaco;
- imprevisível;
- exclusivo por tentativa;
- temporário;
- de uso único;
- validado no backend.

A futura implementação de produção deverá utilizar CSPRNG.

Não será permitido gerar state a partir de:

- `merchantId`;
- `salesChannelId`;
- `userId`;
- timestamp;
- nome da conta;
- qualquer contexto de negócio previsível.

O state não carregará contexto de negócio codificado.

O contexto ficará armazenado no backend.

Como direção futura, 32 bytes aleatórios fornecem ampla entropia.

O encoder concreto poderá ser Base64URL ou equivalente seguro.

A geração concreta ainda não será criada nesta fronteira.

#### State store

Será definido um port com semântica equivalente a:

`save(intent) -> void`

`consume(state) -> intent | undefined`

`consume(state)` deve ser atômico:

`ler + invalidar`

O mesmo state não poderá ser consumido duas vezes.

Não será aceita como garantia de concorrência uma implementação composta por:

`get(state)`

seguido separadamente de:

`delete(state)`

quando dois callbacks puderem observar o mesmo registro.

A implementação concreta do store será decidida posteriormente.

Nesta fronteira:

- não criar tabela Prisma de state;
- não criar migration de state;
- não adicionar Redis;
- não adicionar dependência Redis;
- não escolher armazenamento definitivo em memória.

O port deverá permitir PostgreSQL, Redis ou mecanismo equivalente posteriormente.

#### Authorization intent

O intent transitório terá forma conceitual equivalente a:

`MercadoLivreAuthorizationIntent`

Campos:

- `state: string`;
- `initiatorUserId: string`;
- `merchantId: string`;
- `mode: CONNECT | RECONNECT`;
- `salesChannelId?: string`;
- `expectedExternalAccountId?: string`;
- `codeVerifier?: string`;
- `expiresAt: Date`.

O intent não persistirá:

- authorization code;
- access token;
- refresh token;
- client secret.

#### TTL e relógio

Cada intent deverá expirar.

O TTL não ficará hardcoded na regra de negócio.

TTL/configuração serão injetados.

O relógio será injetável para testes determinísticos.

State expirado:

1. é consumido;
2. é detectado como expirado;
3. é rejeitado;
4. não chama OAuth;
5. não volta ao store.

Uma tentativa expirada exige iniciar nova autorização.

#### Contexto confiável

O browser não será fonte confiável de:

- `merchantId`;
- `salesChannelId`;
- `expectedExternalAccountId`;
- ownership;
- modo real de conexão.

A validação desse contexto será representada por:

`MercadoLivreAuthorizationTargetPort`

O port será mockado na primeira implementação.

Nenhuma consulta Prisma real será criada ainda.

#### CONNECT

No modo `CONNECT` ainda pode não existir `SalesChannel`.

Isso ocorre porque o `externalAccountId` somente poderá ser conhecido depois da autorização do Mercado Livre.

Antes de iniciar o flow, o target port deverá comprovar que o usuário interno pode iniciar uma conexão para o Merchant.

O intent guardará:

- `initiatorUserId`;
- `merchantId`;
- `mode=CONNECT`.

Não haverá `expectedExternalAccountId`.

Depois do OAuth exchange:

`tokenResult.userId`

será tratado como:

`authorizedExternalAccountId`

Esse valor poderá futuramente originar:

`SalesChannel.externalAccountId`

Esta fronteira ainda NÃO cria o `SalesChannel`.

#### RECONNECT

No modo `RECONNECT` deverá existir:

`salesChannelId`

O target port deverá resolver o canal a partir de fontes backend confiáveis e comprovar:

- canal existente;
- Merchant correto;
- canal do tipo `MERCADO_LIVRE`;
- usuário interno autorizado;
- `externalAccountId` existente e válido.

O `expectedExternalAccountId` será obtido desse contexto backend.

Ele não poderá vir de campo livre enviado pelo browser.

#### Revalidação no callback

Na reconexão, o target deverá ser revalidado antes do OAuth exchange.

Isso evita confiar somente no snapshot salvo quando o usuário iniciou a autorização.

Antes de trocar o authorization code, deverá ser comprovado novamente que:

- o canal ainda existe;
- ainda pertence ao contexto esperado;
- continua sendo Mercado Livre;
- o `externalAccountId` continua coerente.

Target inválido:

- rejeita callback;
- não troca authorization code;
- não persiste credencial.

#### Authorization URL

O início do flow produzirá uma URL de autorização com configuração injetada.

O flow não lerá `ConfigService`.

O flow não lerá `process.env`.

A URL deverá conter:

- `response_type=code`;
- `client_id`;
- `redirect_uri`;
- `state`.

O `redirect_uri` será o valor configurado para a aplicação.

Contexto variável do Marto não será anexado ao `redirect_uri`.

A URL não poderá conter:

- `client_secret`;
- authorization code;
- access token;
- refresh token;
- `code_verifier`;
- `merchantId`;
- `salesChannelId`;
- `expectedExternalAccountId`.

#### PKCE

PKCE será configurável.

Quando desabilitado:

- não gerar verifier;
- não gerar challenge;
- não incluir `code_challenge`;
- não incluir `code_challenge_method`;
- não enviar `code_verifier` ao OAuth client.

Quando habilitado:

1. gerar `code_verifier` seguro;
2. derivar `code_challenge`;
3. utilizar somente `S256`;
4. colocar `code_challenge` na authorization URL;
5. colocar `code_challenge_method=S256`;
6. guardar `code_verifier` somente no intent server-side;
7. recuperar o verifier pelo state no callback;
8. nunca aceitar verifier fornecido pelo browser.

`plain` não fará parte do contrato do Marto.

A primeira implementação utilizará `MercadoLivrePkceGenerator` mockado.

#### Callback lógico

Esta fronteira NÃO criará endpoint HTTP.

O componente terá operação lógica equivalente a:

`completeAuthorization({ state, code })`

O callback lógico receberá apenas os dados externos mínimos.

A ordem obrigatória será:

1. validar formato mínimo do state;
2. validar formato mínimo do code;
3. consumir atomicamente o state;
4. rejeitar state inexistente;
5. verificar expiração;
6. revalidar target quando necessário;
7. somente então executar OAuth exchange;
8. validar identidade externa;
9. retornar resultado transitório.

O OAuth exchange nunca poderá acontecer antes da validação do state.

#### One-shot e replay

Como `consume()` invalida o intent:

- callback repetido não reutiliza state;
- callback concorrente não executa duas trocas para o mesmo state;
- falha de rede não restaura state;
- falha OAuth não restaura state;
- identity mismatch não restaura state.

Depois do consumo, uma nova tentativa exige novo authorization flow.

#### OAuth exchange

Depois das validações, o flow executará no máximo uma chamada a:

`exchangeAuthorizationCode(...)`

Usando:

- `clientId` de configuração backend;
- `clientSecret` de configuração backend;
- `code` do callback;
- `redirectUri` configurado;
- `codeVerifier` recuperado do intent quando PKCE estiver habilitado.

O client secret nunca vem do browser.

O code verifier nunca vem do browser.

O flow não executará retry automático.

#### Identidade externa

O `MercadoLivreOAuthClient` já normaliza `user_id` para string.

Nesta fronteira:

`tokenResult.userId`

representa a identidade externa autorizada.

Em `CONNECT`:

- o valor vira `authorizedExternalAccountId`;
- poderá ser usado futuramente na criação do `SalesChannel`.

Em `RECONNECT`:

- deverá ser exatamente igual ao `expectedExternalAccountId`;
- divergência será rejeitada;
- `SalesChannel.externalAccountId` não será alterado;
- a credencial não será anexada silenciosamente a outra conta.

#### /users/me

Esta fronteira ainda NÃO executará:

`GET /users/me`

A validação aqui usa somente:

`user_id` da resposta OAuth.

A validação autenticada adicional da conta será um checkpoint posterior.

Portanto:

`OAuth user_id validation != live /users/me validation`

#### Resultado transitório

O resultado poderá conter estrutura equivalente a:

`MercadoLivreAuthorizationResult`

Campos:

- `initiatorUserId`;
- `merchantId`;
- `mode`;
- `salesChannelId?`;
- `authorizedExternalAccountId`;
- `token`.

Tokens permanecerão somente em memória nessa fronteira.

O flow não:

- criptografa;
- grava banco;
- cria credencial;
- cria canal;
- altera canal.

#### Erros

Será utilizado erro sanitizado próprio:

`MercadoLivreAuthorizationFlowError`

Códigos internos previstos:

- `authorization_input_invalid`;
- `authorization_state_invalid`;
- `authorization_state_expired`;
- `authorization_target_invalid`;
- `authorization_identity_mismatch`.

Mensagens de erro não deverão conter:

- state integral;
- authorization code;
- code verifier;
- client secret;
- access token;
- refresh token;
- body OAuth.

Erro do OAuth client não será transformado em retry automático.

#### Isolamento

O `MercadoLivreAuthorizationFlow` não poderá:

- usar Prisma diretamente;
- usar NestJS;
- usar `ConfigService`;
- ler `process.env`;
- usar fetch;
- usar axios;
- acessar Redis diretamente;
- criar migration;
- logar segredos;
- persistir state concretamente;
- persistir tokens;
- criptografar tokens;
- criar `SalesChannelCredential`;
- alterar `SalesChannel`;
- chamar `/users/me`;
- sincronizar pedidos.

#### Contratos previstos para o primeiro RED

A primeira spec deverá proteger pelo menos estes 36 contratos:

1. CONNECT valida contexto backend antes de iniciar;
2. CONNECT não exige `salesChannelId`;
3. RECONNECT exige `salesChannelId`;
4. RECONNECT obtém `expectedExternalAccountId` pelo target port;
5. target inválido impede criação da intenção;
6. state generator é chamado uma vez por tentativa válida;
7. state gerado é usado como identificador opaco;
8. flow não constrói state com merchant/user/channel;
9. intent salvo contém initiator, merchant, mode e expiração;
10. TTL usa clock/configuração injetados;
11. authorization URL usa `response_type=code`;
12. authorization URL usa `client_id` configurado;
13. authorization URL usa o `redirect_uri` configurado;
14. authorization URL contém state;
15. authorization URL não contém `client_secret`;
16. authorization URL não contém verifier nem contexto interno;
17. PKCE habilitado usa challenge e `S256`;
18. PKCE desabilitado omite parâmetros PKCE;
19. verifier fica somente no intent backend;
20. callback consome state antes do OAuth exchange;
21. state inexistente falha sem OAuth;
22. state expirado falha sem OAuth;
23. state consumido não pode ser reutilizado;
24. callback não usa merchant/channel/account vindos do browser como contexto;
25. RECONNECT revalida target antes do OAuth exchange;
26. target alterado ou inválido impede OAuth;
27. exchange recebe clientId/clientSecret/code/redirectUri corretos;
28. exchange usa somente verifier armazenado quando PKCE está habilitado;
29. exchange omite verifier quando PKCE está desabilitado;
30. callback válido executa no máximo um OAuth exchange;
31. CONNECT retorna OAuth userId como `authorizedExternalAccountId`;
32. RECONNECT com identidade igual é aceito;
33. RECONNECT com identidade divergente falha de forma sanitizada;
34. identity mismatch não altera canal nem persiste credencial;
35. erro OAuth/network propaga sem retry e state não é restaurado;
36. flow permanece sem Prisma, Nest, ConfigService, process.env, fetch, Redis, logs ou persistência.

Contratos adversariais adicionais poderão ser acrescentados depois do primeiro GREEN.

#### Sequência RED/GREEN planejada

Depois da publicação deste desenho:

1. criar somente `mercado-livre-authorization-flow.spec.ts`;
2. manter o source do flow inexistente;
3. comprovar RED;
4. criar flow mínimo e ports abstratos;
5. fazer contratos iniciais passarem;
6. executar auditoria adversarial;
7. manter OAuth Client byte-idêntico;
8. executar suíte completa da API;
9. executar build da API;
10. documentar hashes e resultados;
11. auditar arquivos exatos;
12. commit protegido;
13. push protegido.

#### Ainda NÃO fazer

- não criar controller OAuth;
- não criar callback HTTP;
- não criar rota pública;
- não criar state store PostgreSQL;
- não criar state store Redis;
- não adicionar Redis;
- não criar migration;
- não alterar `schema.prisma`;
- não criar `MercadoLivreOAuthFetchTransport`;
- não executar fetch OAuth real;
- não chamar `/oauth/token` real;
- não chamar `/users/me`;
- não usar client ID real;
- não usar client secret real;
- não usar access token real;
- não usar refresh token real;
- não persistir `SalesChannelCredential`;
- não importar `SalesChannelCredentialModule` no `AppModule`;
- não alterar `.env.example`;
- não alterar `.env`;
- não conectar conta real;
- não sincronizar pedidos reais;
- não tocar na `main`;
- não tocar em `docs/marto-ia/`.

A migration de `SalesChannelCredential` continua não aplicada.

#### Estado desejado

Ao final desta fronteira teremos uma regra pura e testada para:

`iniciar autorização -> state -> contexto backend -> PKCE opcional -> consumir state -> trocar code -> validar identidade`

ainda sem abrir endpoint público e sem armazenar credencial real.

---

### Checkpoint — MercadoLivreAuthorizationFlow implementado

A fronteira pura `MercadoLivreAuthorizationFlow` foi implementada e validada localmente depois do checkpoint documental publicado em:

`bd8e576bb5fc2c055d9d1db70a8b1a118f8d86bb` — `docs(integrations): define authorization flow Mercado Livre`

#### Arquivos da implementação

Spec:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-authorization-flow.spec.ts`

SHA256:

`774bab189257066dd30941e758bc65121ae3fd6352c31e7c4d3dcce518f62473`

Git blob:

`3e74a35a1f7e340ee78e2cf959c25367d264dc69`

Source:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-authorization-flow.ts`

SHA256:

`6a88fdfa86701bce20f6f962df43747c7eb4295abe1d51a4dffb61169680a108`

Git blob:

`10f759b505d8bbebf9cdeb5c521d330591c29156`

#### RED inicial comprovado

Antes da existência do source:

- Test Suites: 1 failed / 1 total;
- Tests: 36 failed / 36 total;
- causa esperada: ausência de `mercado-livre-authorization-flow.ts`;
- spec RED permaneceu independente de import estático do source;
- nenhum código de produção foi criado antes da comprovação do RED.

Spec RED inicial:

SHA256:

`c5bb874ab38343284db10078f26636df5bf8c5473d4b00ccb551373f0d05192f`

Git blob:

`e5494c317b092561543802a422ce474bb374f4dd`

#### GREEN inicial

Depois da implementação mínima do source:

- 36/36 contratos focados PASS;
- API build PASS;
- spec RED permaneceu byte-idêntica durante o primeiro GREEN.

#### Auditoria adversarial

Foram acrescentados 8 contratos adversariais, elevando a fronteira de 36 para 44 contratos.

A primeira execução adversarial encontrou exatamente 2 gaps:

37. o target conseguia retornar `initiatorUserId` ou `merchantId` diferentes do contexto solicitado;
38. em `RECONNECT`, o target conseguia retornar `salesChannelId` diferente do canal solicitado.

Resultado dessa auditoria:

- 42 PASS;
- 2 FAIL;
- 44 total.

Os contratos que falharam foram exatamente 37 e 38.

Nenhum outro contrato regrediu.

#### Hardening aplicado

O source foi corrigido sem enfraquecer a spec.

Agora o contexto retornado pelo target precisa permanecer vinculado ao contexto solicitado.

Para qualquer início de autorização:

- `target.initiatorUserId === input.initiatorUserId`;
- `target.merchantId === input.merchantId`.

Para `RECONNECT`:

- `target.salesChannelId === input.salesChannelId`.

Divergência produz:

`authorization_target_invalid`

antes de:

- gerar state;
- salvar intent;
- trocar authorization code;
- persistir qualquer credencial.

#### GREEN adversarial final

Depois do hardening:

- Test Suites focadas: 1 passed / 1 total;
- Tests focados: 44 passed / 44 total;
- gaps 37 e 38 fechados;
- API build PASS.

Spec adversarial final permaneceu:

SHA256:

`774bab189257066dd30941e758bc65121ae3fd6352c31e7c4d3dcce518f62473`

Git blob:

`3e74a35a1f7e340ee78e2cf959c25367d264dc69`

Source final permaneceu:

SHA256:

`6a88fdfa86701bce20f6f962df43747c7eb4295abe1d51a4dffb61169680a108`

Git blob:

`10f759b505d8bbebf9cdeb5c521d330591c29156`

#### Suíte completa

Depois do GREEN adversarial:

- Test Suites: 18 passed / 18 total;
- Tests: 284 passed / 284 total.

Nenhuma regressão foi detectada na suíte completa da API.

#### Responsabilidades presentes

A fronteira implementada cobre somente:

- início lógico da autorização;
- validação de input mínimo;
- resolução de contexto confiável pelo target port;
- state opaco produzido por generator abstrato;
- intent transitório via state-store abstrato;
- TTL configurável;
- clock injetável;
- URL de autorização;
- PKCE opcional;
- `S256`;
- callback lógico;
- consumo one-shot do state;
- expiração;
- revalidação de RECONNECT;
- troca do authorization code via OAuth client port;
- validação de identidade externa;
- resultado transitório.

#### Invariantes protegidas

CONNECT:

- não exige `SalesChannel` previamente existente;
- não aceita identidade externa do browser;
- OAuth `userId` é retornado como `authorizedExternalAccountId`;
- ainda não cria `SalesChannel`.

RECONNECT:

- exige `salesChannelId`;
- expected external identity vem do contexto backend;
- target é revalidado antes do OAuth exchange;
- OAuth `userId` precisa coincidir exatamente com `expectedExternalAccountId`;
- identity mismatch não altera canal;
- identity mismatch não persiste credencial.

State:

- é tratado como identificador opaco;
- geração é responsabilidade de port abstrato;
- contexto de negócio permanece server-side;
- `consume(state)` representa consumo one-shot;
- state expirado não chama OAuth;
- state inexistente não chama OAuth;
- state consumido não é restaurado após erro OAuth/network;
- callback inválido é rejeitado antes do consumo quando aplicável.

PKCE:

- é opcional por configuração;
- quando habilitado usa somente `S256`;
- verifier fica server-side no intent;
- verifier não aparece na authorization URL;
- callback não aceita verifier do browser.

#### Isolamento preservado

O source permanece sem:

- Prisma;
- NestJS;
- `ConfigService`;
- `process.env`;
- fetch;
- axios;
- Redis;
- BullMQ;
- logs;
- persistência de credencial;
- criação de `SalesChannelCredential`;
- mutação de `SalesChannel.externalAccountId`;
- `/users/me`;
- controller;
- endpoint HTTP;
- callback HTTP;
- state store concreto;
- OAuth fetch transport.

#### Infraestrutura ainda inexistente

Continua NÃO existindo nesta fronteira:

- implementação concreta de state generator;
- implementação concreta de state store;
- Redis para OAuth state;
- tabela Prisma para OAuth state;
- endpoint de início de autorização;
- endpoint callback;
- `MercadoLivreOAuthFetchTransport`;
- credencial real;
- client ID real;
- client secret real;
- autorização real de conta Mercado Livre;
- `/users/me`;
- persistência de tokens;
- conexão com sync de pedidos.

A migration de `SalesChannelCredential` continua não aplicada.

#### Estado final desta implementação

A fronteira pura agora está protegida por:

`44/44 contratos focados PASS`

e pela suíte completa:

`18/18 suites PASS`

`284/284 testes PASS`

com:

`API build PASS`

A próxima fronteira da sequência OAuth permanece sendo o coordenador de acesso/refresh com proteção contra concorrência, mas somente depois da publicação protegida deste checkpoint e destes dois arquivos.

---

### Fronteira — MercadoLivreAccessTokenCoordinator

Depois da publicação do `MercadoLivreAuthorizationFlow` em:

`89d3d79e99133de34d9c85cefdf7b6cb47c9f764` — `feat(integrations): adiciona authorization flow Mercado Livre`

a sequência OAuth aprovada entra no passo 7:

`coordenador de access/refresh com proteção contra concorrência`

Este checkpoint é somente documental.

Nenhum coordinator será criado ainda.

Nenhum spec será criado ainda.

Nenhum acesso Prisma será implementado ainda.

Nenhuma migration será aplicada.

Nenhum Redis será adicionado.

Nenhuma credencial real será utilizada.

#### Fatos do provedor revalidados em 16/11/2026

A documentação oficial do Mercado Livre continua estabelecendo que:

- refresh token é de uso único;
- somente o último refresh token gerado deve ser utilizado;
- cada refresh bem-sucedido devolve um novo refresh token;
- o refresh token anterior deixa de ser reutilizável;
- `invalid_grant` pode indicar refresh token expirado, já utilizado, inexistente ou autorização revogada;
- HTTP 429 é tratado pelo provedor como situação em que uma nova tentativa pode acontecer posteriormente;
- a resposta OAuth fornece `expires_in`;
- o Marto não deverá depender de duração hardcoded do access token.

A política Marto continua sendo:

`accessTokenExpiresAt = instante de recebimento da resposta + expires_in retornado`

A margem operacional de segurança continuará explícita e configurável.

#### Decisão principal

Será criado posteriormente um componente puro:

`MercadoLivreAccessTokenCoordinator`

Responsabilidade:

`SalesChannel -> credencial persistida -> access token utilizável`

Quando necessário:

`access expirando -> claim atômico -> refresh exclusivo -> rotação persistida`

O coordinator será o único ponto lógico responsável por decidir se:

- reutiliza o access token atual;
- inicia refresh;
- aguarda outro refresh já em andamento;
- bloqueia uso por estado inseguro;
- exige nova autorização.

Ele não fará chamadas de recursos de negócio.

Ele não sincronizará pedidos.

Ele não criará `SalesChannel`.

Ele não executará OAuth de authorization code.

#### Operação pública prevista

A operação pública principal será conceitualmente:

`getAccessToken({ salesChannelId })`

O retorno poderá conter somente dados necessários para uso do access token, equivalentes a:

- `accessToken`;
- `tokenType`;
- `accessTokenExpiresAt`;
- `authorizedExternalAccountId`;
- `tokenGeneration`;
- origem lógica `CACHED | REFRESHED`.

O retorno nunca incluirá:

- refresh token;
- client secret;
- encryption key;
- encrypted refresh token;
- `refreshAttemptId`.

#### Contexto carregado

O store deverá fornecer um snapshot coerente do canal e da credencial.

O snapshot deverá permitir validar pelo menos:

- `salesChannelId`;
- `SalesChannel.type`;
- `SalesChannel.status`;
- `SalesChannel.externalAccountId`;
- status da credencial;
- `accessTokenEncrypted`;
- `refreshTokenEncrypted`;
- `encryptionKeyVersion`;
- `tokenType`;
- `scope`;
- `accessTokenExpiresAt`;
- `authorizedExternalAccountId`;
- `tokenGeneration`;
- `refreshAttemptId`;
- `refreshStartedAt`;
- `lastErrorCode`;
- `lastErrorAt`.

O coordinator somente poderá fornecer credencial para:

`SalesChannel.type = MERCADO_LIVRE`

e:

`SalesChannel.status = ACTIVE`

A identidade também deverá permanecer coerente:

`SalesChannel.externalAccountId === SalesChannelCredential.authorizedExternalAccountId`

Divergência de identidade bloqueia uso da credencial.

Nunca corrigir `externalAccountId` automaticamente.

#### Ports previstos

A fronteira pura dependerá de abstrações equivalentes a:

`MercadoLivreCredentialStorePort`

`MercadoLivreOAuthRefreshClientPort`

`SalesChannelCredentialCryptoPort`

`MercadoLivreCredentialClock`

`MercadoLivreRefreshAttemptIdGenerator`

e de configuração injetada.

A configuração deverá fornecer, sem leitura direta de ambiente:

- `clientId`;
- `clientSecret`;
- `refreshSafetyWindowMs`;
- `transientRetryDelayMs`;
- `refreshStaleAfterMs`.

O coordinator não lerá:

`process.env`

nem:

`ConfigService`

#### Store e concorrência

A exclusividade de refresh NÃO dependerá inicialmente de Redis.

A proteção será modelada no storage por compare-and-set atômico.

A aquisição do direito de refresh deverá depender de:

- `salesChannelId`;
- `tokenGeneration` esperado;
- status elegível;
- novo `refreshAttemptId`.

Estados inicialmente elegíveis para claim:

- `ACTIVE`;
- `TRANSIENT_ERROR`, quando a política de backoff permitir.

A operação conceitual será equivalente a:

`tryClaimRefresh(...)`

Quando ganha o claim, o store muda atomicamente para:

`REFRESHING`

e grava:

- `refreshAttemptId`;
- `refreshStartedAt`.

Nenhum segundo processo pode obter claim para a mesma geração.

Não é suficiente fazer:

`SELECT`

seguido de:

`UPDATE`

sem condição de concorrência.

A futura implementação concreta deverá utilizar operação atômica/transaction/CAS equivalente.

#### tokenGeneration

`tokenGeneration` identifica a geração persistida de access + refresh token.

O refresh só pode começar contra a geração observada.

O claim deve incluir:

`expectedTokenGeneration`

O commit de sucesso também deve incluir:

`expectedTokenGeneration`

e:

`refreshAttemptId`

Uma rotação bem-sucedida incrementa exatamente:

`tokenGeneration + 1`

Um processo atrasado nunca pode sobrescrever uma geração mais nova.

#### refreshAttemptId

Cada tentativa elegível recebe um identificador novo e opaco.

A geração será injetada.

A futura implementação deverá usar fonte criptograficamente segura ou UUID seguro equivalente.

Não usar:

`Math.random`

O identifier não conterá:

- refresh token;
- access token;
- seller id;
- merchant id;
- client secret.

#### Access token reutilizável

Um access token pode ser reutilizado quando:

`accessTokenExpiresAt > now + refreshSafetyWindowMs`

A comparação usa clock injetado.

No limite exato:

`accessTokenExpiresAt === now + refreshSafetyWindowMs`

o token já entra na política de refresh.

O coordinator não hardcodará seis horas.

Ele utiliza a expiração persistida da geração.

Para devolver token cached:

- descriptografa somente o access token;
- não descriptografa refresh token;
- não chama OAuth;
- não altera `tokenGeneration`;
- não altera estado.

#### TRANSIENT_ERROR

`TRANSIENT_ERROR` não significa credencial revogada.

Se o access token ainda estiver utilizável além da margem, ele poderá continuar sendo devolvido.

Quando refresh for necessário, nova tentativa só poderá ocorrer depois de:

`lastErrorAt + transientRetryDelayMs`

Antes desse instante:

`credential_refresh_backoff`

No limite exato, uma nova tentativa pode disputar claim.

Não haverá retry automático em loop dentro de uma mesma chamada.

#### REFRESHING

Quando outro processo já estiver em `REFRESHING` e a tentativa ainda for recente:

- não descriptografar o refresh token;
- não chamar OAuth;
- não usar a mesma geração para nova rotação;
- retornar estado lógico de refresh em andamento.

Erro estável previsto:

`credential_refresh_in_progress`

O coordinator não ficará fazendo polling nem sleep dentro da requisição.

#### REFRESHING stale

Uma tentativa é stale quando:

`now >= refreshStartedAt + refreshStaleAfterMs`

Uma tentativa stale NÃO retorna automaticamente para `ACTIVE`.

Também NÃO reutiliza automaticamente o refresh token antigo.

Não existe informação suficiente para saber se um processo anterior chegou a enviar o refresh token ao provedor antes de cair.

Portanto a recuperação conservadora será:

`REFRESHING -> ROTATION_UNCERTAIN`

por operação atômica condicionada ao mesmo:

- `tokenGeneration`;
- `refreshAttemptId`;
- `refreshStartedAt`.

Depois disso a credencial fica bloqueada para refresh automático.

#### Claim perdido por concorrência

Se `tryClaimRefresh` falhar porque outro processo alterou a credencial:

o coordinator não repetirá o claim em loop.

O store poderá devolver o snapshot atual.

Se a geração já avançou e existe nova credencial `ACTIVE` utilizável:

o coordinator pode devolver o access token da geração nova.

Se estiver `REFRESHING`:

retorna `credential_refresh_in_progress`.

Se estiver:

`ROTATION_UNCERTAIN`

ou:

`REAUTH_REQUIRED`

o coordinator respeita o novo estado e não chama OAuth.

#### Ordem segura do refresh

Depois de ganhar o claim:

1. confirmar snapshot e tentativa;
2. descriptografar o refresh token daquela geração;
3. executar no máximo uma chamada `refreshAccessToken`;
4. validar a identidade externa da resposta;
5. calcular a nova expiração usando `expires_in`;
6. criptografar novo access token;
7. criptografar novo refresh token;
8. validar coerência de `encryptionKeyVersion`;
9. persistir toda a nova geração de forma atômica;
10. somente depois retornar o novo access token.

Nunca chamar OAuth antes de possuir o claim.

#### Chamada OAuth

O coordinator chamará somente o port equivalente a:

`refreshAccessToken`

com:

- `clientId`;
- `clientSecret`;
- refresh token descriptografado da geração reclamada.

Ele não enviará:

- access token antigo;
- `salesChannelId`;
- `tokenGeneration`;
- `refreshAttemptId`;
- dados de merchant.

No máximo uma chamada OAuth por execução pública.

#### Validação da identidade depois do refresh

O `userId` devolvido pelo OAuth deverá coincidir exatamente com:

`SalesChannelCredential.authorizedExternalAccountId`

e:

`SalesChannel.externalAccountId`

Se houver divergência:

- não persistir os novos tokens;
- não alterar `externalAccountId`;
- não tentar anexar a credencial a outro seller;
- marcar a tentativa como `REAUTH_REQUIRED`, quando o CAS da tentativa ainda for válido;
- retornar erro sanitizado.

Como o refresh token antigo já pode ter sido consumido, a geração antiga não será reutilizada.

#### Nova expiração

A nova expiração será calculada depois de receber a resposta OAuth.

Regra:

`newAccessTokenExpiresAt = responseReceivedAt + token.expiresIn`

`responseReceivedAt` vem do clock injetado.

Não usar o horário de início da tentativa.

Não hardcodar `21600`.

Não hardcodar qualquer outra duração.

#### Criptografia da nova geração

Somente depois de:

- resposta OAuth bem-sucedida;
- identidade externa validada;

o coordinator criptografará:

- novo access token;
- novo refresh token.

Os dois valores formam uma única geração lógica.

As duas operações devem utilizar versão de chave coerente.

Se as duas criptografias retornarem versões diferentes:

a nova geração não pode ser persistida parcialmente.

Como o provedor já pode ter consumido o refresh token anterior:

o estado será tratado como `ROTATION_UNCERTAIN`.

#### Commit de rotação

A persistência do refresh bem-sucedido deverá ser uma única operação lógica atômica equivalente a:

`completeRefresh(...)`

O CAS deverá exigir:

- `salesChannelId`;
- status `REFRESHING`;
- `expectedTokenGeneration`;
- `refreshAttemptId`.

O commit deverá substituir como unidade:

- `accessTokenEncrypted`;
- `refreshTokenEncrypted`;
- `encryptionKeyVersion`;
- `tokenType`;
- `scope`;
- `accessTokenExpiresAt`;
- identidade autorizada validada;
- `tokenGeneration`.

E também:

- status volta para `ACTIVE`;
- `refreshAttemptId = null`;
- `refreshStartedAt = null`;
- `lastRotatedAt = responseReceivedAt`;
- `lastErrorCode = null`;
- `lastErrorAt = null`.

Não existe persistência parcial de apenas access token ou apenas refresh token.

#### Falha de persistência depois do OAuth

Se o OAuth respondeu com uma nova geração, mas o commit no storage:

- falha;
- lança exceção;
- perde o CAS;
- retorna resultado stale;

o coordinator NÃO pode voltar para o refresh token antigo.

A situação passa a ser considerada:

`ROTATION_UNCERTAIN`

O coordinator tentará registrar esse estado se ainda for possível identificar a tentativa.

Se nem essa gravação puder ser confirmada:

o erro retornado continuará sendo de rotação incerta.

Uma execução futura que encontrar `REFRESHING` stale também convergirá para `ROTATION_UNCERTAIN`.

#### Falha antes de chamar OAuth

Se o refresh token não puder ser descriptografado depois do claim:

nenhum refresh foi enviado ao provedor.

O coordinator deverá encerrar a tentativa sem chamar OAuth.

Para falhas operacionais recuperáveis de crypto/keyring, a geração pode ir para:

`TRANSIENT_ERROR`

e permanecer sujeita a backoff.

Nenhum token deve aparecer no erro.

#### invalid_grant

Quando o cliente OAuth retornar:

`oauthCode = invalid_grant`

o coordinator deverá considerar que a geração atual não pode continuar automaticamente.

Transição:

`REFRESHING -> REAUTH_REQUIRED`

Não tentar novamente o mesmo refresh token.

Não fazer retry interno.

Não tentar recuperar usando access/refresh token anterior.

#### HTTP 429

HTTP 429 será tratado como falha transitória controlada.

Transição prevista:

`REFRESHING -> TRANSIENT_ERROR`

O refresh token atual permanece associado à mesma geração.

Uma nova tentativa só poderá disputar claim depois do backoff configurado.

Não existe retry imediato dentro da mesma chamada.

#### Outros HTTP 4xx

Erros HTTP 4xx que não sejam `invalid_grant` serão tratados como falha operacional não ambígua da tentativa, preservando a geração.

Transição prevista:

`REFRESHING -> TRANSIENT_ERROR`

O código OAuth/status poderá ser guardado de forma sanitizada em `lastErrorCode`.

Nenhum body bruto será persistido.

#### HTTP 5xx

Falha 5xx acontece depois de uma requisição ter alcançado o provedor e não fornece garantia suficiente de que nenhuma rotação ocorreu internamente.

Política conservadora Marto:

`REFRESHING -> ROTATION_UNCERTAIN`

Não reutilizar automaticamente o refresh token antigo.

#### Falha de rede desconhecida

Erro de rede/transport desconhecido também será tratado conservadoramente quando não houver prova de que a requisição não foi enviada.

Transição:

`REFRESHING -> ROTATION_UNCERTAIN`

Não fazer retry automático.

#### Operações de falha no store

A transição de falha deverá usar operação CAS equivalente a:

`failRefresh(...)`

Ela deverá exigir:

- `salesChannelId`;
- `expectedTokenGeneration`;
- `refreshAttemptId`.

Status de destino permitido pela fronteira:

- `TRANSIENT_ERROR`;
- `ROTATION_UNCERTAIN`;
- `REAUTH_REQUIRED`.

Uma tentativa velha nunca pode alterar o estado de uma geração nova.

#### Estados bloqueados

`ROTATION_UNCERTAIN`:

- não fornece refresh automático;
- não tenta reutilizar refresh token;
- exige reconciliação ou política explícita de recuperação.

`REAUTH_REQUIRED`:

- não fornece refresh automático;
- exige novo authorization flow.

O coordinator não chama `MercadoLivreAuthorizationFlow` automaticamente.

Reconexão continua sendo fluxo explícito separado.

#### Erros estáveis previstos

A fronteira poderá expor códigos sanitizados equivalentes a:

`credential_input_invalid`

`credential_not_found`

`credential_channel_unavailable`

`credential_identity_mismatch`

`credential_state_invalid`

`credential_crypto_unavailable`

`credential_refresh_in_progress`

`credential_refresh_backoff`

`credential_refresh_conflict`

`credential_refresh_failed`

`credential_rotation_uncertain`

`credential_reauth_required`

Nenhum erro poderá conter:

- access token;
- refresh token;
- client secret;
- encrypted token;
- chave de criptografia;
- corpo OAuth bruto.

#### Não introduzir lock em memória

Mutex em memória não é suficiente.

A API poderá possuir múltiplos processos ou instâncias.

Portanto não serão aceitos como proteção única:

- boolean local;
- `Map` local;
- promise cache local;
- mutex apenas em processo;
- variável global.

A proteção real está no CAS persistente.

#### Redis

Redis não será adicionado nesta fronteira.

BullMQ não participa desta fronteira.

Se um mecanismo distribuído adicional vier a ser necessário no futuro, ele será uma otimização complementar.

A correção da rotação não pode depender dele.

#### Migration

O schema de `SalesChannelCredential` já contém os campos necessários para modelar a coordenação.

A migration existente continua não aplicada.

Este checkpoint não altera:

`schema.prisma`

e não cria migration nova.

#### Arquivos planejados

Primeiro RED futuro:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-access-token-coordinator.spec.ts`

Depois do RED:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-access-token-coordinator.ts`

Nenhum repository Prisma concreto será criado junto com o coordinator puro.

#### 60 contratos previstos para o primeiro ciclo TDD

1. rejeita `salesChannelId` vazio antes de consultar o store.
2. carrega o snapshot da credencial no máximo uma vez no caminho cached normal.
3. credencial inexistente falha sem crypto e sem OAuth.
4. canal de tipo diferente de `MERCADO_LIVRE` não fornece token.
5. canal que não esteja `ACTIVE` não fornece token.
6. divergência entre `externalAccountId` e `authorizedExternalAccountId` bloqueia a credencial.
7. `ACTIVE` com access token além da margem retorna token cached.
8. caminho cached descriptografa somente access token e não refresh token.
9. validade cached utiliza clock injetado.
10. validade cached utiliza `refreshSafetyWindowMs` configurado.
11. no limite exato da margem o caminho entra em refresh.
12. decisão cached usa `accessTokenExpiresAt` persistido e não duração hardcoded.
13. `REAUTH_REQUIRED` bloqueia antes de crypto/OAuth.
14. `ROTATION_UNCERTAIN` bloqueia antes de crypto/OAuth.
15. `REFRESHING` recente retorna `credential_refresh_in_progress` sem OAuth.
16. `REFRESHING` stale no limite exato tenta transição atômica para `ROTATION_UNCERTAIN`.
17. `REFRESHING` stale nunca reutiliza o refresh token nem chama OAuth.
18. `REFRESHING` malformado sem tentativa/horário válido não chama OAuth.
19. `TRANSIENT_ERROR` ainda com access token utilizável pode devolver token cached.
20. `TRANSIENT_ERROR` que precisa refresh respeita `transientRetryDelayMs`.
21. no limite exato do backoff `TRANSIENT_ERROR` volta a ser elegível para claim.
22. `ACTIVE` dentro da margem torna-se elegível para claim.
23. `refreshAttemptId` só é gerado quando refresh realmente é necessário.
24. gerador de `refreshAttemptId` é chamado no máximo uma vez por tentativa.
25. claim recebe geração esperada, attempt id e horário de início.
26. claim somente considera estados elegíveis `ACTIVE` ou `TRANSIENT_ERROR`.
27. refresh token não é descriptografado antes de o claim ser obtido.
28. claim perdido por concorrência não chama OAuth com a geração antiga.
29. claim perdido para geração nova `ACTIVE` utilizável pode devolver o token mais novo.
30. claim perdido para estado `REFRESHING` retorna refresh em andamento.
31. claim perdido para estado bloqueado respeita `ROTATION_UNCERTAIN` ou `REAUTH_REQUIRED`.
32. coordinator não entra em loop tentando adquirir claim repetidamente.
33. refresh OAuth recebe somente client id, client secret e refresh token da geração reclamada.
34. refresh OAuth não recebe access token nem contexto interno do Marto.
35. cada execução pública realiza no máximo uma chamada OAuth de refresh.
36. caminho cached válido realiza zero chamadas OAuth.
37. `userId` da resposta refresh deve coincidir com `authorizedExternalAccountId`.
38. `userId` da resposta refresh também deve coincidir com `SalesChannel.externalAccountId`.
39. identity mismatch tenta marcar a tentativa como `REAUTH_REQUIRED`.
40. identity mismatch nunca persiste os novos tokens recebidos.
41. nova expiração usa clock depois da resposta OAuth mais `expiresIn`.
42. nova expiração utiliza exatamente o `expiresIn` recebido e não hardcode.
43. novos access/refresh tokens só são criptografados depois da validação de identidade.
44. access e refresh criptografados precisam produzir a mesma `encryptionKeyVersion`.
45. commit de sucesso usa CAS com geração esperada e `refreshAttemptId`.
46. commit de sucesso incrementa `tokenGeneration` exatamente em um.
47. sucesso volta para `ACTIVE` e limpa tentativa/erro.
48. sucesso persiste access, refresh, metadados e expiração como uma única geração lógica.
49. novo refresh token substitui o anterior e o refresh token antigo nunca é retornado/reutilizado.
50. resultado público devolve access token/metadados, nunca refresh token.
51. `invalid_grant` leva a `REAUTH_REQUIRED` sem retry interno.
52. HTTP 429 leva a `TRANSIENT_ERROR` sem retry imediato.
53. outro HTTP 4xx não-`invalid_grant` leva a `TRANSIENT_ERROR` controlado.
54. HTTP 5xx leva a `ROTATION_UNCERTAIN`.
55. erro de rede desconhecido/ambíguo leva a `ROTATION_UNCERTAIN`.
56. falha ao descriptografar refresh antes do OAuth não chama OAuth e encerra a tentativa com estado seguro.
57. falha ao criptografar nova geração depois de OAuth bem-sucedido leva a `ROTATION_UNCERTAIN`.
58. falha/stale no commit depois de OAuth bem-sucedido não volta para a geração antiga e resulta em rotação incerta.
59. transição de falha usa CAS de geração + attempt id e não sobrescreve geração mais nova.
60. coordinator permanece sem Prisma, Nest, ConfigService, process.env, fetch, axios, Redis, BullMQ, logs, sleep/polling e retry loop interno.

#### Fronteira de segurança

A implementação futura nunca deverá logar:

- access token;
- refresh token;
- client secret;
- tokens criptografados;
- chave de criptografia;
- body OAuth contendo segredo.

A implementação pura também não deverá importar:

- Prisma;
- NestJS;
- `ConfigService`;
- Redis;
- BullMQ.

#### Fora desta fronteira

Ainda NÃO será criado:

- repository Prisma concreto;
- transaction Prisma concreta;
- Redis lock;
- mutex distribuído;
- `MercadoLivreOAuthFetchTransport`;
- controller;
- endpoint;
- cron;
- worker de refresh;
- job BullMQ;
- retry scheduler;
- persistência inicial do AuthorizationFlow;
- autorização real;
- segredo real;
- conexão real com Mercado Livre;
- sync autenticado real.

#### Ordem depois deste checkpoint

Depois de auditar e publicar este desenho:

1. criar somente a spec RED com os 60 contratos;
2. manter o source inexistente;
3. comprovar RED;
4. criar o coordinator puro mínimo;
5. obter GREEN focado;
6. executar auditoria adversarial;
7. corrigir somente gaps reais;
8. rodar suíte completa;
9. rodar build;
10. registrar checkpoint final;
11. auditar;
12. commit protegido;
13. verificar remoto;
14. push protegido.

Somente depois disso será desenhada a implementação concreta do store/CAS e sua integração com Prisma.

A migration de `SalesChannelCredential` continua não aplicada.

---

### Checkpoint final — MercadoLivreAccessTokenCoordinator

O passo 7 da sequência OAuth Mercado Livre foi implementado e validado:

`access/refresh coordinator com proteção contra concorrência`

Base documental publicada:

`a85578c2436e67b3f6aab46ab9a79c66b7156a76` — `docs(integrations): define access token coordinator Mercado Livre`

#### Arquivos implementados

Spec:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-access-token-coordinator.spec.ts`

Source:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-access-token-coordinator.ts`

#### Spec final

SHA256:

`94da67fdd12690b34f91ec9481406cbde587437630fe70f429e6b3770a457a7b`

Git blob:

`6c4bb4ba09cc94e13b46bcbd667eb5ed87ee747f`

A spec final contém:

- 60 contratos originalmente planejados;
- 6 contratos adversariais adicionais;
- total de 66 testes focados.

#### Source final

SHA256:

`d17d4041254dd3e315d3393ada96cf225987e54fb25ca9c450c5f64488451526`

Git blob:

`91011267bddb56828c4ce2fffe0f7c9d2d3a3888`

#### Ciclo RED

Antes da existência do source:

- 1 suite falhou;
- 60/60 testes falharam;
- causa controlada:
  `Cannot find module './mercado-livre-access-token-coordinator'`.

Isso confirmou que os contratos estavam efetivamente em RED antes da implementação.

#### Primeiro GREEN

Depois da implementação mínima do coordinator puro:

- 1/1 suite PASS;
- 60/60 contratos PASS.

Nenhum contrato da spec RED original foi alterado para obter GREEN.

#### Auditoria adversarial

Foram adicionados os testes 61 a 66.

A primeira execução adversarial resultou em:

- 63 PASS;
- 3 FAIL;
- 66 total.

Os três gaps reais encontrados foram:

1. após perder o claim, o coordinator poderia aceitar snapshot de outro `salesChannelId`;
2. após perder o claim, o coordinator poderia aceitar outra identidade externa coerente internamente, mas diferente da identidade original;
3. após perder o claim, uma credencial `ACTIVE` utilizável da mesma `tokenGeneration` poderia ser tratada como se fosse uma geração nova.

#### Correções adversariais

O handoff depois de perder o claim passou a manter vínculo explícito com o snapshot originalmente reclamado.

Agora:

- `salesChannelId` precisa permanecer exatamente o mesmo;
- `externalAccountId` precisa permanecer exatamente o mesmo;
- `authorizedExternalAccountId` precisa permanecer exatamente o mesmo;
- geração menor que a original é rejeitada;
- geração igual à original não pode ser tratada como geração nova;
- somente `tokenGeneration` maior pode fornecer uma credencial `ACTIVE` nova e utilizável.

Depois das correções:

- 1/1 suite focada PASS;
- 66/66 testes PASS.

#### Build TypeScript

A primeira validação global encontrou somente um erro de narrowing TypeScript.

O runtime já chegava a `refreshClaimedGeneration` apenas com:

- `ACTIVE`;
- `TRANSIENT_ERROR`.

Entretanto o compilador ainda enxergava:

`MercadoLivreCredentialStatus`

como união mais ampla.

Foi adicionada uma guarda explícita local:

`ACTIVE | TRANSIENT_ERROR`

antes de preencher `expectedStatus` do claim.

Nenhuma regra de negócio foi alterada por essa correção.

Depois do narrowing explícito:

- 66/66 testes focados PASS;
- suíte completa da API PASS;
- build Nest/TypeScript PASS.

#### Validação global final

Resultado final:

- 19/19 test suites PASS;
- 350/350 testes PASS;
- API build PASS;
- 66/66 contratos focados PASS.

#### Proteção contra concorrência

A correção continua baseada em CAS persistente e não em mutex local.

O coordinator usa abstrações equivalentes a:

- `load`;
- `tryClaimRefresh`;
- `completeRefresh`;
- `failRefresh`.

A exclusividade lógica continua vinculada a:

- `salesChannelId`;
- `expectedTokenGeneration`;
- `refreshAttemptId`;
- status elegível.

#### Estados de credencial preservados

A implementação continua respeitando:

- `ACTIVE`;
- `REFRESHING`;
- `TRANSIENT_ERROR`;
- `ROTATION_UNCERTAIN`;
- `REAUTH_REQUIRED`.

Políticas principais:

- access token válido além da margem pode ser reutilizado;
- limite exato da margem entra em refresh;
- `REFRESHING` recente não inicia outro refresh;
- `REFRESHING` stale converge conservadoramente para `ROTATION_UNCERTAIN`;
- `invalid_grant` converge para `REAUTH_REQUIRED`;
- HTTP 429 converge para `TRANSIENT_ERROR`;
- outros HTTP 4xx não-`invalid_grant` convergem para `TRANSIENT_ERROR`;
- HTTP 5xx converge para `ROTATION_UNCERTAIN`;
- erro de rede ambíguo converge para `ROTATION_UNCERTAIN`;
- falha depois de OAuth possivelmente consumido nunca reutiliza cegamente a geração antiga.

#### Rotação

Refresh bem-sucedido:

- valida `userId` contra a identidade autorizada;
- valida também contra `SalesChannel.externalAccountId`;
- usa o `expiresIn` retornado pelo OAuth;
- calcula expiração a partir do clock depois da resposta;
- criptografa access e refresh token;
- exige mesma `encryptionKeyVersion`;
- persiste uma única nova geração lógica;
- incrementa `tokenGeneration` exatamente em um;
- limpa estado de tentativa/erro no commit;
- nunca retorna refresh token publicamente.

#### Segurança

O coordinator continua puro e sem infraestrutura concreta.

O source permanece sem:

- Prisma;
- NestJS;
- `ConfigService`;
- `process.env`;
- `fetch`;
- axios;
- Redis;
- BullMQ;
- logs de segredo;
- polling;
- sleep;
- retry loop interno.

O coordinator também não:

- cria `SalesChannel`;
- executa authorization-code flow;
- sincroniza pedidos;
- aplica migration;
- lê credencial real;
- faz chamada real ao Mercado Livre.

#### Prisma / Redis / migration

Nenhum repository Prisma concreto foi criado.

Nenhum lock Redis foi criado.

Redis continua não sendo requisito de corretude desta fronteira.

A migration de `SalesChannelCredential` continua não aplicada.

#### Estado do passo 7

O passo 7 está implementado e validado em nível de componente puro.

Ainda não existe integração concreta do coordinator com Prisma.

Ainda não existe uso de credencial real.

Ainda não existe refresh OAuth real através deste coordinator.

Ainda não existe autorização real de conta.

#### Próxima fronteira

Depois da publicação deste checkpoint e do código validado:

`passo 8 — persistência/concurrency da rotação e testes de falha no adapter/store concreto`

A implementação concreta deverá preservar integralmente:

- CAS por geração;
- binding de `salesChannelId`;
- binding de identidade externa;
- `refreshAttemptId`;
- atomicidade da nova geração;
- estados conservadores de falha.

Somente depois da validação do store concreto a sequência poderá avançar para credenciais reais.

---

## Passo 8 — Prisma credential store Mercado Livre

Objetivo:

implementar a fronteira concreta de persistência usada pelo
MercadoLivreAccessTokenCoordinator para leitura e rotação segura
de SalesChannelCredential.

Este passo permanece anterior ao uso de credenciais reais.

### Estado confirmado do repositório

O modelo SalesChannelCredential já existe em:

packages/db/prisma/schema.prisma

A migration correspondente já está versionada em:

packages/db/prisma/migrations/20261031135015_add_sales_channel_credential/migration.sql

A existência do arquivo de migration no Git não significa, por si só,
que a migration esteja aplicada em qualquer banco específico.

Este passo não executará prisma migrate deploy, prisma migrate dev,
db push nem qualquer alteração no banco real.

A API já possui:

apps/api/src/common/prisma/prisma.service.ts

e:

apps/api/src/common/prisma/prisma.module.ts

PrismaModule é global e PrismaService estende PrismaClient.

### Arquivos planejados

Implementação:

apps/api/src/modules/integrations/mercado-livre/mercado-livre-prisma-credential.store.ts

Testes:

apps/api/src/modules/integrations/mercado-livre/mercado-livre-prisma-credential.store.spec.ts

Classe planejada:

MercadoLivrePrismaCredentialStore

Contrato implementado:

MercadoLivreCredentialStorePort

definido em:

apps/api/src/modules/integrations/mercado-livre/mercado-livre-access-token-coordinator.ts

### Responsabilidade

O store será responsável somente por:

- carregar snapshot persistido;
- tentar claim atômico de uma geração;
- persistir geração rotacionada;
- persistir término por falha;
- devolver snapshot atual quando um CAS perder.

O store não será responsável por:

- descriptografar token;
- criptografar token;
- chamar OAuth;
- decidir janela de refresh;
- decidir backoff;
- gerar refreshAttemptId;
- gerar datas;
- criar SalesChannel;
- executar authorization-code flow;
- sincronizar pedidos;
- aplicar migration;
- fazer retry interno;
- fazer polling;
- usar Redis.

### Regra central

Nenhuma mutação poderá usar:

SELECT seguido de UPDATE incondicional.

As mutações deverão usar compare-and-set persistente por meio de
uma única operação condicional do banco.

Com Prisma, a operação planejada é updateMany com filtro completo
de pré-condição.

count = 1 significa CAS adquirido.

count = 0 significa CAS perdido.

Nunca haverá retry automático do mesmo CAS dentro do store.

### load

Assinatura lógica:

load(salesChannelId)

A leitura deverá buscar SalesChannelCredential pela chave única
salesChannelId e carregar somente o contexto necessário de SalesChannel.

O snapshot resultante deverá conter:

- salesChannelId;
- SalesChannel.type;
- SalesChannel.status;
- SalesChannel.externalAccountId;
- credential.status;
- accessTokenEncrypted;
- refreshTokenEncrypted;
- encryptionKeyVersion;
- tokenType;
- scope;
- accessTokenExpiresAt;
- authorizedExternalAccountId;
- tokenGeneration;
- refreshAttemptId;
- refreshStartedAt;
- lastRotatedAt quando necessário ao mapeamento;
- lastErrorCode;
- lastErrorAt.

O port atualmente não expõe lastRotatedAt no snapshot público,
portanto o adapter não deverá ampliar silenciosamente o contrato.

Credencial inexistente deverá resultar em undefined.

O store nunca retornará token descriptografado.

### tryClaimRefresh

O claim deverá ser uma única mutação condicional.

Pré-condições mínimas no credential:

- salesChannelId igual ao solicitado;
- tokenGeneration igual a expectedTokenGeneration;
- status igual a expectedStatus;
- refreshAttemptId nulo;
- refreshStartedAt nulo.

expectedStatus só poderá representar:

- ACTIVE;
- TRANSIENT_ERROR.

Como proteção adicional contra TOCTOU entre load e claim,
o filtro deverá exigir que a relação SalesChannel continue:

- type = MERCADO_LIVRE;
- status = ACTIVE.

O claim não deverá alterar:

- accessTokenEncrypted;
- refreshTokenEncrypted;
- encryptionKeyVersion;
- tokenGeneration;
- identidade autorizada;
- expiração;
- tokenType;
- scope.

O claim deverá alterar somente o estado da tentativa:

- status = REFRESHING;
- refreshAttemptId = input.refreshAttemptId;
- refreshStartedAt = input.refreshStartedAt.

lastErrorCode e lastErrorAt anteriores poderão permanecer durante
REFRESHING.

Em sucesso:

count = 1

retorno:

claimed = true

Não é necessária uma leitura posterior.

Em conflito:

count = 0

o store deverá executar uma leitura atual e retornar:

claimed = false
current = snapshot atual, quando existir.

Essa leitura posterior é somente observacional.

Ela não transforma o CAS em SELECT + UPDATE.

### concorrência do claim

Duas instâncias podem ler a mesma geração ACTIVE.

Ambas podem tentar o mesmo tipo de claim.

Somente uma operação updateMany poderá encontrar simultaneamente:

- geração esperada;
- estado esperado;
- refreshAttemptId nulo;
- refreshStartedAt nulo.

A primeira muda a linha para REFRESHING.

A segunda recebe count = 0.

A segunda não pode executar OAuth usando a geração antiga.

### completeRefresh

completeRefresh representa o commit atômico da nova geração
depois que o OAuth já respondeu.

Antes de escrever, o adapter deverá validar defensivamente:

newTokenGeneration =
expectedTokenGeneration + 1

Qualquer outro valor deverá falhar antes da mutação.

O CAS deverá exigir no credential:

- salesChannelId esperado;
- status = REFRESHING;
- tokenGeneration = expectedTokenGeneration;
- refreshAttemptId exatamente igual ao claim vencedor;
- authorizedExternalAccountId igual à identidade esperada.

Como proteção contra alteração concorrente de identidade,
o filtro também deverá exigir que SalesChannel.externalAccountId
continue igual a authorizedExternalAccountId.

SalesChannel.type deverá continuar MERCADO_LIVRE.

### regra importante sobre PAUSED / DISCONNECTED

completeRefresh NÃO deverá exigir:

SalesChannel.status = ACTIVE

Motivo:

o provider pode já ter consumido o refresh token e devolvido uma nova
geração antes de outro processo pausar ou desconectar logicamente o canal.

Depois que a rotação OAuth pode ter ocorrido, perder a persistência
do novo refresh token é mais perigoso do que persistir a nova geração.

Portanto:

- ACTIVE é requisito para iniciar um novo claim;
- ACTIVE não é requisito para terminar com segurança uma rotação
  que já pode ter ocorrido no provider.

### escrita atômica de completeRefresh

Uma única operação deverá substituir a geração inteira:

- status = ACTIVE;
- accessTokenEncrypted = novo valor;
- refreshTokenEncrypted = novo valor;
- encryptionKeyVersion = nova versão;
- tokenType = novo valor;
- scope = novo valor ou null quando ausente;
- accessTokenExpiresAt = nova expiração;
- authorizedExternalAccountId = identidade validada;
- tokenGeneration = newTokenGeneration;
- refreshAttemptId = null;
- refreshStartedAt = null;
- lastRotatedAt = input.lastRotatedAt;
- lastErrorCode = null;
- lastErrorAt = null.

Não haverá escrita parcial de access token e refresh token.

Não haverá atualização separada de tokenGeneration.

Não haverá persistência do access token antes do refresh token.

### completeRefresh perdido

Se updateMany retornar count = 0:

- nenhum campo poderá ser reescrito;
- o store deverá carregar o snapshot atual;
- retorno committed = false;
- current deverá refletir a observação posterior quando existir.

O store não tentará corrigir o conflito.

O coordinator decidirá o estado conservador.

### failRefresh

failRefresh encerra um claim que ainda pertence à mesma geração
e ao mesmo refreshAttemptId.

O CAS deverá exigir:

- salesChannelId esperado;
- status = REFRESHING;
- tokenGeneration = expectedTokenGeneration;
- refreshAttemptId exatamente igual.

Quando expectedRefreshStartedAt estiver presente,
o filtro também deverá exigir igualdade exata de refreshStartedAt.

Esse campo adicional protege a transição de REFRESHING stale.

### escrita de failRefresh

Em sucesso, uma única mutação deverá:

- definir status = targetStatus;
- definir lastErrorCode;
- definir lastErrorAt = errorAt;
- limpar refreshAttemptId;
- limpar refreshStartedAt.

failRefresh NÃO deverá alterar:

- accessTokenEncrypted;
- refreshTokenEncrypted;
- encryptionKeyVersion;
- tokenGeneration;
- tokenType;
- scope;
- accessTokenExpiresAt;
- authorizedExternalAccountId;
- lastRotatedAt.

Os estados de destino permitidos continuam sendo:

- TRANSIENT_ERROR;
- ROTATION_UNCERTAIN;
- REAUTH_REQUIRED.

### failRefresh perdido

Se count = 0:

- nenhuma tentativa de sobrescrever a linha;
- nenhuma segunda mutação;
- nenhuma redução de geração;
- leitura observacional do snapshot atual;
- retorno committed = false.

Um failRefresh antigo nunca poderá sobrescrever uma geração nova.

### stale REFRESHING

A transição:

REFRESHING -> ROTATION_UNCERTAIN

para tentativa stale deverá usar simultaneamente:

- salesChannelId;
- expectedTokenGeneration;
- refreshAttemptId;
- expectedRefreshStartedAt.

Isso impede que um observador antigo marque como incerta
uma tentativa diferente.

### monotonicidade

tokenGeneration é monotônico.

O store nunca:

- decrementa tokenGeneration;
- mantém a mesma geração em completeRefresh bem-sucedido;
- aceita salto arbitrário de geração;
- transforma geração antiga em geração atual.

Somente completeRefresh bem-sucedido altera tokenGeneration.

Incremento permitido:

N -> N + 1

### identidade

O store não decide qual conta Mercado Livre está autorizada.

A identidade vem do coordinator já validada.

Porém o adapter deverá usar a identidade também como condição CAS
em completeRefresh para impedir sobrescrita caso a identidade
persistida ou SalesChannel.externalAccountId tenha mudado
concorrentemente.

O store nunca altera SalesChannel.externalAccountId.

### atomicidade

Não será mantida transação aberta durante:

- descriptografia;
- chamada OAuth;
- criptografia;
- espera de rede.

Cada transição persistente é uma operação curta e atômica.

Não há necessidade de lock distribuído Redis para corretude.

O banco é a autoridade do CAS.

### uso de Prisma

A implementação concreta poderá importar:

- PrismaService;
- tipos/enums gerados pelo Prisma;
- tipos do MercadoLivreAccessTokenCoordinator.

Isso é permitido porque este arquivo será um adapter de infraestrutura,
não o coordinator puro.

O coordinator continuará sem importar Prisma.

### retorno de current depois de CAS perdido

Quando uma mutação retornar count = 0,
o store poderá chamar load uma única vez.

O snapshot retornado pode já representar uma evolução posterior.

Isso é aceitável.

O coordinator já trata de forma conservadora:

- REFRESHING;
- ACTIVE de geração realmente maior;
- TRANSIENT_ERROR;
- ROTATION_UNCERTAIN;
- REAUTH_REQUIRED;
- regressão de geração;
- mudança de salesChannelId;
- mudança de identidade.

### ausência de retry

Nenhum dos métodos:

- tryClaimRefresh;
- completeRefresh;
- failRefresh

terá loop interno.

Nenhum deles repetirá updateMany após count = 0.

Nenhum deles dormirá ou fará polling.

### logs e segredos

O store não deverá registrar:

- accessTokenEncrypted;
- refreshTokenEncrypted;
- client secret;
- token plaintext;
- payload OAuth.

Preferencialmente o store não terá logging neste passo.

### testes RED planejados

A spec do store deverá nascer antes da implementação.

Os contratos deverão cobrir no mínimo:

#### load

1. credencial inexistente retorna undefined;
2. snapshot é mapeado com contexto de SalesChannel;
3. nenhum token é descriptografado;
4. somente os campos necessários são expostos.

#### claim

5. claim usa salesChannelId;
6. claim usa expectedTokenGeneration;
7. claim usa expectedStatus;
8. claim exige refreshAttemptId nulo;
9. claim exige refreshStartedAt nulo;
10. claim exige SalesChannel MERCADO_LIVRE;
11. claim exige SalesChannel ACTIVE;
12. claim escreve REFRESHING;
13. claim escreve attempt id recebido;
14. claim escreve startedAt recebido;
15. claim não altera tokenGeneration;
16. claim vencedor retorna claimed = true;
17. claim vencedor não faz leitura posterior;
18. claim perdido retorna claimed = false;
19. claim perdido faz no máximo uma leitura observacional;
20. claim perdido nunca tenta segundo update.

#### completeRefresh

21. exige status REFRESHING;
22. exige geração esperada;
23. exige refreshAttemptId esperado;
24. exige identidade autorizada esperada;
25. exige SalesChannel.type MERCADO_LIVRE;
26. exige SalesChannel.externalAccountId ainda compatível;
27. não exige SalesChannel.status ACTIVE;
28. rejeita newTokenGeneration diferente de N + 1;
29. persiste access e refresh token na mesma mutação;
30. persiste nova encryptionKeyVersion;
31. persiste expiresAt;
32. persiste tokenType;
33. scope ausente vira null;
34. incrementa geração exatamente em um;
35. limpa attempt id;
36. limpa startedAt;
37. limpa último erro;
38. atualiza lastRotatedAt;
39. sucesso retorna committed = true;
40. sucesso não faz leitura posterior;
41. conflito retorna committed = false;
42. conflito não tenta segundo update;
43. conflito faz no máximo uma leitura observacional.

#### failRefresh

44. exige status REFRESHING;
45. exige geração esperada;
46. exige refreshAttemptId esperado;
47. inclui expectedRefreshStartedAt quando fornecido;
48. não inclui startedAt extra quando não fornecido;
49. grava somente status de destino permitido;
50. grava lastErrorCode;
51. grava lastErrorAt;
52. limpa attempt id;
53. limpa startedAt;
54. preserva tokens;
55. preserva tokenGeneration;
56. preserva identidade;
57. sucesso retorna committed = true;
58. conflito retorna committed = false;
59. conflito nunca tenta segundo update;
60. conflito faz no máximo uma leitura observacional.

#### adversarial / concorrência

61. segundo claim da mesma geração perde;
62. complete com geração stale perde;
63. complete com attempt id stale perde;
64. complete não sobrescreve identidade alterada;
65. fail de geração stale perde;
66. fail de attempt id stale perde;
67. stale fail com refreshStartedAt diferente perde;
68. CAS perdido nunca produz mutação compensatória;
69. store não usa Redis;
70. store não usa sleep, polling ou retry loop.

### estratégia de teste

A primeira camada será unitária e determinística.

PrismaService será substituído por um mock mínimo do delegate necessário.

Os testes deverão provar exatamente:

- filtros enviados ao updateMany;
- dados enviados ao updateMany;
- interpretação de count;
- número de chamadas;
- ausência de segunda mutação;
- leitura observacional somente quando o CAS perder.

Não será necessário banco real para o primeiro GREEN.

O comportamento atômico de updateMany é a primitiva escolhida
para o CAS concreto.

Teste contra banco real poderá ser adicionado depois,
quando a migration puder ser aplicada de forma controlada.

### fora deste passo

Este passo não:

- aplica migration;
- conecta conta Mercado Livre;
- lê secrets reais;
- cria controller;
- cria rota OAuth;
- registra credencial real;
- chama OAuth real;
- altera o authorization flow;
- altera sync de pedidos;
- altera Marto Ops;
- usa Redis.

### sequência do Passo 8

8.1 — publicar este desenho de persistência.

8.2 — criar spec RED do MercadoLivrePrismaCredentialStore.

8.3 — confirmar RED por ausência da implementação.

8.4 — implementar somente o store Prisma.

8.5 — obter GREEN dos contratos do store.

8.6 — executar auditoria adversarial do CAS.

8.7 — executar suíte completa da API e build.

8.8 — registrar checkpoint final.

8.9 — commit e push protegidos.

Somente depois disso será avaliada a aplicação controlada da migration
e qualquer uso de credencial real.

---

### Checkpoint final — Prisma credential store Mercado Livre

O Passo 8 implementou e validou a fronteira concreta de persistência
usada pelo MercadoLivreAccessTokenCoordinator.

Implementação:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-prisma-credential.store.ts`

Spec:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-prisma-credential.store.spec.ts`

#### Base

O Passo 8 foi iniciado sobre:

`2d9d62c630f4b82d430732bfb2988ad5aabe1850`

`feat(integrations): adiciona access token coordinator Mercado Livre`

O desenho inicial do Passo 8 adicionou 641 linhas ao
INTEGRATION_MASTER.md antes da implementação.

#### Ciclo RED

A spec foi criada antes do source.

Spec RED inicial:

SHA256:

`44fa45062b1f4c1e7b7ad8d22f7ba9c013695bba1efd66a845f5e89826a1ea88`

Git blob:

`2daaab0d8a3862142534b7616f643805f6118a6a`

Resultado:

- 1/1 suite FAIL;
- 70/70 testes FAIL;
- causa controlada:
  `Cannot find module './mercado-livre-prisma-credential.store'`.

O RED foi obtido sem erro TypeScript da spec.

#### Primeiro GREEN

Foi criado somente:

`mercado-livre-prisma-credential.store.ts`

A spec RED permaneceu congelada durante a primeira implementação.

Primeiro GREEN:

- 1/1 suite PASS;
- 70/70 testes PASS.

Source GREEN:

SHA256:

`f771dab0efa4955b31fdf6c96b750a4f58edf27134d88fc6e433b7857773fafc`

Git blob:

`ee78db054395b46917e3cbf73189beda4b794d95`

#### Auditoria adversarial

Depois do primeiro GREEN foram adicionados 20 contratos adversariais,
elevando a spec de 70 para 90 contratos.

A auditoria cobriu adicionalmente:

- conjunto mínimo de campos do claim;
- conjunto exato das pré-condições CAS;
- rejeição de count maior que um;
- desaparecimento da credencial entre CAS perdido e leitura observacional;
- completeRefresh sem dependência de SalesChannel.status ACTIVE;
- escrita completa e única da nova geração;
- rejeição de mesma geração;
- rejeição de regressão de geração;
- rejeição de overflow inseguro de geração;
- failRefresh sem dependência do status atual do SalesChannel;
- ausência de mutação compensatória;
- vínculo da leitura observacional ao mesmo salesChannelId;
- cópias defensivas de Date;
- ausência de create, upsert, delete, update simples, raw SQL,
  transaction própria e PrismaClient independente;
- sentinelas after-commit obrigatoriamente nulas.

Resultado adversarial:

- 1/1 suite PASS;
- 90/90 testes PASS.

Spec adversarial final:

SHA256:

`69303f8b56883d9632d9c9c1494c6f88556ff196cf2f074998d3d038af8abd11`

Git blob:

`cfa7e81ffcc7b8c709a4864ddaec65f766880341`

O source não precisou ser alterado para passar a auditoria adversarial.

#### load

O store implementa leitura por:

`salesChannelId`

e carrega somente o snapshot necessário ao coordinator.

A leitura inclui contexto de SalesChannel:

- type;
- status;
- externalAccountId.

Tokens permanecem criptografados.

O store não descriptografa segredo.

Credencial inexistente retorna undefined.

Datas expostas pelo snapshot são copiadas defensivamente.

#### tryClaimRefresh

O claim usa uma única chamada:

`updateMany`

com compare-and-set persistente.

O filtro exige:

- salesChannelId;
- expected tokenGeneration;
- expected credential status;
- refreshAttemptId = null;
- refreshStartedAt = null;
- SalesChannel.type = MERCADO_LIVRE;
- SalesChannel.status = ACTIVE.

O claim vencedor grava somente:

- status = REFRESHING;
- refreshAttemptId;
- refreshStartedAt.

`count = 1` significa claim adquirido.

`count = 0` significa claim perdido.

Claim perdido realiza no máximo uma leitura observacional.

Não existe segundo update automático.

#### completeRefresh

O commit da nova geração usa uma única chamada:

`updateMany`

e exige:

- salesChannelId;
- status = REFRESHING;
- expected tokenGeneration;
- refreshAttemptId vencedor;
- authorizedExternalAccountId;
- SalesChannel.type = MERCADO_LIVRE;
- SalesChannel.externalAccountId ainda compatível.

completeRefresh não exige SalesChannel.status ACTIVE.

Essa regra é intencional porque o provider pode já ter consumido
o refresh token antes de uma pausa ou desconexão lógica concorrente.

A implementação valida antes do Prisma:

`newTokenGeneration = expectedTokenGeneration + 1`

e rejeita:

- mesma geração;
- regressão;
- salto arbitrário;
- overflow fora de inteiro seguro;
- sentinelas after-commit incompatíveis.

A nova geração é persistida em uma única mutação contendo:

- novo accessTokenEncrypted;
- novo refreshTokenEncrypted;
- nova encryptionKeyVersion;
- tokenType;
- scope;
- accessTokenExpiresAt;
- authorizedExternalAccountId;
- tokenGeneration N + 1;
- refreshAttemptId = null;
- refreshStartedAt = null;
- lastRotatedAt;
- lastErrorCode = null;
- lastErrorAt = null;
- status = ACTIVE.

Não existe persistência parcial dos tokens.

#### failRefresh

failRefresh usa compare-and-set por:

- salesChannelId;
- status = REFRESHING;
- tokenGeneration;
- refreshAttemptId.

Quando fornecido, também exige:

- expectedRefreshStartedAt.

Estados de destino permitidos:

- TRANSIENT_ERROR;
- ROTATION_UNCERTAIN;
- REAUTH_REQUIRED.

Uma mutação bem-sucedida grava somente:

- status de destino;
- lastErrorCode;
- lastErrorAt;
- refreshAttemptId = null;
- refreshStartedAt = null.

Tokens, geração, identidade e metadata da geração anterior
não são sobrescritos pelo failRefresh.

#### CAS e concorrência

As três mutações são curtas.

Não existe:

- SELECT seguido de UPDATE incondicional;
- mutex local como requisito de corretude;
- lock Redis;
- retry loop interno;
- polling;
- sleep;
- transação aberta durante OAuth;
- mutação compensatória depois de CAS perdido.

O banco será a autoridade do compare-and-set.

O adapter interpreta:

- count = 1 como sucesso;
- count = 0 como conflito;
- count maior que um como estado impossível e erro.

Depois de count = 0, ocorre no máximo uma leitura observacional
do snapshot atual.

#### Primitivas de persistência

A implementação usa apenas as primitivas necessárias:

- findUnique;
- updateMany.

Não cria PrismaClient independente.

Não usa:

- create;
- createMany;
- upsert;
- delete;
- deleteMany;
- update simples;
- raw SQL;
- $transaction.

#### Fronteiras preservadas

O Prisma store não:

- chama OAuth;
- criptografa;
- descriptografa;
- gera refreshAttemptId;
- decide janela de refresh;
- decide backoff;
- cria SalesChannel;
- altera SalesChannel.externalAccountId;
- sincroniza pedidos;
- aplica migration;
- usa Redis;
- usa BullMQ;
- faz polling;
- faz retry interno.

A lógica de decisão continua no MercadoLivreAccessTokenCoordinator.

#### Validação global

Validação focada final:

- 90/90 testes PASS.

Suite completa da API:

- 20/20 test suites PASS;
- 440/440 testes PASS.

Build:

- Nest/TypeScript PASS.

#### Prisma e migration

O modelo SalesChannelCredential continua presente em:

`packages/db/prisma/schema.prisma`

A migration continua versionada em:

`packages/db/prisma/migrations/20261031135015_add_sales_channel_credential/migration.sql`

Nenhuma migration foi aplicada durante este passo.

Nenhum banco real foi acessado durante os testes deste passo.

Os testes usaram um mock mínimo do delegate Prisma.

Portanto este GREEN comprova o contrato do adapter,
não comprova ainda o schema aplicado em PostgreSQL real.

#### Wiring

O store concreto está implementado como adapter compatível com
MercadoLivreCredentialStorePort.

Ele ainda não foi registrado em um módulo Nest para uso runtime
do coordinator.

Nenhuma rota ou controller usa o store neste momento.

Nenhuma credencial real usa este fluxo neste momento.

#### Estado final do Passo 8

O store Prisma foi:

- desenhado;
- colocado em RED;
- implementado;
- colocado em GREEN;
- submetido a auditoria adversarial;
- validado na suíte completa;
- validado no build.

A migration continua não aplicada.

Nenhuma credencial real foi usada.

Nenhuma chamada OAuth real foi feita.

#### Próxima fronteira

Antes de qualquer credencial real, a próxima fronteira deverá
tratar de forma controlada:

- auditoria/publicação deste Passo 8;
- verificação do estado real das migrations;
- aplicação controlada da migration quando apropriado;
- wiring explícito do store/coordinator no runtime Nest;
- somente depois, configuração e autorização de credencial real.

Nenhum desses passos deve ser agrupado silenciosamente com este commit.

---

### Checkpoint pós-migration local — credenciais Mercado Livre

Depois da publicação do Passo 8, foi auditado de forma controlada
o estado real das migrations no PostgreSQL local usado pela API.

Banco auditado:

- PostgreSQL;
- host configurado: `127.0.0.1`;
- porta: `5432`;
- database: `marto`;
- schema: `public`.

A `DATABASE_URL` usada por:

- `apps/api/.env`;
- `packages/db/.env`;

foi confirmada como idêntica durante a auditoria.

Nenhum segredo foi registrado neste documento.

#### Estado anterior ao deploy

`prisma migrate status` encontrou 67 migrations locais.

Duas estavam pendentes:

`20260912185200_add_external_order_item_reference`

`20261031135015_add_sales_channel_credential`

As migrations-base anteriores foram auditadas no
`_prisma_migrations` e estavam aplicadas e finalizadas.

Foram verificadas especificamente:

`20251220203253_add_orders_order_items`

`20260905010401_add_sales_channels_external_order_reference`

`20260905184105_support_external_order_items_buyers`

Os checksums registrados no banco batiam exatamente com
os blobs versionados no Git.

A divergência observada inicialmente pelo `Get-FileHash`
do Windows era exclusivamente causada por:

`CRLF` no working tree versus `LF` no conteúdo versionado.

Depois da normalização dos line endings, os conteúdos eram idênticos.

Não havia drift real nessas migrations históricas.

#### Preflight físico

Antes do deploy foi confirmado que as dependências já existiam
no schema `public`:

- `OrderItem`;
- `ExternalOrderReference`;
- `SalesChannel`.

Também foi confirmado que ainda não existiam:

- `ExternalOrderItemReference`;
- `SalesChannelCredential`;
- enum `SalesChannelCredentialStatus`.

As duas migrations pendentes ainda não possuíam registro em
`_prisma_migrations`.

#### Deploy controlado

Foi executado:

`prisma migrate deploy`

somente contra o PostgreSQL local auditado.

O Prisma aplicou, em ordem:

`20260912185200_add_external_order_item_reference`

`20261031135015_add_sales_channel_credential`

Resultado:

- deploy exit code 0;
- todas as migrations aplicadas com sucesso.

Depois do deploy:

`prisma migrate status`

retornou:

`Database schema is up to date!`

com exit code 0.

#### Estado final das migrations

O banco local passou a possuir:

- 67 migrations registradas;
- 67 migrations aplicadas;
- 0 migrations unfinished;
- 0 migrations rolled back.

As duas migrations novas possuem:

- `finished_at` preenchido;
- `rolled_back_at = null`;
- `applied_steps_count = 1`.

#### ExternalOrderItemReference

A tabela:

`ExternalOrderItemReference`

foi criada com sucesso.

Foram confirmados fisicamente:

- primary key;
- índice por `orderItemId`;
- unique por `externalOrderReferenceId + externalItemId`;
- unique por `externalOrderReferenceId + orderItemId`;
- FK para `OrderItem`;
- FK para `ExternalOrderReference`.

Após a migration:

- quantidade de registros = 0.

Nenhum dado operacional existente foi criado ou alterado por essa tabela.

#### SalesChannelCredential

A tabela:

`SalesChannelCredential`

foi criada com sucesso.

Foram confirmados fisicamente:

- primary key;
- unique de `salesChannelId`;
- índice por `status`;
- índice por `accessTokenExpiresAt`;
- FK para `SalesChannel`.

O enum:

`SalesChannelCredentialStatus`

foi criado com exatamente:

- `ACTIVE`;
- `REFRESHING`;
- `TRANSIENT_ERROR`;
- `ROTATION_UNCERTAIN`;
- `REAUTH_REQUIRED`.

Após a migration:

- quantidade de registros = 0.

Portanto nenhuma credencial real foi criada durante a aplicação
da migration.

#### Prisma Client

O diagnóstico pós-migration confirmou Prisma Client:

`6.19.1`

O DMMF local contém:

- `SalesChannelCredential`;
- `ExternalOrderItemReference`.

Os delegates:

- `prisma.salesChannelCredential`;
- `prisma.externalOrderItemReference`;

estão disponíveis.

Chamadas read-only:

`count()`

funcionaram nos dois models e retornaram zero.

Não foi necessário executar:

`prisma generate`

durante essa validação.

#### Falha aparente do primeiro postflight

O primeiro postflight posterior ao deploy exibiu:

`PrismaClientKnownRequestError`

através do PowerShell.

Esse resultado não representava falha comprovada do schema.

Uma auditoria posterior, capturando stdout/stderr de maneira segura,
confirmou:

- conexão correta;
- 67/67 migrations;
- tabelas presentes;
- colunas presentes;
- índices presentes;
- constraints presentes;
- enum correto;
- Prisma Client atualizado;
- delegates funcionando;
- counts funcionando;
- diagnostic exit code 0.

Portanto a falha aparente foi tratada como problema do mecanismo
de captura do script de validação, não como falha persistente
do banco ou do Prisma Client.

#### Integridade do repositório

A aplicação das migrations não alterou arquivos do repositório.

Permaneceu:

- HEAD local:
  `da82a3afbaeb7d33f12ee1eb087ae1fd2177a9f6`;
- remoto:
  `da82a3afbaeb7d33f12ee1eb087ae1fd2177a9f6`;
- nenhum arquivo staged;
- nenhum novo commit;
- nenhum novo push;
- `docs/marto-ia/` fora do Git.

#### Estado de credenciais reais

Mesmo após a migration:

- nenhuma credencial Mercado Livre real foi criada;
- nenhum access token real foi persistido;
- nenhum refresh token real foi persistido;
- nenhuma chave de criptografia real foi configurada neste passo;
- nenhuma autorização OAuth real foi iniciada;
- nenhuma chamada OAuth real foi executada.

#### Próxima fronteira

Com o schema local agora aplicado e validado,
a próxima fronteira é o wiring de runtime.

A ordem deverá continuar controlada:

1. completar a infraestrutura concreta necessária ao OAuth runtime;
2. montar store + crypto + OAuth client + coordinator no Nest;
3. validar o módulo isoladamente;
4. não importar silenciosamente no `AppModule`;
5. somente depois configurar secrets reais;
6. somente depois executar a primeira autorização controlada.

Um ponto ainda ausente no runtime é um transporte HTTP concreto
para o contrato:

`MercadoLivreOAuthHttpTransport`

usado pelo:

`MercadoLivreOAuthClient`.

O `MercadoLivreFetchTransport` existente continua reservado ao
cliente de recursos GET e não deve ser ampliado silenciosamente
para assumir OAuth POST.

Portanto o próximo microstep de implementação deverá tratar
primeiro o OAuth HTTP transport concreto e isolado,
antes do wiring Nest completo.

---

### Checkpoint — OAuth Fetch Transport Mercado Livre

Depois da aplicação e validação controlada das migrations locais,
foi implementada a infraestrutura HTTP concreta responsável
exclusivamente pelo endpoint OAuth do Mercado Livre.

Implementação:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.oauth-fetch-transport.ts`

Spec:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre.oauth-fetch-transport.spec.ts`

#### Motivação

O cliente:

`MercadoLivreOAuthClient`

já possuía um contrato puro:

`MercadoLivreOAuthHttpTransport`

mas ainda não havia uma implementação concreta de transporte HTTP
para runtime.

O transporte GET já existente:

`MercadoLivreFetchTransport`

permaneceu separado.

Ele não foi ampliado para assumir OAuth POST.

A separação continua intencional:

- recursos da API usam o transporte GET;
- OAuth usa transporte próprio;
- nenhuma responsabilidade de credencial foi misturada ao resource client.

#### Arquivo concreto

Foi criado:

`mercado-livre.oauth-fetch-transport.ts`

O adapter implementa:

`MercadoLivreOAuthHttpTransport`

e usa:

`globalThis.fetch`

como implementação padrão.

Base URL padrão:

`https://api.mercadolibre.com`

Endpoint permitido:

`/oauth/token`

#### Fronteira de endpoint

O transporte aceita exclusivamente:

`/oauth/token`

São rejeitados antes de qualquer fetch:

- URL absoluta;
- protocol-relative URL;
- path sem barra inicial;
- resource path diferente;
- query string;
- fragment;
- trailing slash;
- mudança de case;
- forma percent-encoded equivalente;
- whitespace antes ou depois do path.

Isso mantém o transporte estritamente limitado ao endpoint OAuth.

#### Form body

O objeto `form` recebido do OAuth client é serializado com:

`URLSearchParams`

e enviado no body.

O transporte não move dados do form para a URL.

Portanto permanecem fora da query string:

- `client_secret`;
- `refresh_token`;
- authorization code;
- redirect URI;
- demais parâmetros OAuth.

Caracteres reservados e Unicode são percent-encoded pela primitiva
de URL encoding.

O transporte não concatena manualmente pares `key=value`.

#### Headers

O transporte apenas encaminha os headers recebidos do OAuth client.

Ele não inventa:

`Authorization`

nem qualquer outro mecanismo de autenticação.

Headers do caller não são mutados.

#### Imutabilidade

O transporte não altera:

- request;
- headers;
- form.

A auditoria confirmou funcionamento inclusive com:

- request congelado;
- headers congelados;
- form congelado.

Propriedades herdadas do objeto form não são serializadas.

#### Resposta

O transporte preserva:

- HTTP status;
- response headers.

Os nomes de headers de resposta são normalizados para lowercase.

Body:

- JSON válido é convertido para o valor JSON correspondente;
- objetos permanecem objetos;
- arrays permanecem arrays;
- primitivas JSON permanecem primitivas;
- `null` permanece `null`;
- resposta não JSON permanece texto;
- resposta vazia produz body ausente.

O transporte não interpreta semanticamente erros OAuth.

Essa responsabilidade continua no:

`MercadoLivreOAuthClient`.

#### Rede e retry

Cada chamada ao transporte executa no máximo:

`1 fetch`

Não existe:

- retry;
- sleep;
- polling;
- timeout loop;
- Redis;
- BullMQ.

Falha de rede é propagada ao caller.

Falha síncrona do fetch também é propagada.

A classificação conservadora da falha continua fora deste adapter.

#### Fronteiras preservadas

O OAuth Fetch Transport não importa nem usa:

- Nest;
- Prisma;
- PrismaService;
- ConfigService;
- `process.env`;
- Redis;
- BullMQ;
- axios.

Ele não:

- persiste credenciais;
- criptografa tokens;
- descriptografa tokens;
- conhece SalesChannel;
- conhece Merchant;
- decide refresh;
- decide backoff;
- cria OAuth state;
- executa autorização automaticamente;
- sincroniza pedidos.

#### Ciclo RED

A spec foi criada antes do source.

RED inicial:

- 1 suite FAIL;
- 25 contratos;
- causa controlada:
  source `mercado-livre.oauth-fetch-transport.ts` ausente.

A spec compilava sem erro TypeScript.

Spec RED inicial:

SHA256:

`7f181a2efb192980c70a961df58d585c22e7e6d014f07d9987e02e6a030dd02d`

Git blob:

`a46a1bd7a7787657034f8395b8d952aeca6872df`

#### Primeiro GREEN

Foi criado somente:

`mercado-livre.oauth-fetch-transport.ts`

A spec RED original permaneceu congelada.

Resultado:

- 1/1 suite PASS;
- 25/25 testes PASS.

Source GREEN:

SHA256:

`22621e223d014326f427dc462a7113523ca34a35c772e5feca6486413da04ba7`

Git blob:

`f3fe00836fd95d76564c758271ab84d3f9c302e8`

#### Auditoria adversarial

Depois do primeiro GREEN foram adicionados 15 contratos
adversariais somente à spec.

Total:

- 40 contratos.

A auditoria adicional cobriu:

- shape mínimo do fetch init;
- ausência de propriedades herdadas do form;
- chave própria `__proto__`;
- Unicode e caracteres reservados;
- valores explicitamente vazios;
- imutabilidade de headers;
- request/header/form congelados;
- trailing slash;
- case alterado;
- path percent-encoded;
- whitespace no path;
- base URL contendo path/query;
- JSON primitive;
- JSON null;
- falha síncrona do fetch;
- ausência de retry.

O source permaneceu sem alteração durante toda a auditoria.

Resultado:

- 1/1 suite PASS;
- 40/40 testes PASS.

Spec adversarial final:

SHA256:

`2ed7464a6cc488ae75544fd2b4293742db2d7ca0aa2b51274b1d087d496b3669`

Git blob:

`b547dad12a565cc9afae2073d3ab64641b74343c`

Source permaneceu:

SHA256:

`22621e223d014326f427dc462a7113523ca34a35c772e5feca6486413da04ba7`

Git blob:

`f3fe00836fd95d76564c758271ab84d3f9c302e8`

#### Validação global

Depois do GREEN adversarial foi executada a suíte completa da API.

Resultado:

- 21/21 test suites PASS;
- 480/480 testes PASS.

Build completo da API:

- Nest/TypeScript PASS.

Nenhum ajuste no source foi necessário para passar
a suíte completa ou o build.

#### Banco e credenciais

Nenhum banco foi acessado durante a implementação ou testes
do OAuth Fetch Transport.

Nenhuma migration foi executada neste passo.

Nenhuma credencial real foi criada.

Nenhum:

- client id real;
- client secret real;
- access token real;
- refresh token real;

foi usado.

Nenhuma chamada real ao Mercado Livre foi feita.

Todos os dados usados nos testes são sintéticos.

#### Estado do runtime

Mesmo com o transporte concreto pronto:

- ele ainda não está registrado em módulo Nest;
- o coordinator ainda não está registrado em runtime;
- nenhuma rota OAuth usa essa implementação;
- nenhuma autorização real pode ocorrer por consequência deste passo.

Portanto este checkpoint ainda não ativa a integração Mercado Livre.

#### Próxima fronteira

Com as migrations locais validadas e o transporte OAuth concreto
testado, a próxima fronteira é o wiring explícito de runtime.

Esse wiring deverá montar de forma controlada:

- Prisma credential store;
- crypto service;
- OAuth fetch transport;
- OAuth client;
- refresh adapter/config;
- access token coordinator.

O wiring deverá ser validado isoladamente antes de qualquer
importação no `AppModule`.

Não deverão ser configurados secrets reais antes de essa composição
estar testada.

---

### Checkpoint — Credential Runtime Mercado Livre

Depois da implementação e validação global do OAuth Fetch Transport,
foi criada a composição Nest isolada responsável pelo runtime de
credenciais do Mercado Livre.

Arquivo:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-credential-runtime.module.ts`

Spec:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-credential-runtime.module.spec.ts`

#### Objetivo da fronteira

O módulo monta as dependências concretas necessárias para o:

`MercadoLivreAccessTokenCoordinator`

sem ainda importar essa composição no:

`AppModule`.

Portanto existe agora uma composição testável de runtime,
mas ela ainda não ativa a integração no processo principal da API.

#### Composição

O módulo importa:

- `ConfigModule`;
- `PrismaModule`;
- `SalesChannelCredentialModule`.

E compõe:

- `MercadoLivrePrismaCredentialStore`;
- `SalesChannelCredentialCryptoService`;
- `MercadoLivreOAuthFetchTransport`;
- `MercadoLivreOAuthClient`;
- clock de credencial;
- gerador de `refreshAttemptId`;
- configuração do coordinator;
- `MercadoLivreAccessTokenCoordinator`.

O coordinator é exportado pelo módulo para consumo futuro
por um módulo pai.

#### Prisma

O store concreto:

`MercadoLivrePrismaCredentialStore`

recebe o:

`PrismaService`

já pertencente à infraestrutura existente do projeto.

Não é criado:

`new PrismaClient()`

dentro do runtime Mercado Livre.

Também não foi criada uma segunda conexão de banco deliberada.

#### Crypto

O runtime reutiliza:

`SalesChannelCredentialModule`

e:

`SalesChannelCredentialCryptoService`.

Assim a composição mantém a fronteira de criptografia previamente
implementada e não replica a construção do keyring.

As configurações de criptografia continuam pertencendo à fronteira:

- `MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`;
- `MARTO_CREDENTIAL_ENCRYPTION_KEYS`.

Nenhum segredo real foi configurado neste checkpoint.

#### OAuth

O runtime cria:

`MercadoLivreOAuthFetchTransport`

e injeta exatamente essa instância no:

`MercadoLivreOAuthClient`.

Nenhum request OAuth ocorre durante a construção do módulo.

O bootstrap isolado foi testado com `globalThis.fetch` espionado
e confirmou zero chamadas de rede.

#### Clock

Foi criado um provider específico para:

`MercadoLivreCredentialClock`.

A implementação concreta retorna:

`new Date()`

a cada leitura.

O clock é injetado no coordinator em vez de o coordinator acessar
o relógio diretamente.

#### Refresh attempt ID

Foi criado provider específico para:

`MercadoLivreRefreshAttemptIdGenerator`.

A implementação usa:

`randomUUID()`

de:

`node:crypto`.

Não usa:

`Math.random`.

A auditoria confirmou UUID v4 válido e identificadores diferentes
em chamadas consecutivas.

O identifier não contém token, seller id, merchant id ou segredo.

#### Configuração Mercado Livre

Como ainda não havia convenção de environment variables do
Mercado Livre publicada no projeto, esta fronteira estabeleceu
nomes namespaced específicos:

- `MARTO_MERCADO_LIVRE_CLIENT_ID`;
- `MARTO_MERCADO_LIVRE_CLIENT_SECRET`;
- `MARTO_MERCADO_LIVRE_REFRESH_SAFETY_WINDOW_MS`;
- `MARTO_MERCADO_LIVRE_TRANSIENT_RETRY_DELAY_MS`;
- `MARTO_MERCADO_LIVRE_REFRESH_STALE_AFTER_MS`.

O coordinator puro continua sem:

- `ConfigService`;
- `process.env`.

A leitura de configuração ocorre somente no boundary Nest.

#### Validação de client id e client secret

`clientId` e `clientSecret` precisam ser:

- string;
- não vazios;
- não compostos somente por whitespace;
- sem whitespace adicional no início ou fim.

Valores inválidos geram erro sanitizado:

`mercado_livre_runtime_config_invalid`.

O runtime não imprime os valores recebidos.

#### Durações

As três durações são recebidas em milissegundos.

Aceitas para:

`refreshSafetyWindowMs`

- inteiro decimal canônico;
- zero ou positivo.

Aceitas para:

`transientRetryDelayMs`

- inteiro decimal canônico;
- zero ou positivo.

Aceitas para:

`refreshStaleAfterMs`

- inteiro decimal canônico;
- estritamente maior que zero.

Também é exigido:

`Number.isSafeInteger(...)`.

São rejeitados:

- negativos;
- decimal fracionário;
- notação científica;
- sinal `+`;
- whitespace externo;
- zeros não canônicos como `01`;
- valores acima do safe integer do JavaScript;
- valores ausentes;
- texto arbitrário.

#### Bootstrap sem efeitos colaterais

A montagem do runtime não:

- chama OAuth;
- consulta credencial;
- atualiza credencial;
- executa refresh;
- faz polling;
- cria controller;
- cria rota;
- sincroniza pedidos.

A spec confirmou que durante bootstrap:

`Prisma.salesChannelCredential.findUnique`

não é chamado.

Também:

`Prisma.salesChannelCredential.updateMany`

não é chamado.

#### Fronteiras mantidas

O runtime module permanece sem:

- `AppModule`;
- `@Controller`;
- controller;
- `process.env`;
- `new PrismaClient`;
- import direto de `@prisma/client`;
- Redis;
- BullMQ;
- `Math.random`;
- polling;
- timer de retry;
- authorization flow;
- logs de segredo.

O:

`MercadoLivreAuthorizationFlow`

não foi incorporado neste módulo.

Isso é intencional.

A autorização inicial/reconexão possui ciclo de vida e persistência
temporária próprios e deverá ser tratada em fronteira separada.

#### Ciclo RED

A primeira spec do runtime foi criada antes do source.

A primeira execução encontrou um erro de sintaxe na própria spec,
causado por uma string inválida do guard estático.

Esse erro foi corrigido somente na spec antes de qualquer source
de runtime existir.

Depois da correção, o RED legítimo foi confirmado:

- runtime module ausente;
- 24 contratos definidos;
- nenhum erro TypeScript da spec;
- nenhum teste executado por causa da ausência controlada do módulo.

Spec RED corrigida:

SHA256:

`87fce54561fbe9c97a5f248f1a87ec21e27689392dd14ca0bcedbdd975585fb7`

Git blob:

`127919f61c6a2d90d60905ef6a6b6d3c8898ec60`

#### Primeiro GREEN

Foi criado somente:

`mercado-livre-credential-runtime.module.ts`

A spec RED permaneceu congelada.

Resultado:

- 1/1 suite PASS;
- 24/24 testes PASS.

Runtime source:

SHA256:

`474cac9729774e08038785aeda845dde44d3abcc925e36e9e701b14f4219620b`

Git blob:

`a372bb85262507a150fef85a1ad9958db2ef769c`

#### Auditoria adversarial

Depois do primeiro GREEN foram acrescentados 16 contratos
adversariais exclusivamente à spec.

A auditoria passou a totalizar:

- 40 contratos.

Foram validados adicionalmente:

- mesma instância de clock chegando ao coordinator;
- mesma instância do gerador chegando ao coordinator;
- mesmo objeto de config chegando ao coordinator;
- store construído sobre o PrismaService injetado;
- OAuth client construído sobre o OAuth transport injetado;
- safety window zero permitido;
- retry delay zero permitido;
- stale threshold zero rejeitado;
- negativos rejeitados;
- decimal rejeitado;
- scientific notation rejeitada;
- sinal `+` rejeitado;
- whitespace numérico rejeitado;
- leading zero não canônico rejeitado;
- overflow de safe integer rejeitado;
- client id vazio rejeitado;
- whitespace em client id rejeitado;
- client secret vazio rejeitado;
- leitura exata das cinco configurações namespaced;
- bootstrap inválido sem atividade OAuth;
- ausência de logging e authorization flow no source.

O runtime source permaneceu congelado durante toda essa expansão.

Resultado:

- 1/1 suite PASS;
- 40/40 testes PASS.

Spec adversarial final:

SHA256:

`f15a1af654222c13104ac5133ce282d48d4815567f227b54075f11fc47a92d78`

Git blob:

`6510ec1bee8230dc6bf4107f0958f3052242e98f`

Runtime source permaneceu:

SHA256:

`474cac9729774e08038785aeda845dde44d3abcc925e36e9e701b14f4219620b`

Git blob:

`a372bb85262507a150fef85a1ad9958db2ef769c`

#### Validação global

Depois do GREEN adversarial foi executada novamente a suíte
completa da API.

Resultado:

- 22/22 test suites PASS;
- 520/520 testes PASS.

Build completo:

- Nest/TypeScript PASS.

Nenhum ajuste de código foi necessário depois da auditoria adversarial.

#### Estado de ativação

Este módulo existe e está testado isoladamente.

Porém:

`AppModule`

continua sem importar:

`MercadoLivreCredentialRuntimeModule`.

Consequentemente, neste checkpoint:

- nenhuma configuração Mercado Livre é exigida no startup principal;
- nenhum client secret real precisa existir;
- nenhum credential keyring novo é exigido por causa desse módulo;
- nenhuma integração OAuth é ativada;
- nenhuma chamada real ao Mercado Livre pode ocorrer por esse wiring.

Essa separação é deliberada para evitar ativação acidental.

#### Banco

As migrations necessárias já haviam sido aplicadas e validadas
antes deste runtime.

Nenhuma migration foi executada nesta implementação.

Os testes do módulo usam PrismaService substituído por mock.

Nenhum banco real foi acessado durante os testes do runtime module.

#### Secrets

Nenhum valor real foi usado para:

- client id;
- client secret;
- access token;
- refresh token;
- chave de criptografia.

Os valores presentes na spec são exclusivamente sintéticos.

Nenhum secret foi persistido em Git.

#### Próxima fronteira

Antes de uma autorização real, ainda é necessário decidir e validar
o passo de ativação controlada do runtime principal.

A próxima mudança não deve misturar várias responsabilidades.

Em especial, ainda permanecem separados:

1. importação do runtime no grafo principal;
2. configuração local dos secrets;
3. authorization state/PKCE persistence;
4. persistência da primeira credencial após authorization code;
5. primeira autorização real;
6. primeira chamada autenticada controlada.

A importação no `AppModule` não deverá ser feita até que o contrato
de startup com configuração ausente/presente esteja explicitamente
definido e testado.

---

### Checkpoint — Activation Boundary Mercado Livre

Depois do Credential Runtime Mercado Livre ter sido implementado,
testado isoladamente e publicado, foi criada uma fronteira específica
para controlar se esse runtime deve ou não entrar no grafo Nest.

Arquivos:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-activation.module.ts`

Spec:

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-activation.module.spec.ts`

#### Objetivo

Evitar que a simples existência do runtime de credenciais obrigue
a aplicação principal a possuir imediatamente:

- client id do Mercado Livre;
- client secret do Mercado Livre;
- configurações de refresh;
- keyring de criptografia.

A ativação passa a depender explicitamente de:

`MARTO_MERCADO_LIVRE_ENABLED`

#### Estados aceitos

Flag ausente:

`MARTO_MERCADO_LIVRE_ENABLED`

Resultado:

integração desabilitada.

Valor:

`false`

Resultado:

integração desabilitada.

Valor:

`true`

Resultado:

`MercadoLivreCredentialRuntimeModule`

é carregado.

Nenhum outro valor é aceito.

Valores como:

`TRUE`

`False`

`yes`

`1`

ou valores com whitespace externo são rejeitados.

Erro sanitizado:

`mercado_livre_activation_config_invalid`

#### Fail closed

A fronteira foi desenhada para falhar fechado.

Ela não tenta interpretar valores parecidos com boolean.

Não existe coerção silenciosa.

Somente:

`true`

habilita.

Somente:

`false`

desabilita explicitamente.

Ausência da flag também mantém o Mercado Livre desabilitado.

#### ConditionalModule

A fronteira utiliza:

`ConditionalModule.registerWhen(...)`

do:

`@nestjs/config`

para carregar condicionalmente:

`MercadoLivreCredentialRuntimeModule`.

Assim a decisão ocorre dentro do mecanismo de configuração Nest,
depois do carregamento das environment variables pelo ConfigModule.

A implementação não lê:

`process.env`

diretamente.

Também não usa:

`ConfigService`

na própria activation boundary.

#### Modo desabilitado

Com a integração desabilitada:

- o credential runtime não é montado;
- client id não é exigido;
- client secret não é exigido;
- durações de refresh não são exigidas;
- keyring de criptografia não é exigido.

A auditoria adversarial confirmou que o modo desabilitado continua
inicializando mesmo quando todas as configurações internas do runtime
estão ausentes ou propositalmente inválidas.

Isso prova que o runtime realmente permanece fora do grafo quando
a flag está desligada.

#### Modo habilitado

Quando:

`MARTO_MERCADO_LIVRE_ENABLED=true`

o activation boundary passa a montar:

`MercadoLivreCredentialRuntimeModule`.

A partir desse ponto voltam a valer os contratos já definidos pelo
runtime.

São exigidos:

`MARTO_MERCADO_LIVRE_CLIENT_ID`

`MARTO_MERCADO_LIVRE_CLIENT_SECRET`

`MARTO_MERCADO_LIVRE_REFRESH_SAFETY_WINDOW_MS`

`MARTO_MERCADO_LIVRE_TRANSIENT_RETRY_DELAY_MS`

`MARTO_MERCADO_LIVRE_REFRESH_STALE_AFTER_MS`

Também são exigidas as configurações já existentes do keyring:

`MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`

`MARTO_CREDENTIAL_ENCRYPTION_KEYS`

#### Erros do runtime preservados

A activation boundary não substitui nem enfraquece a validação interna
do credential runtime.

Quando habilitada, configuração Mercado Livre inválida continua
gerando:

`mercado_livre_runtime_config_invalid`

Por exemplo:

- client id ausente;
- client secret ausente;
- duração ausente;
- duração malformada;
- notação científica não canônica.

#### Erros do keyring preservados

A activation boundary também não mascara os erros da fronteira de
criptografia.

Configuração inválida do keyring continua gerando:

`credential_keyring_config_invalid`

Versão corrente que não existe no keyring continua gerando:

`credential_keyring_current_key_not_found`

#### Bootstrap sem efeitos colaterais

Mesmo com:

`MARTO_MERCADO_LIVRE_ENABLED=true`

a montagem do activation boundary e do credential runtime não:

- realiza OAuth;
- executa refresh;
- chama fetch;
- lê credencial persistida;
- atualiza credencial persistida;
- sincroniza pedido;
- inicia polling.

A spec confirmou zero chamadas de:

`globalThis.fetch`

durante bootstrap.

Também confirmou zero chamadas de:

`Prisma.salesChannelCredential.findUnique`

e:

`Prisma.salesChannelCredential.updateMany`

durante bootstrap.

#### Fronteira mínima

O activation module não contém:

- controller;
- rota;
- PrismaService;
- OAuth client;
- credential store;
- crypto service;
- access token coordinator;
- timer;
- polling;
- logger;
- acesso direto a process.env.

Sua responsabilidade é exclusivamente decidir se o runtime deve
entrar ou não no grafo.

#### AppModule

Neste checkpoint:

`AppModule`

continua sem importar:

`MercadoLivreActivationModule`.

Blob preservado:

`5daed3774a7b6f62a3835612afd5baa7e0329002`

Portanto esta implementação ainda não muda o startup normal da API.

A flag:

`MARTO_MERCADO_LIVRE_ENABLED`

ainda não participa do grafo principal.

Isso é deliberado.

#### Primeiro RED

A activation spec foi criada antes do source.

RED legítimo confirmado com:

- 15 contratos;
- activation source ausente;
- nenhum erro TypeScript;
- AppModule intocado.

Spec RED:

SHA256:

`8117c107fcb9a2fcb8cb25499fea2554fe90ba41cfebc54f115b1d645fe26f51`

Git blob:

`06d267caeaa3ba8420e87b748d1eb335c7f3a2b4`

#### Primeiro GREEN

Foi criado somente:

`mercado-livre-activation.module.ts`

Resultado:

- 1/1 suite PASS;
- 15/15 testes PASS.

Activation source:

SHA256:

`dac09851bd92199ad2365d652a6f167037c880fcf494f50d99f4f43e95b7da15`

Git blob:

`ed508986a2806669b8507e3c528d5a95d5fbdec9`

#### Auditoria adversarial

Depois do primeiro GREEN foram adicionados dez contratos
adversariais exclusivamente à spec.

Total:

- 25 contratos.

A auditoria confirmou adicionalmente:

- runtime inválido não interfere quando activation=false;
- ausência da safety window falha quando habilitado;
- ausência do retry delay falha quando habilitado;
- ausência do stale threshold falha quando habilitado;
- validação numérica rígida continua ativa;
- key version ausente falha quando habilitado;
- keyring malformado falha quando habilitado;
- current key inexistente falha quando habilitado;
- safety window zero continua permitido;
- transient retry delay zero continua permitido;
- bootstrap habilitado continua sem atividade OAuth ou Prisma;
- source continua sem logging;
- source continua sem timers;
- source continua sem persistência;
- source continua sem acesso direto a environment variables.

O activation source permaneceu congelado durante essa expansão.

Spec adversarial final:

SHA256:

`3fceb0cde4c74acddba06d56b6998392a25714644540dd7ba39b4ac38a0cd4a6`

Git blob:

`bc678d74cac022380c679ef02e38501caea8c6aa`

Activation source permaneceu:

SHA256:

`dac09851bd92199ad2365d652a6f167037c880fcf494f50d99f4f43e95b7da15`

Git blob:

`ed508986a2806669b8507e3c528d5a95d5fbdec9`

#### Validação global

Depois da auditoria adversarial foi executada novamente a suíte
completa da API.

Resultado:

- 23/23 test suites PASS;
- 545/545 testes PASS.

Build completo:

- Nest/TypeScript PASS.

Nenhuma alteração de código foi necessária depois do primeiro GREEN.

#### Secrets

Nenhum secret real foi usado.

Os testes utilizam exclusivamente:

- client id sintético;
- client secret sintético;
- chave de criptografia sintética;
- configurações temporais sintéticas.

Nenhuma autorização real foi executada.

Nenhum access token real foi obtido.

Nenhum refresh token real foi utilizado.

#### Banco

Nenhum banco real foi acessado durante a implementação e validação
desta fronteira.

O PrismaService usado nos testes permanece substituído por mock.

#### Estado atual

Existem agora três camadas distintas para esta parte da integração:

OAuth HTTP transport concreto;

credential runtime concreto;

activation boundary condicional.

Porém a última camada continua fora do grafo principal.

Consequentemente a API publicada continua operando exatamente como
antes quanto à ativação Mercado Livre.

#### Próxima fronteira

O próximo passo deverá ser tratado separadamente:

importar:

`MercadoLivreActivationModule`

no:

`AppModule`.

Esse passo deve possuir contrato próprio antes da alteração.

O comportamento esperado deverá provar no mínimo:

- startup principal continua funcionando com a flag ausente;
- startup principal continua funcionando com flag=false;
- nenhum secret Mercado Livre é exigido nesses estados;
- flag=true conecta o activation boundary ao grafo principal;
- flag=true com configuração incompleta falha fechado;
- nenhum OAuth ocorre apenas pelo bootstrap da API;
- nenhum acesso a credencial ocorre apenas pelo bootstrap da API.

Somente depois desse wiring principal estar validado deverá ser
considerada a configuração de credenciais reais.

## Checkpoint - Mercado Livre AppModule principal wiring - GLOBAL GREEN

O wiring principal do Mercado Livre foi concluído e validado.

### Alteração mínima aplicada

`MercadoLivreActivationModule`

foi importado por:

`apps/api/src/app.module.ts`

e conectado ao array `imports` do `AppModule`.

A alteração de produção permaneceu mínima:

- 4 linhas adicionadas;
- 0 linhas removidas;
- nenhum outro módulo principal alterado;
- nenhum secret real configurado;
- nenhum OAuth executado apenas pelo bootstrap;
- nenhum acesso a credencial executado apenas pelo bootstrap.

### Contrato próprio do AppModule

Foi criado:

`apps/api/src/app.module.spec.ts`

O primeiro RED provou que o `AppModule` ainda não possuía o wiring.

Depois da alteração mínima, o primeiro GREEN fechou em:

- 1 suite PASS;
- 6/6 contratos PASS.

A cobertura foi então ampliada adversarialmente para 11 contratos.

Estado final do contrato do `AppModule`:

- startup principal funciona com flag ausente;
- startup principal funciona com flag=false;
- configuração interna inválida não é exigida quando a integração está desabilitada;
- secrets existentes, sem flag de ativação, não ativam a integração;
- flag=true conecta o activation boundary ao grafo principal;
- flag=true com configuração incompleta falha fechado;
- validação estrita da flag continua preservada;
- configuração temporal incompleta falha fechado;
- keyring inválido falha fechado;
- nenhum OAuth ocorre apenas pelo bootstrap;
- nenhum acesso Prisma de credencial ocorre apenas pelo bootstrap.

Resultado:

- 1 suite PASS;
- 11/11 contratos PASS.

### Activation Boundary + AppModule

A validação conjunta foi executada com:

`mercado-livre-activation.module.spec.ts`

e:

`app.module.spec.ts`

Resultado:

- 2/2 suites PASS;
- 36/36 contratos PASS.

Os 25 contratos do Activation Boundary permaneceram intactos.

### Validação global da API

A suíte global foi executada depois do wiring principal.

Resultado final:

- 24/24 test suites PASS;
- 556/556 tests PASS;
- 0 snapshots;
- Jest exit code 0.

O baseline anterior era:

- 23/23 suites;
- 545/545 testes.

O novo `app.module.spec.ts` adicionou 11 contratos sem regressão nas suites existentes.

### Build

O build da API foi executado com:

`nest build`

Resultado:

- build PASS;
- exit code 0.

### Artefatos congelados

`apps/api/src/app.module.ts`

- SHA256 `560bae5fbb0d0cc4cba5eda4d9318df342226d51765cd125effb2cbeb3f7657c`
- blob `4e0d6f167fb8552540d2c1bd40039cb5d6623d54`

`apps/api/src/app.module.spec.ts`

- SHA256 `fb2d748fff05ad36310e100d2a960d0d6a6f399bdef3701978a383fb4a9ec959`
- blob `6e0fb3d5ac206d2d44a6cec276a86bc64931be5d`

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-activation.module.ts`

- SHA256 `dac09851bd92199ad2365d652a6f167037c880fcf494f50d99f4f43e95b7da15`
- blob `ed508986a2806669b8507e3c528d5a95d5fbdec9`

`apps/api/src/modules/integrations/mercado-livre/mercado-livre-activation.module.spec.ts`

- SHA256 `3fceb0cde4c74acddba06d56b6998392a25714644540dd7ba39b4ac38a0cd4a6`
- blob `bc678d74cac022380c679ef02e38501caea8c6aa`

### Estado de segurança

Durante toda a etapa:

- nenhum stage foi criado;
- nenhum commit foi criado;
- nenhum push foi executado;
- `docs/marto-ia/` permaneceu fora do escopo;
- credenciais reais do Mercado Livre não foram introduzidas.

### Próxima fronteira

Com o wiring principal agora validado, pode ser considerada a configuração de credenciais reais do Mercado Livre, conforme previsto no checkpoint anterior.

Essa próxima etapa deve continuar preservando o princípio já provado:

- bootstrap não deve disparar OAuth automaticamente;
- bootstrap não deve consultar credencial automaticamente;
- ativação deve continuar explícita e fail-closed;
- secrets reais não devem ser introduzidos antes de a fronteira correspondente estar definida e validada.


---

## Checkpoint - Mercado Livre runtime preparado - WAITING FOR DEVELOPERS APP

Depois da publicação do Activation Boundary e do wiring principal do
`AppModule`, a superfície de configuração do Mercado Livre foi preparada
para permitir a continuidade sem depender imediatamente da criação da
aplicação no Mercado Livre Developers.

### `.env.example`

O arquivo rastreado:

`.env.example`

passou a documentar as oito variáveis necessárias para o runtime:

- `MARTO_MERCADO_LIVRE_ENABLED`;
- `MARTO_MERCADO_LIVRE_CLIENT_ID`;
- `MARTO_MERCADO_LIVRE_CLIENT_SECRET`;
- `MARTO_MERCADO_LIVRE_REFRESH_SAFETY_WINDOW_MS`;
- `MARTO_MERCADO_LIVRE_TRANSIENT_RETRY_DELAY_MS`;
- `MARTO_MERCADO_LIVRE_REFRESH_STALE_AFTER_MS`;
- `MARTO_CREDENTIAL_ENCRYPTION_CURRENT_KEY_VERSION`;
- `MARTO_CREDENTIAL_ENCRYPTION_KEYS`.

O default documentado permanece:

`MARTO_MERCADO_LIVRE_ENABLED=false`

Os campos de `CLIENT_ID`, `CLIENT_SECRET` e keyring no `.env.example`
são somente placeholders e não contêm secrets reais.

Configuração temporal documentada:

- refresh safety window: `300000 ms`;
- transient retry delay: `60000 ms`;
- refresh stale after: `120000 ms`.

### Runtime local

O arquivo local:

`apps/api/.env`

permanece ignorado pelo Git.

Ele foi preparado localmente com:

- `MARTO_MERCADO_LIVRE_ENABLED=false`;
- parâmetros temporais configurados;
- versão de keyring local definida;
- chave criptográfica privada aleatória de 32 bytes gerada localmente;
- Base64 canônica validada.

Nenhum valor privado do keyring é registrado neste documento.

### Credenciais Mercado Livre

Ainda NÃO existem no runtime local:

- `MARTO_MERCADO_LIVRE_CLIENT_ID`;
- `MARTO_MERCADO_LIVRE_CLIENT_SECRET`.

Nenhum valor fictício foi utilizado para substituir essas credenciais.

A integração continua deliberadamente desativada.

### Estado atual

O lado do Marto está preparado até a fronteira que depende do Mercado
Livre Developers.

Estado:

`READY / WAITING FOR DEVELOPERS APP`

Não é necessário alterar código para simplesmente aguardar essa etapa.

### Próxima ação exata quando o Mercado Livre Developers estiver disponível

1. criar ou preparar a aplicação específica do Marto no Mercado Livre Developers;
2. não alterar a aplicação já utilizada para outra finalidade;
3. obter o `CLIENT_ID` e o `CLIENT_SECRET` da aplicação do Marto;
4. definir e validar a URL de callback/OAuth correspondente;
5. inserir `CLIENT_ID` e `CLIENT_SECRET` somente no runtime privado;
6. manter `MARTO_MERCADO_LIVRE_ENABLED=false` durante a primeira validação;
7. executar bootstrap controlado e validações de configuração;
8. executar o fluxo OAuth inicial de forma explícita;
9. somente depois considerar `MARTO_MERCADO_LIVRE_ENABLED=true`.

### Proteções que permanecem obrigatórias

- nenhum secret real deve entrar no Git;
- nenhum OAuth deve ocorrer simplesmente pelo bootstrap da API;
- nenhuma credencial deve ser consultada simplesmente pelo bootstrap;
- ativação continua explícita;
- configuração inválida continua fail-closed;
- `docs/marto-ia/` permanece fora dos checkpoints de integração;
- alterações futuras continuam seguindo contrato -> teste -> implementação -> validação -> checkpoint.

## Fundacao financeira multicanal - contratos FIN v1

### Estado e objetivo

Estado: definicao arquitetural anterior a implementacao.

HEAD de referencia:
e47ac56a9600ad88944c5ead27ca33297e71ef44

A Central de Vendas ja possui identificacao de origem na lista
e no detalhe, busca por ID externo e filtro multicanal.

A integracao real com Mercado Livre permanece adiada.
Nenhuma ativacao ou alteracao de credencial e autorizada aqui.

O Marto deve compreender a origem, o motivo, o valor, o efeito
e a resolucao de cada movimentacao financeira.

O financeiro nao deve ser apenas uma reproducao do extrato
de um marketplace ou provedor de pagamentos.

O aprendizado operacional do Marto Ops serve como evidencia
de necessidades reais, sem transformar o Marto em um ERP
limitado a um unico canal.

### FIN-01 - Precisao monetaria

- Valores monetarios devem possuir moeda e unidade explicitas.
- Utilizar centavos inteiros ou decimal exato conforme o contrato.
- Nao utilizar ponto flutuante como fonte de verdade financeira.
- Distinguir representacao da API de formatacao localizada.
- Nao remover separadores decimais indiscriminadamente.
- Valores ausentes, invalidos ou ambiguos nao equivalem a zero.
- Validar limites numericos e regras explicitas de arredondamento.
- Lista, detalhe, API e relatorios devem produzir valores consistentes.
- Preservar precos historicos e snapshots dos pedidos.
- Nao alterar valores historicos sem politica explicita e auditoria.

### FIN-02 - Independencia das dimensoes da venda

Uma venda possui dimensoes distintas:

- comercial;
- pagamento do comprador;
- logistica de ida;
- logistica reversa;
- pos-venda;
- financeira do vendedor;
- conciliacao;
- pendencias operacionais.

O encerramento de uma dimensao nao encerra automaticamente
as demais.

Um pedido extraviado pode estar financeiramente regularizado.

Um pedido devolvido pode possuir ressarcimento integral ou parcial.

O sistema nao deve marcar uma entrega inexistente para permitir
o encerramento financeiro de uma venda.

### FIN-03 - Conciliacao de movimentacoes

Cada movimentacao deve preservar sua origem, conta, moeda,
valor, direcao, natureza, identificadores e datas relevantes.

Distinguir:

- movimentacao identificada;
- vinculacao sugerida;
- vinculacao confirmada;
- conciliacao parcial;
- conciliacao completa;
- divergencia;
- movimentacao sem vinculo conhecido;
- movimentacao pertencente a conta, sem pedido individual.

Uma venda pode possuir varias movimentacoes financeiras.

Uma movimentacao pode estar associada a varios pedidos,
desde que exista base comprovavel para sua distribuicao.

A soma das parcelas deve respeitar o valor original,
preservando eventual saldo ainda nao alocado.

Valor e data semelhantes, isoladamente, nao comprovam identidade.

### FIN-04 - Retencoes e desbloqueios

Controlar separadamente:

- valor retido;
- motivo conhecido ou desconhecido;
- conta financeira afetada;
- pedido, pagamento ou reclamacao relacionada, quando comprovado;
- inicio da retencao;
- prazo informado pela origem, quando disponivel;
- desbloqueio parcial ou integral;
- valor convertido em perda ou debito definitivo.

Uma retencao nao deve ser considerada automaticamente prejuizo.

Nem toda retencao precisa pertencer a um pedido especifico.

Retencoes posteriores a uma liberacao devem permanecer rastreaveis.

### FIN-05 - Estornos de frete

Distinguir:

- cobranca original da etiqueta;
- solicitacao de cancelamento;
- protocolo de atendimento;
- aprovacao do cancelamento;
- valor esperado de estorno;
- credito efetivamente identificado;
- diferenca pendente;
- custo de transporte alternativo.

Cancelar uma etiqueta nao comprova recebimento do estorno.

Estornos devem permanecer relacionados aos pedidos originais.

Em envios agrupados, o custo efetivo deve ser distribuido
por criterio explicito, sem duplicar a despesa.

Preservar o custo original e todas as correcoes posteriores.

### FIN-06 - Ressarcimentos e indenizacoes

Permitir acompanhar ressarcimentos relacionados a:

- extravio;
- avaria;
- devolucao danificada;
- mercadoria nao recebida;
- outras ocorrencias reconhecidas pelo responsavel.

Distinguir solicitacao, analise, aprovacao, negativa,
credito parcial, credito integral e conciliacao.

Aprovacao nao comprova recebimento.

Registrar o responsavel, o protocolo e a evidencia disponivel.

Nao confundir indenizacao com uma nova venda comercial.

### FIN-07 - Devolucoes e pos-venda

Separar:

- solicitacao de devolucao;
- autorizacao;
- coleta ou postagem;
- transporte reverso;
- recebimento fisico;
- conferencia da mercadoria;
- condicao do produto;
- destino do estoque;
- contestacao;
- reembolso ao comprador;
- ressarcimento ao vendedor;
- encerramento operacional e financeiro.

Receber um produto avariado nao significa disponibiliza-lo
automaticamente para revenda.

Uma devolucao encerrada deve preservar seu historico,
sem manter pendencias inexistentes.

Devolucoes parciais e multiplas ocorrencias por pedido
devem ser consideradas nos contratos futuros.

### FIN-08 - Auditoria e historico

Preservar a evidencia original das movimentacoes,
com acesso restrito e tratamento adequado de dados sensiveis.

Registrar origem, data do acontecimento, data de importacao,
identificadores, protocolos e alteracoes de conciliacao.

Correcao manual deve registrar autor, motivo e evidencia.

Nao apagar acontecimentos financeiros anteriores para
simular um estado atual correto.

Reversoes e ajustes devem permanecer rastreaveis.

### FIN-09 - Idempotencia e concorrencia

Reimportar um relatorio ou receber novamente uma notificacao
nao deve duplicar lancamentos financeiros.

A identidade da movimentacao deve respeitar o provedor,
a conta e o identificador efetivamente disponivel.

A mesma operacao observada em relatorios diferentes
nao deve ser contabilizada duas vezes.

Quando nao existir identidade suficiente, preservar a
incerteza e exigir politica especifica de conciliacao.

Persistencia futura deve proteger atomicidade e concorrencia.

### FIN-10 - Independencia dos canais e provedores

O modelo financeiro deve atender vendas nativas do Marto
e vendas originadas em diferentes canais externos.

Canal de venda, provedor de pagamentos e conta financeira
sao responsabilidades distintas.

Adapters externos normalizam informacoes sem impor
a estrutura de um marketplace ao dominio do Marto.

Reutilizar Orders, Payments, Wallet e demais fundacoes
existentes somente apos verificar seus contratos.

Movimentacoes de contas externas nao devem alterar
automaticamente o saldo da carteira nativa Marto.

Preservar titularidade e autorizacao financeira ja definidas.

Credenciais de Mercado Livre e Mercado Pago permanecem
separadas conforme os contratos anteriores.

### FIN-11 - Indicadores e divergencias

Distinguir conceitualmente:

- valor bruto dos produtos;
- valor pago pelo comprador;
- descontos e subsidios;
- tarifas e comissoes;
- custos logisticos;
- valor liquido previsto;
- valores a liberar;
- valores retidos;
- valores efetivamente liberados;
- creditos e debitos posteriores;
- estornos;
- ressarcimentos;
- saldo disponivel;
- resultado operacional;
- transferencias e saques.

Essas categorias nao sao necessariamente aditivas.

Nao confundir liberacao de dinheiro com transferencia bancaria.

Nao apresentar somatorio de itens como receita efetivamente
recebida pelo vendedor.

Cada indicador deve declarar sua base, periodo, moeda,
criterio de inclusao e tratamento de dados incompletos.

Divergencias devem ser visiveis e nao mascaradas como zero.

### FIN-12 - Autoridade e sincronizacao

Preservar os fatos informados por cada fonte.

O marketplace e autoridade sobre seus acontecimentos externos.

O provedor financeiro e autoridade sobre suas movimentacoes.

O Marto e autoridade sobre suas decisoes operacionais,
registros internos e conciliacoes confirmadas.

Uma atualizacao externa nao deve apagar automaticamente
uma evidencia operacional interna valida.

Conflitos devem permanecer identificaveis e auditaveis.

Dados ausentes em payload parcial nao comprovam exclusao.

Notificacoes futuras devem ser complementadas por
reconciliacoes periodicas quando tecnicamente disponiveis.

### Fontes externas candidatas

Avaliar posteriormente, com documentacao oficial atualizada
e dados autorizados:

- pedidos e pagamentos;
- envios e custos logisticos;
- reclamacoes e mediacoes;
- devolucoes;
- cobrancas e bonificacoes;
- relatorios financeiros;
- liberacoes, retencoes, estornos e ressarcimentos.

A disponibilidade de identificadores, permissoes, historico
e cobertura de cada API ainda precisa ser comprovada.

Nao assumir que todo ressarcimento pode ser associado
automaticamente a uma venda.

Prever importacao de relatorios como mecanismo complementar
de conciliacao, auditoria e recuperacao de informacoes.

### Cenarios obrigatorios para validacao futura

1. Venda paga com liberacao futura.
2. Venda liberada e posteriormente retida por reclamacao.
3. Retencao sem pedido identificavel.
4. Etiqueta cancelada sem estorno recebido.
5. Estorno parcial de frete.
6. Estorno recebido sem identificacao conclusiva da venda.
7. Envio por fora com custo alternativo.
8. Envio agrupado com rateio sem duplicacao.
9. Extravio com ressarcimento integral.
10. Extravio com ressarcimento parcial.
11. Devolucao recebida avariada e indenizada.
12. Devolucao encerrada sem pendencia financeira.
13. Reclamacao encerrada com credito ainda pendente.
14. Importacao repetida da mesma movimentacao.
15. Mesma operacao observada em fontes diferentes.
16. Movimentacoes de contas diferentes com IDs semelhantes.
17. Venda com varios pagamentos ou ajustes.
18. Valores invalidos, ausentes ou ambiguos.
19. Consistencia de centavos entre lista, detalhe e relatorios.
20. Atualizacao externa antiga sem regressao indevida.
21. Conciliacao manual auditavel e reversivel.
22. Movimentacao externa sem alterar a Wallet nativa.
23. Acesso operacional sem alterar titularidade financeira.

### Proxima fronteira imediata

A auditoria monetaria da Central de Vendas identificou
conversoes duplicadas e risco na interpretacao de pontos
decimais.

Tambem identificou um indicador Receita (MVP) cuja base
atual e o somatorio dos itens dos pedidos filtrados.

A proxima microetapa sera definir o contrato tecnico
de precisao monetaria antes de implementar sua correcao.

Sequencia imediata:

1. Definir entradas monetarias validas e ambiguas.
2. Definir representacao exata e tratamento de erros.
3. Criar testes RED para os comportamentos incorretos.
4. Implementar a menor correcao reutilizavel.
5. Validar sua aplicacao progressiva nas telas existentes.
6. Auditar separadamente os calculos do backend.
7. Corrigir a semantica dos indicadores comerciais.

A ordem geral de implantacao anteriormente documentada
permanece preservada.

Esta fundacao nao autoriza antecipar migrations, ativacao
de marketplaces ou reestruturacao dos modulos financeiros.

### Limites deste checkpoint

Este checkpoint e exclusivamente documental.

Nao cria modelos Prisma.
Nao executa migration.
Nao modifica pedidos historicos.
Nao altera saldo ou carteira.
Nao executa OAuth.
Nao conecta Mercado Livre ou Mercado Pago.
Nao altera permissoes.
Nao implementa conciliacao financeira.
Nao declara contratos financeiros ja implementados.

Protecoes anteriores permanecem obrigatorias.

docs/marto-ia/ permanece fora dos checkpoints.

## Checkpoint - Etapa 3 - precisao monetaria e totais dos pedidos

Data: 2026-11-28.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Contrato relacionado: FIN-01.
Branch: feat/marto-ops-integration.

### Conversao monetaria exata

Checkpoint publicado:
ce7c6ccdf115c1f31cb2068b31c95cae46dd929d

Arquivos:
- apps/web/src/lib/money.ts
- apps/web/tests/money.spec.ts

Contrato:
- Precos unitarios nao negativos.
- Centavos inteiros.
- Formato decimal e pt-BR explicitamente separados.
- Limite compativel com Decimal(12,2).
- Entradas invalidas retornam null, nunca zero artificial.

Validacoes executadas:
- 52/52 testes automatizados.
- 32/32 casos adversariais.
- 21002 valores verificados.
- 63006 conversoes exatas.
- TypeScript e ESLint aprovados.

### Calculo exato dos totais

Arquivos:
- apps/web/src/lib/money.ts
- apps/web/tests/order-totals.spec.ts

Funcoes:
- orderItemTotalCents
- orderItemsTotalCents
- sumOrderTotalsCents

Garantias:
- Quantidades inteiras positivas e seguras.
- Multiplicacao e soma em centavos inteiros.
- Rejeicao de resultados acima de MAX_SAFE_INTEGER.
- Itens invalidos impedem totais parciais enganosos.
- Pedido vazio ou incompleto retorna null.
- Colecao vazia de pedidos possui somatorio zero.
- Preco realmente igual a zero permanece valido.
- Linhas repetidas de produtos sao somadas individualmente.

Validacoes executadas:
- RED: 48 falhas esperadas por funcoes ainda inexistentes.
- GREEN: 100/100 testes automatizados.
- 38/38 casos adversariais.
- 20000 multiplicacoes comparadas com BigInt.
- 16320 multiplicacoes validas.
- 3680 multiplicacoes rejeitadas corretamente.
- 5000 pedidos simulados.
- 5000 verificacoes com ordem dos itens invertida.
- 5000 somatorios comparados com BigInt.
- Pedido simulado com 10000 itens.
- Somatorio simulado com 100000 pedidos.
- Preservacao de dados imutaveis.
- TypeScript e ESLint aprovados.
- Regressao 100/100 aprovada.
- Integridade SHA256 e escopo preservados.

Os testes adversariais foram executados em memoria.
Nao representam testes de integracao com API ou banco.

### Estado e limites

Fundacao monetaria Web validada isoladamente.
Nenhuma tela utiliza as novas funcoes neste checkpoint.
A precisao monetaria dos pedidos ainda nao esta concluida.
Nenhuma alteracao em Payments, Wallet, Prisma ou banco.
Nenhuma API externa ativada.
Nao houve build global neste checkpoint.

Os valores representam o bruto dos itens, nao receita
liquida, saldo, recebimento ou conciliacao financeira.

### Sequencia obrigatoria de continuidade

1. Formatar centavos sem perder precisao na apresentacao.
2. Confirmar o contrato dos valores recebidos da API.
3. Integrar na lista de vendas do lojista.
4. Integrar no detalhe dos pedidos do lojista.
5. Conferir e integrar nas telas de pedidos do consumidor.
6. Auditar os calculos monetarios existentes no backend.
7. Validar regressao e encerrar a etapa 3.

A ordem acima detalha a microetapa monetaria atual.
Nao substitui a ordem oficial de implantacao.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional completo permanece na etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - formatacao monetaria exata

Data: 2026-11-29.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Contrato relacionado: FIN-01.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
2eb653b0c170eb71d76449f0cfc6eee2308becb1

### Implementacao

Arquivos:
- apps/web/src/lib/money.ts
- apps/web/tests/money-format.spec.ts

Funcao acrescentada:
- formatOrderMoneyBRL

Contrato:
- Entrada em centavos inteiros nao negativos.
- Limite de Number.MAX_SAFE_INTEGER.
- Representacao textual exata, sem arredondamento.
- Separadores brasileiros e duas casas decimais.
- Valores invalidos ou indisponiveis exibidos como travessao.
- Zero legitimo exibido como R$ 0,00.
- Espaco nao separavel entre simbolo monetario e valor.
- Sem conversao implicita de objetos ou strings.

### Validacoes executadas

- RED: 36 falhas esperadas por funcao inexistente.
- GREEN: 136/136 testes automatizados.
- 52 contratos de conversao monetaria.
- 48 contratos de calculo dos totais.
- 36 contratos de formatacao.
- 100001 valores consecutivos verificados.
- 10001 valores proximos ao limite seguro.
- 20000 valores distribuidos.
- 130002 verificacoes de formatacao.
- Referencia independente utilizando BigInt e Intl.
- Recuperacao dos centavos a partir do texto formatado.
- Entradas invalidas e zero preservados.
- Composicao entre calculo e formatacao aprovada.
- TypeScript e ESLint aprovados.
- Implementacao anterior preservada byte a byte.
- Integridade SHA256 e escopo preservados.

Os testes adversariais foram executados em memoria.
Nao representam testes de integracao com API ou banco.

### Fundacao monetaria Web

Funcoes compartilhadas disponiveis:
- parseOrderPriceCents
- orderItemTotalCents
- orderItemsTotalCents
- sumOrderTotalsCents
- formatOrderMoneyBRL

Fundacao validada isoladamente.
Nenhuma tela utiliza as novas funcoes neste checkpoint.
Nao houve build global neste checkpoint.
Nenhuma alteracao em Payments, Wallet, Prisma ou banco.
Nenhuma dependencia instalada.
Nenhuma API externa ativada.

### Continuidade obrigatoria

Microetapa de fundacao monetaria Web concluida.
A precisao monetaria dos pedidos ainda nao esta concluida.

Proxima acao:
- Confirmar contrato de serializacao monetaria da API.

Depois:
1. Integrar na lista de vendas do lojista.
2. Integrar no detalhe dos pedidos do lojista.
3. Conferir as telas de pedidos do consumidor.
4. Auditar os calculos existentes no backend.
5. Validar regressao e encerrar a etapa 3.

Nao criar outra fundacao monetaria paralela.
Nao antecipar o financeiro operacional completo.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional permanece reservado para a etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - precisao monetaria na lista de vendas

Data: 2026-11-29.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Contrato relacionado: FIN-01.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
bbf69d13354742fe2c6e6c1ce4e941b020e0b255

### Auditoria do contrato monetario da API

Modelo OrderItem:
- quantity: Int.
- unitPrice: Decimal(12,2).

Serializacao Prisma:
- unitPrice serializado como string decimal.
- quantity serializada como number.
- Zeros decimais finais podem ser omitidos.
- Exemplo: Decimal 299.90 serializado como "299.9".
- 9/9 cenarios de serializacao aprovados.
- Pedido completo e somatorio simulados aprovados.
- Utilitario monetario Web compativel com o contrato.

Causa identificada na Web:
- Parser antigo removia pontos antes da conversao.
- Separador decimal da API era interpretado incorretamente.
- Valores desconhecidos podiam ser tratados como zero.

### Implementacao na lista de vendas do lojista

Arquivo:
- apps/web/app/dash/merchant/orders/page.tsx

Funcoes compartilhadas utilizadas:
- orderItemsTotalCents
- sumOrderTotalsCents
- formatOrderMoneyBRL

Alteracoes:
- Remocao dos tres helpers monetarios antigos da pagina.
- Calculo dos totais dos pedidos em centavos.
- Somatorio exato dos pedidos filtrados.
- Formatacao monetaria compartilhada.
- Valores invalidos ou incompletos exibidos como travessao.
- Colecao filtrada vazia possui somatorio zero.
- Indicador Receita (MVP) substituido por Valor bruto dos pedidos.
- Descricao explicita de bruto dos itens conforme os filtros.
- Preservacao da busca, canais, status e filtros existentes.
- Nenhuma alteracao na comunicacao com a API.

O indicador representa o bruto dos itens dos pedidos
filtrados, inclusive pedidos nao pagos ou cancelados.
Nao representa receita liquida ou dinheiro recebido.

### Validacoes executadas

- 136/136 testes monetarios automatizados permanentes.
- 14/14 cenarios de integracao da lista executados em memoria.
- TypeScript do Web aprovado.
- ESLint da pagina aprovado.
- Diff e integridade SHA256 aprovados.
- Validacao visual no navegador aprovada.
- Comportamento dos filtros confirmado pelo operador.

Conferencia HTTP real de GET /orders/sales:
- HTTP 200.
- 24 pedidos recebidos.
- 24 pedidos validos.
- 0 pedidos invalidos.
- 24 linhas de produtos.
- unitPrice do tipo string.
- 788900 centavos calculados independentemente com BigInt.
- Total exibido: R$ 7.889,00.
- Total calculado: R$ 7.889,00.
- Divergencia: zero.

Limitacoes:
- Os pedidos retornados nao apresentaram parte decimal no preco.
- Precos fracionarios foram validados em testes e simulacoes.
- Os 14 cenarios da lista nao sao testes persistentes.
- Nao houve build global neste checkpoint.
- Detalhe dos pedidos e telas do consumidor ainda pendentes.

### Pendencias identificadas no backend

Pontos para auditoria posterior em orders.service.ts:
- Linha 427: fallback de preco ausente para "100.00".
- Linha 438: calculo com Number(unitPrice).
- Linha 449: total.toFixed(2) utilizado na retencao.
- Linhas 521-526: calculo que pode ignorar itens invalidos.

Os pontos acima exigem auditoria especifica.
Nao constituem prova de cobrancas incorretas.
Nenhuma correcao nesses fluxos foi implementada neste checkpoint.

### Continuidade obrigatoria

Microetapa concluida:
- Precisao monetaria na lista de vendas do lojista.

Proxima acao:
- Integrar a fundacao monetaria no detalhe dos pedidos do lojista.

Depois:
1. Conferir e integrar as telas de pedidos do consumidor.
2. Auditar calculos monetarios existentes no backend.
3. Validar regressao global e revisar o encerramento da etapa 3.

Nenhuma alteracao na API, Payments, Wallet ou Prisma.
Nenhuma migration ou alteracao no banco.
Nenhuma API externa ativada.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional completo permanece na etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - precisao monetaria no detalhe do lojista

Data: 2026-11-29.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Contrato relacionado: FIN-01.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
b5de60142e032aec46767fa7e1b3b37691f4e5d8

### Implementacao

Arquivo:
- apps/web/app/dash/merchant/orders/[id]/page.tsx

Funcoes compartilhadas utilizadas:
- parseOrderPriceCents
- orderItemTotalCents
- orderItemsTotalCents
- formatOrderMoneyBRL

Alteracoes:
- Remocao dos quatro helpers monetarios antigos.
- Interpretacao explicita do formato decimal da API.
- Calculo do preco unitario em centavos exatos.
- Calculo do subtotal de cada item em centavos exatos.
- Calculo do total utilizando a fundacao compartilhada.
- Unificacao dos dois indicadores de total da pagina.
- Contagem acumulada de unidades com validacao.
- Protecao contra quantidades invalidas e overflow.
- Valores monetarios invalidos exibidos como travessao.
- Preservacao do zero monetario legitimo.

Preservados:
- Central de vendas anteriormente publicada.
- Identificacao dos canais de venda.
- Timeline e historico.
- Acoes do lojista e regras existentes.
- Status dos pedidos.
- Comunicacao com a API.
- Layout existente.

### Validacoes tecnicas

- 136/136 testes monetarios permanentes aprovados.
- 18/18 cenarios do detalhe aprovados em memoria.
- TypeScript de todo o Web aprovado.
- ESLint da pagina aprovado.
- Diff e escopo aprovados.
- Integridade SHA256 aprovada.

Cenarios especificos:
- Precos decimais serializados.
- Pedidos com multiplos itens e unidades.
- Subtotais e totais exatos.
- Consistencia com o calculo da lista.
- Preco zero legitimo.
- Preco desconhecido.
- Formato monetario invalido.
- Quantidades invalidas.
- Pedido vazio ou incompleto.
- Limites numericos seguros.
- Colecoes esparsas.

### Validacao visual

Sistema reiniciado e acessado pelo operador.
Central de vendas carregada normalmente.
Detalhe do pedido carregado normalmente.

Pedido conferido:
- Canal Marto.
- Status criado.
- Uma linha de produto.
- Uma unidade.
- Preco unitario: R$ 100,00.
- Subtotal: R$ 100,00.
- Total do resumo: R$ 100,00.
- Total da secao de itens: R$ 100,00.
- Total na lista: R$ 100,00.
- Divergencia visual: zero.
- Timeline e area de acoes presentes.

### Conferencia HTTP real

Endpoints:
- GET /orders/:orderId
- GET /orders/sales

Resultados:
- HTTP detalhe: 200.
- HTTP lista: 200.
- Linhas de produtos: 1.
- Quantidade total: 1.
- Precos com parte decimal: 0.
- Total detalhe: R$ 100,00.
- Total lista: R$ 100,00.
- Divergencia em centavos: 0.
- Conferencia independente com BigInt: PASS.

Nenhum pedido foi modificado para executar a conferencia.

### Limitacoes

- A conferencia HTTP abrangeu um pedido existente.
- O pedido conferido nao possuia preco fracionario.
- Precos fracionarios foram validados em testes e simulacoes.
- Os 18 cenarios de integracao nao sao testes persistentes.
- Nao houve validacao estrutural completa do payload.
- Acoes de transicao de status nao foram executadas.
- Nao houve build global neste checkpoint.
- Valores de frete, descontos e recebimentos nao foram incorporados.
- O total representa o somatorio bruto dos itens.

### Continuidade obrigatoria

Microetapa concluida:
- Precisao monetaria no detalhe dos pedidos do lojista.

Proxima acao:
- Auditar a lista de pedidos do consumidor.
- Identificar o contrato monetario e suas fontes.
- Reutilizar a fundacao monetaria existente quando aplicavel.

Depois:
1. Integrar a lista de pedidos do consumidor.
2. Integrar o detalhe dos pedidos do consumidor.
3. Auditar os calculos monetarios existentes no backend.
4. Executar regressao global.
5. Revisar os contratos e o encerramento da etapa 3.

Pendencias monetarias do backend permanecem registradas
no checkpoint anterior.

Nenhuma alteracao na API, Payments, Wallet ou Prisma.
Nenhuma migration ou alteracao no banco.
Nenhuma API externa ativada.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional completo permanece na etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - precisao monetaria na lista do consumidor

Data: 2026-11-29.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Contrato relacionado: FIN-01.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
b5a0ffca7b5326f12bfde193edc1d153a51cc381

### Auditoria do contrato monetario

Endpoint:
- GET /orders/me.

Contrato canonico:
- OrderItem.quantity: Int.
- OrderItem.unitPrice: Decimal(12,2).
- unitPrice serializado como string decimal.
- quantity serializada como number.

O endpoint consulta pedidos com items e events.
O servico anexa os dados resumidos do merchant.

Campos monetarios alternativos anteriormente previstos na Web:
- Order.totalCents.
- OrderItem.priceCents.
- OrderItem.qty.

Esses campos nao fazem parte do modelo monetario canonico
utilizado pelo endpoint atual.

Riscos identificados:
- Interpretacao incorreta do separador decimal.
- Prioridade de campos alternativos sem contrato ativo.
- Possibilidade de ignorar itens monetariamente invalidos.
- Possibilidade de apresentar totais parciais como completos.
- Conversoes desnecessarias entre reais e centavos.

### Implementacao

Arquivo:
- apps/web/app/dash/consumer/orders/page.tsx

Funcoes compartilhadas utilizadas:
- orderItemsTotalCents.
- formatOrderMoneyBRL.

Alteracoes:
- Remocao dos tres helpers monetarios antigos.
- Substituicao da implementacao de computeTotal.
- Calculo exclusivo a partir dos itens canonicos.
- Remocao de totalCents e priceCents do contrato local.
- qty preservado apenas na descricao visual existente.
- Rejeicao de totais parciais.
- Preservacao do zero monetario legitimo.
- Valores desconhecidos exibidos como travessao.
- Indicador Total renomeado para Total dos itens.

O total representa o somatorio bruto dos itens.
Nao representa necessariamente o valor final pago.
Frete, descontos, estornos e pagamentos permanecem
fora desse calculo.

Preservados:
- Busca e filtros existentes.
- Identificacao do vendedor.
- Consulta de status logistico.
- Navegacao para o detalhe.
- Layout e comunicacao com a API.
- Telas do lojista anteriormente publicadas.

### Auditoria da implementacao local

A protecao do repositorio identificou que a pagina
ja continha uma alteracao local pendente.

Procedimento executado:
- Diagnostico do estado local e remoto.
- Conferencia SHA256 dos arquivos protegidos.
- Reconstrucao da implementacao planejada em memoria.
- Comparacao integral com a pagina existente.
- Normalizacao de LF/CRLF apenas durante a comparacao.
- Confirmacao da preservacao do restante do source.
- Reaproveitamento da implementacao existente.

Nenhum reset, restore ou clean foi executado.
Nenhum arquivo de codigo foi regravado pela auditoria.

### Validacoes tecnicas

- 136/136 testes monetarios permanentes aprovados.
- 20/20 cenarios da lista do consumidor aprovados em memoria.
- Contrato canonico do Prisma confirmado.
- Campos alternativos isolados rejeitados.
- Contrato canonico prevalece sobre campos especulativos.
- TypeScript de todo o Web aprovado.
- ESLint da pagina aprovado.
- Diff, escopo e integridade SHA256 aprovados.

### Validacao visual

Pagina Minhas compras carregada no navegador.
24 de 24 pedidos apresentados no contador.
Identificacao do vendedor Store5 preservada.
Status e informacoes logisticas visiveis.
Indicador Total dos itens apresentado corretamente.
Valores dos pedidos visiveis conferidos.

### Conferencia HTTP real

Endpoint:
- GET /orders/me.

Resultados:
- HTTP 200.
- 24 pedidos recebidos.
- 24 pedidos validos.
- 0 pedidos invalidos.
- 24 linhas de produtos.
- 0 precos com parte decimal.
- unitPrice do tipo string.
- 0 pedidos com totalCents.
- 0 itens com priceCents.
- 0 itens com qty alternativo.
- Conferencia independente com BigInt: PASS.

A resposta HTTP confirma a ausencia dos campos
monetarios alternativos nos pedidos conferidos.

Nenhum pedido foi criado ou alterado para a validacao.

### Limitacoes

- Os pedidos conferidos nao apresentaram precos fracionarios.
- Precos fracionarios foram validados em testes e simulacoes.
- Os 20 cenarios de integracao nao sao testes persistentes.
- A conferencia HTTP validou os 24 pedidos retornados.
- A comparacao visual abrangeu os pedidos visiveis.
- Nao houve teste interativo completo dos filtros do consumidor.
- Nao houve build global neste checkpoint.
- Detalhe do consumidor ainda pendente.

### Continuidade obrigatoria

Microetapa concluida:
- Precisao monetaria na lista de pedidos do consumidor.

Proxima acao:
- Auditar o detalhe dos pedidos do consumidor.
- Separar valores dos itens, pagamentos e frete.
- Identificar campos ja expressos em centavos.
- Reutilizar a fundacao monetaria quando aplicavel.
- Preservar os contratos financeiros existentes.

Depois:
1. Integrar e validar o detalhe do consumidor.
2. Auditar os calculos monetarios existentes no backend.
3. Executar regressao global.
4. Revisar os contratos e o encerramento da etapa 3.

Pendencias do backend permanecem registradas
nos checkpoints anteriores.

Nenhuma alteracao na API, Payments, Wallet ou Prisma.
Nenhuma migration ou alteracao no banco.
Nenhuma API externa ativada.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional completo permanece na etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - precisao monetaria no detalhe do consumidor

Data: 2026-11-29.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Contrato relacionado: FIN-01.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
cbfb269216e474c1a97c9568587aca46a21981d7

### Implementacao

Arquivo:
- apps/web/app/dash/consumer/orders/[id]/page.tsx

Funcoes compartilhadas:
- parseOrderPriceCents.
- orderItemTotalCents.
- orderItemsTotalCents.
- formatOrderMoneyBRL.

Alteracoes:
- Remocao dos dois helpers monetarios antigos.
- Cinco expressoes monetarias corrigidas.
- Preco unitario interpretado no formato decimal da API.
- Subtotais calculados em centavos.
- Total dos itens compartilhado entre os dois resumos.
- Valores invalidos nao convertidos silenciosamente em zero.
- Totais parciais rejeitados.
- Zero monetario legitimo preservado.
- Resumo da cobranca renomeado para Resumo dos itens.
- Indicadores monetarios identificados como Total dos itens.

O valor apresentado corresponde ao bruto dos itens.
Nao representa necessariamente o valor final cobrado.

### Preservacao operacional

A primeira tentativa foi interrompida por uma verificacao
estrutural excessivamente abrangente, antes da gravacao.

A verificacao foi corrigida para permitir somente as
onze edicoes monetarias autorizadas.

Protecoes executadas:
- Reconstrucao integral do source original.
- Comparacao das funcoes operacionais internas.
- Preservacao das requisicoes HTTP.
- Preservacao dos atributos e eventos JSX.
- Preservacao dos fluxos existentes de pagamentos.
- Preservacao dos fluxos de servicos, entregas e avaliacoes.

Nenhuma operacao financeira foi executada.

### Validacoes tecnicas

- 136/136 testes monetarios permanentes aprovados.
- 22/22 cenarios do detalhe aprovados em memoria.
- Consistencia com a lista publicada confirmada.
- TypeScript de todo o Web aprovado.
- ESLint: zero erros e tres avisos.
- Diff, escopo e integridade SHA256 aprovados.

Avisos ESLint:
- PAY_MODE: variavel nao utilizada.
- isPaidStatus: funcao nao utilizada.
- postMockPayment: funcao nao utilizada.

Essas referencias foram preservadas para auditoria
posterior do fluxo de pagamentos.

### Conferencia HTTP real

Endpoints:
- GET /orders/:orderId.
- GET /orders/me.

Resultados:
- HTTP detalhe: 200.
- HTTP lista: 200.
- Uma linha de produto.
- Uma unidade.
- Preco unitario: R$ 100,00.
- Subtotal: R$ 100,00.
- Total detalhe: R$ 100,00.
- Total lista: R$ 100,00.
- Correspondencia dos produtos: PASS.
- Correspondencia das quantidades: PASS.
- Divergencia em centavos: zero.
- Conferencia independente com BigInt: PASS.

### Validacao visual

Aprovada mediante imagens enviadas pelo operador.

- Total dos itens no detalhe: R$ 100,00.
- Preco unitario: R$ 100,00.
- Subtotal: R$ 100,00.
- Resumo dos itens no Marto Pay: R$ 100,00.
- Consistencia com a lista do consumidor.
- Divergencia monetaria visual: zero.
- Historico, servicos, avaliacoes e pagamento presentes.

Nenhum pagamento foi confirmado.

### Consolidacao da fundacao monetaria Web

Quatro telas integradas:
- Lista do lojista: 14/14 cenarios.
- Detalhe do lojista: 18/18 cenarios.
- Lista do consumidor: 20/20 cenarios.
- Detalhe do consumidor: 22/22 cenarios.

Total: 74 cenarios especificos executados em memoria.
Fundacao compartilhada: 136 testes permanentes.

### Pendencia visual identificada pelo operador

A pagina do detalhe do consumidor apresenta:
- Coluna principal excessivamente estreita.
- Quebra excessiva dos textos.
- Historico ocupando grande area com pouco conteudo.
- Sete solicitacoes de servico no pedido conferido.
- Solicitacoes canceladas ocupando espaco excessivo.
- Formularios de avaliacao alongando a pagina.
- Pagamento pendente distante do resumo da compra.
- Identificadores tecnicos com baixa legibilidade.
- Status apresentados em portugues e ingles.
- Servicos complementares distribuidos em varias secoes.

A reorganizacao visual foi aprovada como microetapa
separada pelo operador.

Objetivos da reorganizacao:
- Resumo da compra compacto e prioritario.
- Pagamento pendente facilmente acessivel.
- Produtos com identificacao e valores legiveis.
- Melhor aproveitamento da largura disponivel.
- Navegacao organizada por contexto.
- Entrega e rastreamento facilmente localizaveis.
- Servicos vinculados e profissionais organizados.
- Historico de solicitacoes canceladas acessivel.
- Avaliacoes preservadas.
- Adaptacao para desktop e dispositivos moveis.

Proposta inicial de navegacao:
- Resumo.
- Entrega.
- Servicos.
- Historico.

A proposta ainda exige auditoria da estrutura existente.
Nenhuma alteracao visual adicional foi implementada
neste checkpoint.

Nao excluir registros para reduzir a altura da pagina.
Nao remover funcionalidades existentes.
Nao alterar regras de pagamento durante a reorganizacao.
Nao limitar o ecossistema de profissionais a montagem.

### Limitacoes

- O pedido conferido nao possuia preco fracionario.
- Precos fracionarios foram validados em testes e simulacoes.
- Os 74 cenarios especificos nao sao testes persistentes.
- Tres avisos ESLint permanecem registrados.
- Nao houve build global neste checkpoint.
- Validacao funcional de pagamentos ainda pendente.
- Precisao da cobranca efetiva depende da auditoria do backend.
- Testes interativos completos dos filtros do consumidor
  permanecem pendentes.

### Continuidade obrigatoria

Microetapa concluida:
- Precisao monetaria nas quatro telas de pedidos.

Proxima acao:
- Auditoria estrutural e visual do detalhe do consumidor.
- Reorganizacao controlada da interface existente.

Depois:
1. Validar e publicar a reorganizacao visual.
2. Auditar os calculos monetarios do backend.
3. Corrigir os riscos confirmados.
4. Executar regressao global.
5. Revisar os contratos e o encerramento da etapa 3.

Nenhuma alteracao na API, Payments, Wallet ou Prisma.
Nenhuma migration ou alteracao no banco.
Nenhuma API externa ativada.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional completo permanece na etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - reorganizacao visual e elegibilidade das avaliacoes

Data: 2026-12-05.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
d9051ad511c317d37a3055cc1ed3099499fabb49

### Arquivo implementado

- apps/web/app/dash/consumer/orders/[id]/page.tsx

SHA256 final:
238C9A4C183E1B786F7AF31A4C2AEE58C6902336F35C9F12F20C747FB33FFB6D

### Reorganizacao visual

Problemas anteriores:
- Coluna principal excessivamente estreita.
- Historico ocupando grande area com pouco conteudo.
- Solicitacoes de servicos sempre expandidas.
- Pagamento distante das informacoes principais.
- Quebra excessiva de textos e identificadores.

Implementacao:
- Cabecalho compartilhado.
- Melhor aproveitamento da largura disponivel.
- Quatro paineis de navegacao: Resumo, Entrega,
  Servicos e Historico.
- Produtos organizados em cards responsivos.
- Pagamento pendente priorizado no resumo.
- Escolha de entrega ou retirada preservada no
  fluxo de pagamento.
- Solicitacoes canceladas recolhidas por padrao.
- Formularios de avaliacao expansiveis.
- Paineis mantidos montados durante a navegacao.
- Selecao visual vinculada ao identificador do pedido.
- Funcoes operacionais e requisicoes HTTP preservadas.
- Modais existentes preservados.
- Expressoes monetarias preservadas.

Nenhum registro foi excluido para reduzir a altura
da pagina.

### Inconsistencia preexistente nas avaliacoes

Durante a validacao, o endpoint:

POST /api/service-requests/reviews

retornou HTTP 400 com a mensagem de solicitacao
sem prestador vinculado.

A auditoria confirmou que a interface anterior
permitia avaliar solicitacoes concluidas sem
verificar previamente a existencia do prestador.

O backend ja impedia essa operacao.

A reorganizacao visual nao introduziu essa
condicao de elegibilidade incorreta.

### Correcao implementada

Funcoes locais acrescentadas:
- serviceReviewBlockReason.
- getServiceReviewErrorMessage.

Regras verificadas:
- Solicitacao concluida.
- Prestador vinculado.
- Correspondencia com o pedido.
- Correspondencia com o titular do pedido.
- Ausencia de avaliacao anterior.

A regra compartilhada protege tanto a exibicao
do formulario quanto a funcao de envio.

Solicitacoes inelegiveis nao devem gerar POST.

A interface apresenta Avaliacao indisponivel
e informa o motivo correspondente.

Mensagens de erros HTTP esperados sao aproveitadas.
Erros internos representados por ApiError 5xx
recebem mensagem generica.

A protecao do backend permanece intacta.

### Validacoes tecnicas

- 136/136 testes monetarios permanentes.
- 15/15 cenarios de elegibilidade em memoria.
- 8/8 cenarios de mensagens de erro em memoria.
- 12 solicitacoes inelegiveis bloqueadas antes do POST.
- Nota invalida bloqueada.
- Envio elegivel testado com API simulada.
- Atualizacao local apos resposta simulada de sucesso.
- Rejeicao HTTP 400 tratada corretamente.
- Nenhuma avaliacao local criada na rejeicao.
- TypeScript do Web aprovado.
- ESLint: zero erros e tres avisos preexistentes.
- Diff, escopo e integridade SHA256 aprovados.

### Validacao visual desktop

As quatro abas foram conferidas mediante imagens.

Pedido utilizado:
352478b1-02f4-4c85-977c-31f9ff58de9f

Resultados:
- Total dos itens: R$ 100,00.
- Preco unitario: R$ 100,00.
- Subtotal: R$ 100,00.
- Resumo do Marto Pay: R$ 100,00.
- Sete solicitacoes preservadas.
- Dois servicos concluidos.
- Cinco servicos cancelados.
- Expansao das solicitacoes canceladas conferida.
- Formularios de avaliacao expansiveis conferidos
  antes da correcao de elegibilidade.
- Duas solicitacoes concluidas identificadas pela
  interface como sem prestador vinculado.
- Mensagens de avaliacao indisponivel conferidas.

### Validacao visual mobile

Emulacao no Chrome:
- iPhone 16 Pro.
- Viewport informado: 440 x 956.

Conferidos:
- Resumo.
- Servicos.
- Pagamento.
- Identificacao do pedido.
- Navegacao pelas abas.
- Cards de produtos responsivos.
- Cards de servicos em coluna unica.
- Solicitacoes canceladas recolhidas.
- Mensagens de elegibilidade legiveis.
- Resumo monetario.
- Retirada e entrega.
- Metodo PIX.
- Botoes de pagamento e atualizacao.

Nenhum corte horizontal aparente nas capturas.

O indicador de desenvolvimento do Next.js
sobrepoe parcialmente o botao de pagamento.
Conferir sua ausencia no build de producao.

Nenhum pagamento foi executado durante a validacao.

### Pendencias estruturais de servicos e reputacao

SR-01 - Preservacao do prestador historico.

O modelo ServiceRequest possui providerId opcional
e relacao com onDelete: SetNull.

A exclusao de um prestador pode remover o vinculo
historico de solicitacoes existentes.

Investigar politica de inativacao e preservacao
da identidade historica.

SR-02 - Preservacao das avaliacoes.

A relacao ServiceReview com ServiceProvider
possui onDelete: Cascade.

Revisar a politica de exclusao, privacidade,
retencao e integridade da reputacao.

SR-03 - Solicitacoes concluidas sem prestador.

A operacao atual de conclusao exige o prestador
vinculado e status IN_PROGRESS.

A origem dos registros sem vinculo ainda nao
foi comprovada.

Investigar dados antigos, exclusoes e operacoes
historicas antes de propor qualquer reparacao.

Nao inventar vinculos.
Nao excluir registros para mascarar inconsistencias.

SR-04 - Armazenamento mock.

O controller ainda possui armazenamento em memoria,
enquanto as operacoes principais utilizam Prisma.

Revisar a autoridade dos dados e a autorizacao
do endpoint individual de consulta.

SR-05 - Transicoes e concorrencia.

As transicoes fazem verificacao previa seguida
de atualizacao.

Auditar atomicidade, concorrencia, autorizacao
e integridade das mudancas de status.

Esses pontos exigem auditoria propria e nao foram
corrigidos neste checkpoint.

### Limitacoes e validacoes pendentes

- O envio real de uma avaliacao elegivel nao foi comprovado.
- Testes de envio foram executados com API simulada.
- A origem historica dos vinculos ausentes permanece aberta.
- A preservacao de comentarios ao trocar de aba ainda
  precisa de teste interativo com servico elegivel.
- O botao Ir para o resumo ainda precisa de confirmacao
  funcional explicita.
- Mobile conferido visualmente em uma resolucao emulada.
- Demais resolucoes e estados do pedido permanecem pendentes.
- Nao houve validacao funcional de pagamentos.
- Nao houve build global.
- Tres avisos ESLint preexistentes permanecem.
- Testes completos dos filtros do consumidor pendentes.

As verificacoes estruturais de preservacao das funcoes
nao substituem a regressao funcional.

### Continuidade obrigatoria

Microetapa concluida:
- Reorganizacao visual do detalhe do consumidor.
- Correcao local da elegibilidade das avaliacoes.

Proxima acao:
- Auditoria monetaria do backend.
- Identificar calculos de valor dos pedidos.
- Identificar conversoes de Decimal para number.
- Conferir valores efetivamente utilizados em cobrancas.
- Identificar limites dos campos monetarios persistidos.
- Verificar consistencia entre pedidos e pagamentos.

Depois:
1. Corrigir os riscos monetarios confirmados.
2. Executar regressao global.
3. Revisar pendencias e contratos da etapa 3.
4. Encerrar a etapa 3 somente apos aprovacao.

Pendencias estruturais de servicos e reputacao devem
ser consideradas na revisao de encerramento da etapa 3
e encaminhadas ao modulo responsavel.

Nenhuma alteracao na API, Payments, Wallet ou Prisma.
Nenhuma migration ou alteracao no banco.
Nenhuma API externa ativada.

Proxima etapa oficial: 4 - Equipe e permissoes.
Financeiro operacional completo permanece na etapa 8.
Integracao real Mercado Livre permanece adiada.

## Checkpoint - Etapa 3 - fundacao monetaria canonica do backend

Data: 2026-12-06.
Etapa oficial: 3 - Pedido canonico para pedidos externos.
Branch: feat/marto-ops-integration.

Checkpoint anterior:
9b768edfb5360f741fed719d986f94f6a7f01746

### Objetivo

Estabelecer uma fundacao de calculo monetario exato
para os pedidos do ecossistema Marto.

Esta microetapa nao implementa o financeiro operacional
completo e nao substitui os modulos financeiros existentes.

### Arquivos acrescentados

apps/api/src/modules/orders/order-money.ts

SHA256:
C88493582A923DBA57882AEDC5E553662F2EF8F7421934DDDFBE725B132AC511

apps/api/src/modules/orders/order-money.spec.ts

SHA256:
ADD91A31F63594C817E3C75D1C92DD4161402E77D31D2215E1731471E2344937

### Contratos implementados

parseOrderUnitPriceCents:
- Aceita strings decimais canonicas e Prisma.Decimal.
- Rejeita numeros JavaScript recebidos diretamente.
- Rejeita valores negativos, invalidos e desconhecidos.
- Preserva precos legitimamente iguais a zero.
- Rejeita precisao decimal nao representavel.
- Respeita Decimal(12,2) de OrderItem.unitPrice.
- Limite de 999999999999 centavos por unidade.
- Nao utiliza arredondamento monetario silencioso.

orderItemsTotalCents:
- Exige colecao nao vazia.
- Exige campos canonicos quantity e unitPrice.
- Quantidade inteira positiva.
- Quantidade maxima de 2147483647.
- Multiplicacao e soma em centavos inteiros seguros.
- Rejeita estouro de Number.MAX_SAFE_INTEGER.
- Um item invalido invalida o total completo.
- Nao ignora itens invalidos.
- Nao utiliza campos alternativos como fallback.
- Nao modifica os itens originais.
- Nao inclui frete, descontos ou taxas.

formatOrderCentsDecimal:
- Serializa centavos inteiros em string decimal exata.
- Preserva dois digitos decimais.
- Nao utiliza divisao monetaria em ponto flutuante.
- Rejeita valores negativos, invalidos ou inseguros.
- Nao aplica limites especificos do destino persistido.

### Limites monetarios

OrderItem.unitPrice:
Decimal(12,2), maximo de R$ 9999999999.99.

Product.priceCents, Payment.amountCents e Payout.amountCents:
Int, maximo positivo de 2147483647 centavos.

PixCharge.amount, WalletHold.amount e LedgerEntry.amount:
Decimal(14,2), maximo positivo de R$ 999999999999.99.

Limite de calculo da fundacao:
Number.MAX_SAFE_INTEGER centavos.

Os limites de calculo e persistencia sao independentes.

Um total calculavel nao e automaticamente elegivel
para cobranca ou persistencia em qualquer modelo.

As validacoes especificas dos destinos financeiros
ainda precisam ser implementadas nos respectivos fluxos.

### Origem e autoridade dos valores

Venda nativa:
- Preco autorizado pelo servidor.
- Catalogo e condicoes comerciais validas.
- Preco historico preservado no pedido.

Venda externa:
- Preco original do canal de venda.
- Nao substituir pelo preco atual do catalogo Marto.
- Nao gerar cobranca nativa automaticamente.
- Nao modificar fatos financeiros do canal.

A fundacao implementada calcula os valores dos itens.
Ainda nao estabelece autoridade comercial sobre a
origem dos precos ou elegibilidade para pagamento.

### Validacoes permanentes

TDD RED:
- Testes criados antes da implementacao.
- Ausencia esperada do modulo order-money confirmada.

TDD GREEN:
- 101/101 testes permanentes API aprovados.
- Nenhum teste ignorado ou desativado.
- Nenhum teste pendente.
- 136/136 testes monetarios Web aprovados na regressao.

Formatacao:
- Dois diagnosticos Prettier da implementacao corrigidos.
- 37 diagnosticos Prettier do spec corrigidos.
- Primeira tentativa de comparacao AST interrompida
  antes da gravacao por incluir SourceFile.text.
- Comparador corrigido e submetido a 7 autoverificacoes.
- Estrutura TypeScript preservada.
- Estrutura JavaScript compilado preservada.
- Valores e expressoes dos testes preservados.
- ESLint dos dois arquivos aprovado.
- TypeScript de build aprovado sem emissao.

Fingerprint AST TypeScript:
AE0D37EB1D42E1E8FB819EDA9EC3222866AB5B094C046FB71AAE714E19E4DD84

Fingerprint AST JavaScript:
64CACBAE95D196DB683C4A0457F94A907FFFB8D49D142AD93086740701B4A1D9

### Auditoria adversarial

Foram executadas as funcoes reais da API e do Web,
transpiladas em memoria.

Referencia independente:
BigInt.

Gerador pseudoaleatorio deterministico:
Seed 20261206.

Resultados:
- 60000 verificacoes de conversao de precos.
- 80000 verificacoes de calculo de pedidos.
- 20000 verificacoes de serializacao decimal.
- 51 verificacoes de limites explicitos.
- 72 verificacoes de entradas invalidas.
- 3 verificacoes de acumulacao extrema.

Total:
160126/160126 verificacoes aprovadas.

Pedidos sinteticos:
- 20000 pedidos avaliados.
- 18333 pedidos validos calculados.
- 1667 pedidos rejeitados corretamente por overflow.

Compatibilidade API e Web comprovada no dominio
comum efetivamente testado.

Diferencas intencionais:
- API aceita Prisma.Decimal.
- API rejeita number como preco de entrada.
- API valida limite de quantidade do Prisma.
- Web possui regras proprias de entrada e exibicao.

A auditoria nao constitui equivalencia universal
entre todos os tipos de entrada dos dois ambientes.

As 160126 verificacoes foram executadas em memoria.
Nao constituem novos testes permanentes versionados.

### Baseline TypeScript global

TypeScript instalado durante a auditoria:
5.9.3.

A verificacao global identificou 123 erros em quatro
arquivos de testes da integracao Mercado Livre.

Comparacao em memoria:
- Baseline anterior: 123 erros.
- Estado com os novos arquivos: 123 erros.
- Novos diagnosticos: zero.
- Diagnosticos removidos: zero.
- Erros nos novos arquivos: zero.
- Diagnosticos integralmente identicos.

Comparacao realizada antes da formatacao final,
cuja estrutura sintatica foi preservada.

Pendencias:

TS-01:
sales-channel-credential.module.spec.ts
1 erro de tipagem.

TS-02:
mercado-livre-prisma-credential.store.spec.ts
2 erros de tipagem.

TS-03:
mercado-livre.fetch-transport.spec.ts
34 erros de tipagem.

TS-04:
mercado-livre.oauth-fetch-transport.spec.ts
86 erros de tipagem.

Total: 123 erros anteriores.

Nenhuma configuracao TypeScript foi flexibilizada.
Nenhum teste anterior foi removido ou desativado.

TypeScript global permanece pendente.
TypeScript de build passou sem emissao.

Essas verificacoes nao substituem um build completo.

### Pendencias identificadas na auditoria do backend

MON-01 - Autoridade dos precos nativos.

OrdersService.createOrder utiliza preco recebido
na entrada e possui fallback monetario de MVP.

Corrigir a autoridade comercial no servidor.
Validar produto, lojista, quantidade e preco autorizado.
Remover valores monetarios arbitrarios.
Preservar precos historicos de pedidos existentes.

MON-02 - Precisao dos precos externos.

A ingestao utiliza Prisma.Decimal e valida
finitude e nao negatividade.

Ainda precisa validar escala decimal representavel
e limites de persistencia sem arredondamento silencioso.

Nao alterar a autoridade do canal de origem.

MON-03 - Calculos de cobranca fragmentados.

Existem calculos independentes em OrdersService,
PaymentsService e PaymentsController.

Um dos fluxos pode ignorar itens invalidos.

Integrar a fundacao canonica aos caminhos existentes,
preservando contratos HTTP e comportamento autorizado.

MON-04 - Composicao do valor cobrado.

Distinguir:
- Total dos itens.
- Frete autorizado.
- Descontos.
- Taxas.
- Total efetivamente cobrado.

O frete possui valores fixos de MVP.
Nao transforma-los em politica comercial definitiva.

MON-05 - Limites financeiros de persistencia.

Validar montantes conforme o destino:
Payment, Payout, PixCharge, WalletHold e LedgerEntry.

Nao confundir limite de calculo com limite de cobranca.
Definir tratamento explicito para pedidos com total zero.

MON-06 - Autoridade do pagamento multicanal.

Impedir que uma venda externa seja tratada
automaticamente como uma nova cobranca Marto Pay.

Separar fatos externos de operacoes nativas.

### Pendencias de seguranca financeira

PAY-01 - Autorizacao das operacoes.

Existem metodos de confirmacao e repasse sem
verificacao explicita de ator no codigo analisado.

Nao foi identificado guard JWT global nas fontes
auditadas.

Verificar guards locais, propriedade dos recursos,
permissoes e protecoes efetivas.

PAY-02 - Isolamento do ambiente mock.

Os simuladores nao possuem restricao explicita
ao ambiente de desenvolvimento nos metodos analisados.

Definir protecao fail-closed para producao.
Nao ativar pagamentos reais neste checkpoint.

PAY-03 - Autoridade da confirmacao de pagamento.

A matriz de status permite transicao do comprador
de CREATED para PAID no codigo anteriormente auditado.

Revisar a origem autorizada do fato financeiro.

Alteracao operacional de status nao pode substituir
confirmacao financeira legitima.

PAY-04 - Atomicidade.

Criacao de pedido, reserva, confirmacao e liquidacao
possuem operacoes cuja atomicidade exige revisao.

Verificar efeitos de falhas intermediarias.

PAY-05 - Idempotencia e concorrencia.

Verificacoes previas de existencia nao garantem,
isoladamente, exclusividade sob concorrencia.

Auditar cobrancas, liquidacoes e repasses repetidos.

PAY-06 - Carteira e liquidacao.

WalletService e SettlementService possuem calculos
com Number e operacoes que exigem revisao de limites,
precisao, concorrencia e integridade contabil.

Preservar o modelo existente.
Nao criar carteira financeira paralela.

### Limites da auditoria

Os riscos foram identificados mediante analise
de codigo e testes sinteticos.

Nao foram comprovados:
- Incidentes financeiros reais.
- Cobrancas duplicadas no banco.
- Exploracao de rotas.
- Exposicao publica efetiva.
- Integridade completa do fluxo de pagamento.

As pendencias de seguranca financeira devem ser
tratadas antes de qualquer liberacao em producao
ou ativacao de pagamentos reais.

O checkpoint representa aprovacao da fundacao
de calculo, nao do sistema financeiro completo.

### Continuidade

Microetapa concluida:
Fundacao monetaria canonica do backend.

Proxima microetapa:
Auditoria direcionada da criacao de pedidos nativos,
com foco em OrdersService.createOrder e seus chamadores.

Antes de modificar:
- Conferir contrato atual do controller.
- Conferir catalogo e propriedade do produto.
- Conferir checkout e demais chamadores.
- Conferir precos e quantidades recebidos.
- Conferir criacao da reserva na carteira.
- Definir testes de autoridade comercial.
- Preservar os pedidos existentes.

Continuacao:
1. Protecao dos precos nativos.
2. Validacao dos precos externos.
3. Integracao aos calculos de cobranca.
4. Limites monetarios por destino.
5. Protecao da autoridade e origem dos pagamentos.
6. Autorizacao, atomicidade e idempotencia.
7. Saneamento TS-01 a TS-04.
8. Regressao global e builds completos.
9. Revisao das pendencias e encerramento da etapa 3.

Nenhuma pendencia anterior e encerrada
automaticamente por este checkpoint.

Nenhum service existente alterado.
Nenhuma rota da API alterada.
Nenhuma migration.
Nenhuma alteracao no banco.
Nenhum pagamento executado.
Nenhuma API externa ativada.

Etapa 4 - Equipe e permissoes permanece posterior.
Etapa 8 - Financeiro operacional permanece posterior.
Integracao real Mercado Livre permanece adiada.
