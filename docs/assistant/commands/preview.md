---
name: preview
ka: ნახვა
label: "ცვლილების ნახვა, სანამ გამოქვეყნდება"
description: "Show the current change before it goes live (on this computer, or on its preview link)"
argument-hint: "[გვერდი, მაგ. articles/my-slug]"
group: send
---
Follow docs/assistant/PLAYBOOK.md section 6. Local mode: start the local site in the background if it is not
running (`npm run hello` says), then give the exact link (in the Claude desktop app, open the preview pane,
config `site` in `.claude/launch.json`). Cloud mode: send the change if needed (`flow.mjs publish`), run
`node scripts/assistant/flow.mjs preview` and give the preview link.
Page: $ARGUMENTS (default: the page the current change touches).
