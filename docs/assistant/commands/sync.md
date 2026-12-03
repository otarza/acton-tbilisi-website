---
name: sync
ka: განახლება
label: "საიტის უახლესი ვერსიის წამოღება"
description: "Bring this computer (and the change in progress) up to date with the live site"
group: start
---
Run `node scripts/assistant/flow.mjs sync` and tell the person the result in one or two plain sentences:

- Up to date / updated → „ყველაფერი განახლებულია, საიტის უახლესი ვერსია გაქვთ.“
- It updated a change that was already sent → offer to send it again (`/გაგზავნა`) so the proposal is current.
- Unsaved edits stopped the update → their text is safe; sending still works. Don't force anything.
- „changed the same lines“ → PLAYBOOK section 7: their work is safe, suggest asking Otar. Never improvise.

If `package.json` or `package-lock.json` came with the update (check `git diff --name-only HEAD@{1} HEAD`), run
`npm install` (local) or `npm ci` (cloud). In local mode a running local site picks the update up by itself.
