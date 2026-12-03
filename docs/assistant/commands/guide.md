---
name: guide
ka: დახმარება
label: "ყველა ბრძანების ახსნა"
description: "Explain every command (English /help is Claude's own, so ours is /guide)"
argument-hint: "[ბრძანება, მაგ. ფოტო]"
group: start
---
The person asked for help with the site commands. Topic: $ARGUMENTS

If a command was named (English or Georgian, with or without `/`), explain only that one: what it does, one
example of what to type, and what happens next. Otherwise explain everything, in this order:

1. One warm sentence: these are shortcuts; they never have to use them, writing normally works just as well.
2. The table below, grouped as it is, Georgian names first. Keep each line short.
3. Three short tips:
   - Type `/` and the first letters to see the list (`/ფ` shows `/ფოტო`). Every command has a Georgian and an
     English name and both do the same thing. In Codex the commands are skills: type `$` and the English name
     (`$add-photo`), or just write the Georgian name.
   - Nothing goes live without approval, and every change can be undone (`/გაუქმება`).
   - Commands marked „თანამშრომლებისთვის“ are only for collaborators (people who can publish: listed in
     `.github/CODEOWNERS`); for everyone else a collaborator publishes.
4. Offer the next step: „რით დავიწყოთ?“

{{COMMANDS_TABLE}}
