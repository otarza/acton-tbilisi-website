# CLAUDE.md

All project instructions for AI agents are in **AGENTS.md** — read it first. It is the single source of truth,
so other agents (Codex, Cursor, Copilot, Gemini…) get the same rules.

@AGENTS.md

## Claude Code specifics

- A SessionStart hook (`.claude/settings.json` → `scripts/assistant/session-start.sh`) shows a Georgian welcome
  and gives you the computer's status. Act on it as docs/assistant/PLAYBOOK.md says, on the first reply.
- Slash commands (type `/`): every command has an English and a Georgian name (`/add-photo` = `/ფოტო`), listed in
  docs/assistant/COMMANDS.md; `/დახმარება` (`/guide`) explains them. The files in `.claude/commands/` are generated
  from `docs/assistant/commands/`: edit the source there, then `npm run commands`.
- In the Claude desktop app (local mode), show the site in the preview pane (`site` in `.claude/launch.json`).
  On Claude Code on the web (cloud mode), show the Cloudflare preview link instead (`flow.mjs preview`).
- Before you say a task is done, run `npm run check && npm run build` and report the result.
- When the person writes in Georgian, answer in Georgian.
