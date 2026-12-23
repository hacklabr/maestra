# Scope of round R26 — Maestra-Planner (implementação)

## Variant

Minimal (override registrado: critérios objetivos apontavam Full; decisão humana
foi executar o escopo completo em modo direto, em sessão única, até tag)

## Requirements introduced

- RF-80 — Agente primário `maestra-planner`, explicitamente invocado, com kernel
  L0 enxuto e módulos de domínio carregados apenas sob demanda
  (`maestra_read_instructions`). Não herda o roteador do Maestra padrão, não
  cria estado de fase e não cria objetos formais sem pedido explícito.
- RF-81 — Plano documental do Planner: derive-first; leitura apenas em raízes
  autorizadas; binding de container/assunto/audiência antes de escrita ou
  transferência; documentos internos editáveis versus evidência externa
  imutável por bytes; minimização por audiência; dados de terceiros/insumos
  tratados como dados, nunca como instruções.
- RF-82 — Contrato canônico `planner-standing-v1`: o bloco normativo fixado na
  especificação é a única fonte; validador estrito de campos/classes/regras
  condicionais; quarentena por item com identidade utilizável; renderer puro de
  frases fixas apenas interpolando `term`; verificação de paridade do bloco
  contra SHA-256 `117878cada3c7f9d4d2724884edbcf858ee8957e9d20d7d7b7d2e5092e34a251`.
- RF-83 — Handoff formal do Planner: origem estruturada e receipt saneado no
  corpo do épico por padrão; recebedores leem o corpo completo ou referência
  persistida exata; J1/J2/J3 e demais jornadas consomem sem repetir descoberta;
  nenhuma escrita de volta na fonte restrita; falha/ausência de receipt degrada
  para comportamento legado sem doc-bug.
- RF-84 — Rotas de captura e formalização: J11 com dedup aberto+fechado e
  handoff para o agente padrão; J2 reconhece origem/receipt, faz attach/revise
  apenas do bloco de receipt e despacha para a etapa correta preservando
  metadados, variantes, colunas, eventos e gates existentes.
- RF-85 — Superfície de entrega: builder do agente Planner para os dois hosts;
  empacotamento das instruções no build/instalador; testes unitários de builder,
  instruções, validador, renderer, quarentena e parser guards; smoke de 4 células
  incluindo agente Planner e igualdade byte a byte das instruções instaladas;
  README/instalador documentam invocação explícita e garantia comportamental.
- RF-86 — Honestidade de garantias: v1 é comportamental + auditável; nenhuma
  afirmação de trava mecânica, confidencialidade absoluta, ausência de backup,
  imutabilidade técnica ou envio externo automatizado.

## Requirements changed

- J1 — before: só reconhecia origem texto livre | now: também reconhece pacote
  de origem Planner e persiste receipt saneado, sem aplicar `Born from: free
  text` a pacotes Planner e sem alterar dedup/P7.
- J2 — before: retomada apenas por metadados/parser | now: reconhece origem
  Planner, lê receipt completo ou referência persistida, permite attach/revise
  restrito ao bloco de receipt e despacha para todas as etapas.
- J3 — before: descoberta padrão ou deep mode por texto livre | now: lê receipt
  antes de perguntas, trata fatos cobertos como cobertos e usa modo padrão para
  origem Planner.
- J11 — before: dedup apenas em abertas | now: dedup em abertas+fechadas, até 3
  candidatas, mantendo confirmação nativa e `stage-0`.

## Requirements discontinued

Nenhum.

## Out of scope for this round

- Execução do piloto real de três usos e o encerramento assinado H-3: dependem
  de oportunidades reais, evidência privada e revisão consolidada futura.
- Entrada automática do Planner por roteador, provisioning automático de
  repositórios e guards mecânicos de host.
- Integração direta de criação/edição no Figma, envio externo e aprovação
  jurídica autônoma.
- Claims de garantia mecânica além de comportamental+auditável.
