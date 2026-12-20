# Gates of everdict-plugins

What is true of this repository alone when an evolution works it; the procedure itself is the `everdict` skill.

- `profile.json` names the gates an evolution runs: w2 `check.sh` (the repository's one check, `scripts/check.mjs`,
  and `claude plugin validate` where the CLI is installed) and w3 `scope.sh <baseline commit> <allowed path>...`. A profile's gate ids follow one another from w2, with no gap
  (everdict-api refuses a profile whose id falls past the frame's criteria).
- There is no typecheck and no suite beyond one: the plugin is markdown, manifests and MCP configs, and the one test
  file, `scripts/check-review-json.test.mjs`, runs inside `check.sh`. A frame's quality gate is
  `sh scripts/gates/check.sh`, not `pnpm typecheck`.
- A tool name the markdown uses must be in `pin/everdict-api-tools.json`. A tool everdict-api has not deployed yet
  cannot be named; re-pinning needs a running everdict-api and a key, which a delegate's sandbox does not hold, so the
  supervisor re-pins before delegating.
- A change to what the plugin brings bumps `version` in every manifest (`check.mjs` holds them equal).
