# Deviations of round R27 — implementação mínima consentida

<!-- Every divergence between what was planned and what was implemented.
     An undeclared deviation is the embryo of contradictory documentation. -->

## Deviation 1 — QA humano substituído por merge local e tag por decisão do humano
- **Planned:** após o aceite do PR #70, seguir o workflow `post-pr-acceptance: qa` e obter veredicto humano de QA antes da reconciliação.
- **Implemented:** o humano determinou merge local da branch em `main` e criação da tag `v1.7.2` sem executar a sessão de QA. O override vale somente para esta rodada; o workflow permanece `qa` para as próximas.
- **Reason:** nas palavras do humano: "faça o merge localmente e crie uma tag".
- **Decision registered at:** https://github.com/hacklabr/maestra/issues/41#issuecomment-8230096542
- **Reference document updated:** `docs/rounds/R27-2026-12-implementacao-minima-consentida/scope.md` — adendo de execução de 2026-12-30.

## Deviation 2 — Release patch local incluído no fechamento
- **Planned:** a alternativa A previa somente as quatro instruções e suas verificações, sem release.
- **Implemented:** depois do merge local, `npm version patch` atualizou `package.json` e `package-lock.json`, gerou o commit `14e181d` e a tag local `v1.7.2`. Nenhum push foi realizado.
- **Reason:** nas palavras do humano: "faça o merge localmente e crie uma tag".
- **Decision registered at:** https://github.com/hacklabr/maestra/issues/41#issuecomment-8230096542
- **Reference document updated:** `docs/rounds/R27-2026-12-implementacao-minima-consentida/scope.md` — adendo de execução de 2026-12-30.
