---
name: check
ka: შემოწმება
label: "ყველა შემოწმება და შეცდომის მარტივი ახსნა"
description: "Run all checks and explain any problem in plain language"
group: care
---
Run `npm run check` and `npm run build`. If anything fails, explain the cause in one or two plain sentences,
fix it if it's clearly a content mistake (e.g. unquoted YAML, unknown photo id, duplicate question number), and
run again until both pass. Anything that is not a content mistake: describe it and offer `/ხარვეზი`. $ARGUMENTS
