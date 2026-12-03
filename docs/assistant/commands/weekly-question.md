---
name: weekly-question
ka: კვირის-კითხვა
label: "კვირის კითხვა (ორშაბათი) ან ბავშვების დასკვნა (პარასკევი)"
description: "Add this week's question, or add the kids' conclusion to it"
argument-hint: "[კითხვა] ან [დასკვნა: ტექსტი]"
group: content
---
Weekly question task: $ARGUMENTS

Start or continue a change (`flow.mjs begin question-<hint>`).

- A NEW question: run `npm run new:question -- "<question>"`, choose `topic`
  (fairness | science | money | people) and 2–4 short `options` in Georgian.
- A CONCLUSION (usually on Friday): open the highest-numbered file in `src/content/questions/ka/`,
  add `conclusion: "…"` and `studios: "…"` exactly as given. Do not rewrite the children's words.

Run `npm run check`, show the homepage (PLAYBOOK section 6) and offer to send it (`/გაგზავნა`).
