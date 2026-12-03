---
description: ნახვა — show the current change before it goes live (on this computer, or on its preview link)
argument-hint: "[page, e.g. articles/my-slug]"
---
Follow docs/assistant/PLAYBOOK.md section 6. Local mode: start the local site in the background if it is not
running (`npm run hello` says), then give the exact link. Cloud mode: send the change if needed
(`flow.mjs publish`), run `node scripts/assistant/flow.mjs preview` and give the preview link.
Page: $ARGUMENTS (default: the page the current change touches).
