# Scope of round R27 — implementação mínima consentida

> RECORD — selado no fechamento da round. Demanda: evolução da issue #41. Origem: F062 (dogfooding, observado em uso).

## Variant

minimal — um comportamento observável: nenhuma implementação começa sem entendimento confirmado e aprovação explícita de uma solução proporcional ao requisito.

## Approved briefing

**Problem:** o gate de consentimento existente pode ocorrer depois de a Maestra já ter interpretado o requisito e escolhido uma solução excessiva. Em uso real, isso produziu infraestrutura, testes live e consumo de tempo/tokens sem autorização; em outro projeto, um pedido de script SQL de uso único virou uma plataforma com rollback e extensa suíte de testes.

**Success metric:** diante de um pedido delimitado e de uso único, a Maestra apresenta seu entendimento, propõe a menor implementação que atende ao requisito sem descuidar da segurança e aguarda a escolha humana antes de qualquer implementação. A solução executada corresponde à alternativa aprovada; qualquer ampliação posterior volta ao humano.

**Constraints:** vale no fluxo standard e no Direct, inclusive para process work nas próprias instruções do plugin. A alternativa intermediária é opcional e precisa ter ganho concreto explicado. Segurança necessária não pode ser cortada para simplificar, nem usada como justificativa genérica para ampliar escopo sem risco concreto. Descoberta e perguntas de esclarecimento são permitidas; implementação sem alinhamento não é.

**Current-state anchor:** J2, J5, o kernel Direct e microcopy §7.13 já exigem explicação da tarefa, resposta a dúvidas, plano de execução e consentimento explícito antes da implementação. Falta tornar obrigatórias a confirmação do requisito, a análise da menor implementação segura e a aprovação da solução proporcional.

## Requirements introduced

- **RF-87 — Requisito confirmado e implementação mínima segura aprovada:** antes de qualquer implementação, o facilitador apresenta seu entendimento do requisito e resolve com o humano as ambiguidades relevantes; propõe a **menor implementação que atende ao requisito sem descuidar da segurança**, explicitando o que inclui e o que deixa de fora; pode oferecer uma alternativa intermediária somente com ganho concreto de qualidade, manutenção ou segurança; e implementa somente a alternativa explicitamente aprovada. Qualquer expansão posterior — incluindo plataforma, rollback, oráculos, testes live ou infraestrutura adicional — exige nova consulta e aprovação. Se a alternativa aprovada for inviável, o facilitador para e apresenta nova proposta. A regra vale para fluxo standard, Direct e process work nas instruções do plugin.

## Requirements changed

- **Microcopy §7.13 e pontos de aplicação do consent gate (J2/J5/kernel Direct):** antes: alinhamento da tarefa e do plano seguido de consentimento | agora: o alinhamento também comprova entendimento confirmado do requisito e apresenta a implementação mínima segura (e, opcionalmente, uma intermediária justificada) antes do pedido de consentimento.

## Acceptance criteria

- Dado um pedido de SQLs para higienização executada uma única vez, a proposta mínima apresentada é equivalente a um script ou lista de SQLs, não uma plataforma.
- Nenhuma edição, worktree ou delegação de implementação ocorre antes da aprovação explícita da proposta.
- A regra vale no fluxo standard e no Direct, inclusive para alterações das próprias instruções da Maestra.
- Uma alternativa mais robusta só pode ser executada se tiver sido apresentada e escolhida pelo humano.
- Segurança necessária permanece obrigatória; proteções adicionais com impacto substancial exigem risco concreto explicado e aprovação.
- Testes e demais cuidados de qualidade permanecem proporcionais à solução aprovada.
- Se surgir expansão ou inviabilidade durante a execução, o trabalho para e uma nova proposta é apresentada antes de qualquer ampliação.

## Requirements discontinued

(nenhum)

## Out of scope for this round

- Criar plataforma ou sistema automático para medir complexidade.
- Impor orçamentos numéricos de tokens ou tempo.
- Exigir sempre duas alternativas; a intermediária é opcional.
- Proibir robustez ou testes quando aprovados conscientemente pelo humano.
- Alterar máquina de estados, aritmética de gates ou a mecânica de execução depois do consentimento.

## Execution addendum — 2026-12-30

Por decisão explícita do humano ("faça o merge localmente e crie uma tag"), a sessão de QA desta rodada foi substituída por merge local em `main` e release patch local `v1.7.2`. O override foi registrado antes da operação e não altera o workflow permanente. O release atualizou `package.json` e `package-lock.json`; nenhum push foi autorizado ou executado. Ver `deviations.md`, desvios 1 e 2.
