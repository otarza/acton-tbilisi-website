---
name: progress
ka: სტატუსი
label: "რა შევცვალე და რა მოუვიდა გაგზავნილ ცვლილებებს"
description: "What I changed, and what happened to the changes I sent (English /status is Claude's own)"
group: send
---
Run `node scripts/assistant/flow.mjs changes` and `node scripts/assistant/flow.mjs proposals`. Explain in plain
Georgian (PLAYBOOK section 4 has the words): what is unsent, what waits for approval, what is live, what needs a fix.
Offer the next step. $ARGUMENTS
