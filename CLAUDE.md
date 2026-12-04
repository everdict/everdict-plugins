# everdict-plugins

Claude Code plugins for Everdict. `plugins/everdict` connects a session to everdict-api's MCP endpoint with a personal
API key and carries the `everdict` skill and `/everdict:setup`. The plugin decides nothing: who may do what and what a
verdict is are everdict-api's answers.

- Name a tool only as everdict-api serves it: `pnpm check` holds every backticked tool name in `plugins/**/*.md` to
  `pin/everdict-api-tools.json`. A tool renamed upstream: re-pin (`pnpm pin` with `EVERDICT_MCP_URL` and
  `EVERDICT_API_KEY` set), then fix the markdown.
- No hooks, no scripts in the plugin unless the owner asks: the old plugin's guards were the barrier to connecting.
- A change to what a plugin brings bumps its `version` in `.claude-plugin/plugin.json`.
- Everything is English. Conversation with the maintainer is Korean.
- Commits follow Conventional Commits scoped by plugin (`feat(everdict): …`), with the reason in the body.
- Before calling a change done: `pnpm check`, and a session with `claude --plugin-dir plugins/everdict` that reaches
  a running everdict-api.
