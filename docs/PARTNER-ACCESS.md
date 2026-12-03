# Contributions and who publishes (for the repo owner)

**Policy (Otar, 2026-12-03):**
- **Collaborators** (people with write access, listed in `.github/CODEOWNERS`) may merge proposals, including
  their own. Today: @otarza, @zboh, @vakhomegrelishvili.
- **Anyone else** can contribute without an invite: their agent pushes the change to their own fork (created
  automatically by `scripts/assistant/flow.mjs`) and opens a pull request here. It goes live only after a
  collaborator reviews and merges it.

Partners follow [SETUP.ka.md](SETUP.ka.md), either in the browser (Claude Code on the web: nothing installed,
changes checked on preview links) or on their own computer (local dev server). This page is the owner's side.

**Cloud sessions need the Claude GitHub app on this repository** (claude.ai/code → Connect GitHub; the owner
installs the app for `otarza/acton-tbilisi-website`). Collaborators then push branches here; others work on their fork.

## Adding or removing a collaborator
Settings → Collaborators → add with the **Write** role, and add their login to `.github/CODEOWNERS` in the same
change. Remove them from both places when they stop.

## Enforcing it on `main` (ruleset)
Without a ruleset, anyone with write access (and their agent) can push straight to `main`, which deploys the live
site with no checks. The recommended ruleset (Settings → Rules → Rulesets → New branch ruleset, target the
default branch, no bypass list):
- **Require a pull request before merging**, required approvals: **0**.
- **Require status checks to pass**: `check` (the CI job). Not "require branches to be up to date".
- **Block force pushes** and **restrict deletions**.

Why 0 approvals works for the policy: a fork author has no write access, so they can never merge their own PR;
a collaborator's merge *is* the review. Collaborators can merge their own PRs, but only through a PR whose CI
passed. Requiring 1 approval would make every collaborator wait for another collaborator (GitHub never lets you
approve your own PR), unless the write role is put on the bypass list, and bypassing also skips the CI check.

## Checks on fork PRs
Settings → Actions → General → "Approval for running fork pull request workflows": GitHub asks a collaborator to
click **Approve and run** for first-time contributors. Keep that on (it stops strangers running code in CI).
Fork PRs also get a preview link comment (`.github/workflows/fork-preview-*.yml`, see docs/DEPLOY.md);
branch PRs get Cloudflare's own preview comment.

## Reviewing a proposal from someone else
Open the PR (or ask the assistant: „გადახედე #<n>-ს“, which runs `flow.mjs review <n>`), read the Georgian
description and the file list (content changes are in `src/content/`), open the preview link, wait for the green
**check**, and merge. Changes outside `src/content/` (components, `functions/`, `google/`, scripts, `.claude/`,
`.github/`) deserve a closer look, especially from someone you don't know: those can change what runs in CI or on
the server. The agent marks design changes in the title. "Allow edits by maintainers" is on by default, so you can
push small fixes to a contributor's branch before merging.

## How the loop works
contributor chats with agent → `flow.mjs begin` creates `edit/<date>-<topic>` from the latest `main` → edits →
local preview → `flow.mjs publish` runs check + build, pushes (collaborators: a branch here; others: their fork),
opens a PR (Georgian description) → CI + preview → a collaborator merges (their own, or after review) → live in
about a minute. The agent merges only for a collaborator who asks for it, after `flow.mjs review` says READY, and
Claude Code asks them to confirm (`gh pr merge` is in the `ask` list of `.claude/settings.json`). The ruleset is
the real guarantee.

## Developers on this repo
The Claude Code greeting runs on every session. Turn it off for yourself in `.claude/settings.local.json`:
`{ "env": { "ACTON_ASSISTANT": "off" } }` (git-ignored).
