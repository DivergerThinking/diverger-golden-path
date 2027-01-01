# Changelog

All notable changes to the Diverger golden path template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses version numbers as described in [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Each version is tagged `golden-path--v<version>`, and `.diverger/plantilla.json` carries the same version.

## [0.6.6] - 2027-01-01

### Fixed

- In a team, the pull request of a plan can be merged once another person approves it (DivergerThinking/Diverger-ExP-Harness#1527). The harness opens it, but its commit belongs to whoever pushed the branch, and the check `otra-persona` only looked at the commits of the harness, so it always failed and the unattended loop could not start. In a `plan/` branch, whoever launched it is now the one in «Lanzado por», which the workflow writes; that person and the authors of the commits still cannot approve it. Nothing changes for the pull request of a task.

## [0.6.5] - 2027-01-01

### Fixed

- Whoever works alone can now approve the pull request of `/diverger:setup` (DivergerThinking/Diverger-ExP-Harness#1526). `diverger-plan.yml` also opens, with the identity of the harness, the pull request of the branch `diverger-setup`; opened by the person, GitHub did not let them approve it and the rules of the branch ask for an approval. It does not turn on auto-merge: a person merges it.

## [0.6.4] - 2026-12-31

### Fixed

- Dependabot no longer proposes major versions of `typescript` (DivergerThinking/Diverger-ExP-Harness#1523). TypeScript 7 cannot be installed until `openapi-typescript` and `typescript-eslint` accept it, so every new application got, minutes after it was created, a pull request in red and the issue that reports it. Major versions are raised by hand in the template; minor and patch updates still arrive, and «Estado de las dependencias» still shows the version it is behind.

## [0.6.3] - 2026-12-31

### Fixed

- A new application no longer starts with its CI failing (DivergerThinking/Diverger-ExP-Harness#1518). `/diverger:nueva` gives it its own runtime account, `run-<application>`, and `test/reglas/infraestructura.test.ts` only accepted `diverger-run`, the one of the template and the reference levels. The test now asks each one for its own: an application with the shared account, the one of another application or one of another project still fails.

## [0.6.2] - 2026-12-31

### Security

- The dependency audit of the CI passes again (DivergerThinking/Diverger-ExP-Harness#1520). GHSA-2xrw-5p2q-h55j, published on 2026-12-30, affects `js-yaml` before 4.3.3, and `@redocly/openapi-core` pins 4.3.2, so every pull request failed. `overrides` now asks for `^4.3.3`. It is a development dependency: it is not in the deployed application.

## [0.6.1] - 2026-12-29

### Changed

- The `revisor` job warns that nobody has reviewed a pull request that is not the one of a task of the plan (DivergerThinking/Diverger-ExP-Harness#1490). It said that the pull request did not need the review and passed in green, so a fix made with `/diverger-dev:fix` looked reviewed. It still passes.

## [0.6.0] - 2026-12-28

### Added

- `diverger-revision.yml` reviews the pull request of a task built in a person's session (DivergerThinking/Diverger-ExP-Harness#1503). With the automatic approval policy the `revisor` job asks for the approval of the code reviewer, which only the unattended worker published, so those pull requests could never be merged. The workflow runs from the default branch with the same security auditor and code reviewer as the worker. When they approve, it publishes the approval and repeats the `revisor` job; when they block, it leaves the reason in the pull request and closes it. It only reads the pull request, never runs it, and refuses one that changes anything a worker cannot change.

## [0.5.5] - 2026-12-28

### Fixed

- `npm run check` also passes on Windows when the first `bash` of the PATH is the one of WSL (DivergerThinking/Diverger-ExP-Harness#1501). 0.5.4 only skipped there the tests that use `jq`; from PowerShell, 35 more failed because that `bash` does not see the Windows paths. Every test that runs a workflow script with `bash` is now skipped on Windows. On Linux, CI still runs all of them.

## [0.5.4] - 2026-12-28

### Fixed

- `npm run check` passes on Windows without Docker, with or without `jq` (DivergerThinking/Diverger-ExP-Harness#1501). 77 tests of `test/reglas/` failed there, so a task built in a person's session could never be closed. The tests that run the workflow scripts with `jq`, and those of the worker's container, are skipped on Windows, and the tests of the context registry accept both path separators. On Linux, CI still runs all of them.

## [0.5.3] - 2026-12-27

### Fixed

- The weekly security review finds the issue it opened before (DivergerThinking/Diverger-ExP-Harness#1331). It listed the open issues with `gh issue list --app github-actions`, which never returns any, so every week it would have opened another issue and closed none. It now asks the GitHub API.
- The issue says that an npm dependency found in the image is fixed by updating it, not by building the image again.

## [0.5.2] - 2026-12-26

### Fixed

- The acceptance suite runs in staging (DivergerThinking/Diverger-ExP-Harness#1098). The step read which stories are done from the commit that started the loop, where every task is pending, so it skipped every criterion. It now reads them, and the suite, from the commit that staging serves. If it runs no criterion at all, it leaves a warning.

## [0.5.1] - 2026-12-26

### Fixed

- A Dependabot pull request that a person closes without merging gets its “Actualización aplazada” issue (DivergerThinking/Diverger-ExP-Harness#1487). `dependencias.yml` used `pull_request_target`, which GitHub restricts by default on public repositories, so the workflow never started. The weekly review now looks for those pull requests, closed in the last 30 days, and opens the missing issues. A test rejects `pull_request_target` in any workflow.

## [0.5.0] - 2026-12-26

### Added

- The security analyses run every Monday on the default branch, even when nobody changes the code (DivergerThinking/Diverger-ExP-Harness#1331). `codeql.yml` now has a schedule, and its new job `revision` also runs `npm audit` and Trivy on an image built that day. What they find goes to a single issue, “Los análisis de seguridad necesitan atención”, with the advisory, the package and the version that fixes it. Each run rewrites it, comments only what is new and closes it when nothing is left.
- `npm audit` errors in the CI say which version fixes the advisory.

### Changed

- The weekly `npm audit` check moves from `dependencias.yml` to that job. The issue “La auditoría de dependencias necesita atención” is no longer opened.

## [0.4.0] - 2026-12-26

### Added

- The CI runs the generated acceptance suite (DivergerThinking/Diverger-ExP-Harness#1098). `test/reglas/pasos.test.ts` runs the steps of each criterion, `tests/aceptacion/<story>.pasos.json`, against the whole application in memory, with no data at the start of each criterion and a controlled clock. A criterion is required once its story and the ones it needs are built, counting the task in progress, so a worker sees its own exam and a pull request that breaks another story fails. An application without steps is not affected.
- `diverger-recorrido.yml` runs the same steps against staging with the two validation accounts (`scripts/suite-staging.mjs`) and leaves the result in `suite.json`, in the artifact of the walkthrough. It only reports.

## [0.3.1] - 2026-12-26

### Changed

- The internal references of the harness (stories, decisions and issues) in comments, tests and the README are now always in parentheses or at the head of the sentence, so the template can be generated with a client's brand without leaving any of them (DivergerThinking/Diverger-ExP-Harness#1453). Only comments, test names and test data change: nothing behaves differently.

### Added

- `test/reglas/referencias.test.ts` fails in the template itself when one of those references is left loose in a sentence. In a reference level and in a generated application the check is skipped.

## [0.3.0] - 2026-12-26

### Changed

- The workers send the arguments of their tools to the telemetry (`OTEL_LOG_TOOL_DETAILS=1` in `.github/telemetria/managed-settings.json`), so the live view of the harness backoffice shows the last file each worker touched and the last search it ran (DivergerThinking/Diverger-ExP-Harness#1083, ADR 0108 of the harness). Claude Code cuts each argument to 512 characters, and the text of the prompts and the answers is still not sent.

### Fixed

- `test/reglas/plantilla.test.ts` compares the version in `.diverger/plantilla.json` with the first entry of `CHANGELOG.md` only in the template itself, the repository that `plantilla.json` names (`GITHUB_REPOSITORY`, or the `origin` remote locally). In a reference level, which has no `CHANGELOG.md`, and in a generated application, whose `CHANGELOG.md` is the one of the version it came from because `/diverger:setup update` raises `plantilla.json` but not the changelog, the check is skipped instead of failing the CI (DivergerThinking/Diverger-ExP-Harness#1478). The other checks of the file still run everywhere.

## [0.2.0] - 2026-12-22

### Added

- An update that a person closes without merging is not lost (DivergerThinking/Diverger-ExP-Harness#1466, ADR 0100 of the harness). When a person closes a Dependabot pull request without merging it, `dependencias.yml` opens an issue «Actualización aplazada: <package> <from> → <to>» with the label `dependencies` and fixed sections: what is behind, why it is deferred, its assessment (with the npm audit advisories of the current version), when it is taken up again and how it is closed. Whoever closed the pull request completes the reason and the assessment. A pull request that Dependabot closes itself, because another one supersedes it, is not a deferral.
- The weekly review also rewrites the issue «Estado de las dependencias»: every direct dependency behind its latest version (`npm outdated`), with the jump (major, minor or patch), its worst advisory and its deferral issue, and every npm audit advisory of any severity. It reports and never blocks: the CI still fails only on a high or critical advisory without an exception.

### Changed

- Dependabot no longer proposes major versions of `@types/node`: the types follow the Node version the application runs on, and are raised by hand with it.
- Dependencies updated by Dependabot since 0.1.0: four GitHub Actions, thirteen minor and patch npm updates, and `@fastify/static` 11, which no longer serves dotfiles by default.

## [0.1.0] - 2026-12-21

### Added

- First versioned release of the template (DivergerThinking/Diverger-ExP-Harness#1462, ADR 0104 of the harness). `.diverger/plantilla.json` records the version and the paths that belong to the template. An application created from the template keeps the file, so it knows which version it came from, and `/diverger:setup actualizar` brings it the changes of a newer version in those paths, except in the files its team changed.
- The template as it was on this date: Node.js 22 with TypeScript and Fastify, React with Vite, Google sign-in, Firestore, Cloud Run and Artifact Registry with OpenTofu, the CI with its rules, CodeQL, gitleaks and Dependabot, and the workflows of the unattended loop, the worker, the plan, the walkthrough and the story card.
