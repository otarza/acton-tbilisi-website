---
name: merge
ka: გამოქვეყნება
label: "წინადადების დამტკიცება და საიტზე გამოქვეყნება"
description: "Collaborators, approve and publish a ready proposal on the live site"
argument-hint: "[წინადადების ნომერი]"
group: collab
---
Publish proposal: $ARGUMENTS

Follow AGENTS.md "Merging" and PLAYBOOK section 4, step 5. All of these must hold, or stop and explain:

1. The number is known (if not: `flow.mjs proposals --all` and ask which one; the person's own proposal is the
   usual one).
2. `node scripts/assistant/flow.mjs review <n>` says READY (it also refuses non-collaborators).
3. For someone else's proposal, you have shown what changes (preview link, pages) and the person said yes to
   this specific number in this conversation. For their own, the person asked to publish it.

Then run `gh pr merge <n> --merge` (Claude Code asks them to confirm). Tell them: „საიტზე გამოჩნდება დაახლოებით
ერთ წუთში.“ If it was the change in progress on this computer, run `node scripts/assistant/flow.mjs done`.
Never push to `main`, never use admin or force options. In cloud mode without the GitHub CLI, merge with your own
pull-request tool (merge commit) under the same conditions.
