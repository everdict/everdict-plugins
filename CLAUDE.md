# everdict-plugins

Everdict's plugin for coding agents (Claude Code, Codex, Antigravity; Cursor by hand). `plugins/everdict` connects a
session to everdict-api's MCP endpoint with a personal API key and carries the `everdict`, `file-issue`,
`everdict-review` and `setup` skills, one folder with each agent's manifest beside the others. The plugin decides
nothing: who may do what and what a verdict is are everdict-api's answers.

- Name a tool only as everdict-api serves it: `pnpm check` holds every backticked tool name in `plugins/**/*.md` to
  `pin/everdict-api-tools.json`. A tool renamed upstream: re-pin (`pnpm pin` with `EVERDICT_MCP_URL` and
  `EVERDICT_API_KEY` set), then fix the markdown.
- No hooks, no scripts in the plugin unless the owner asks: the old plugin's guards were the barrier to connecting. The one
  script is the `everdict-review` skill's `scripts/check-review-json.mjs` (EVE-606): it runs on the review's own file, never
  on the user's checkout, needs Node alone, and its tests (`scripts/check-review-json.test.mjs`, `node --test`) run in
  `pnpm check`. When everdict-api's `review-file-read.ts` or `terms/review-file.ts` changes a value or a rule, change the
  script, `SKILL.md` and `references/review-json.md` together.
- A change to a repository is made through an evolution, whatever its size (owner, 2026-12-21): the `everdict` skill
  states the rule and its two exceptions, and `scripts/check.mjs` holds those sentences by pinning them
  (`scripts/check.test.mjs`, `node --test`, shows the check fails when one is gone). Reword a pinned sentence in the
  skill and in `PINNED` together.
- The project and assignee of a new issue are settled in the `file-issue` skill alone (EVE-1059); other skills point to
  it, and `scripts/check.mjs` pins its core sentences the same way.
- A change to what a plugin brings bumps its `version` in every manifest it carries (`pnpm check` holds them equal).
- Skills are written for any agent: no Claude Code-only tool name, path or command without the others beside it.
- The procedure for working through Everdict lives here alone (owner, 2026-12-16). Everdict's service repositories carry
  no copy of it: each turns the plugin on in its `.claude/settings.json` and keeps only its own facts in its
  `scripts/gates/README.md`. A lesson true of every repository is written here, one true of a single repository there.
- Everything is English. Conversation with the maintainer is Korean.
- Commits follow Conventional Commits scoped by plugin (`feat(everdict): …`), with the reason in the body.
- Before calling a change done: `pnpm check`, and a session with `claude --plugin-dir plugins/everdict` that reaches
  a running everdict-api.
