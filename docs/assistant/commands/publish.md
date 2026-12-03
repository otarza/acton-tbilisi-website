---
name: publish
ka: გაგზავნა
label: "შემოწმება და განსახილველად გაგზავნა"
description: "Check and send the current change for approval (opens or updates a proposal)"
argument-hint: "[მოკლე აღწერა]"
group: send
---
Follow docs/assistant/PLAYBOOK.md section 4, step 4. Summarise the change in Georgian for the proposal body
(what changed, which page, what is still unconfirmed), write it to a temp file, then run
`node scripts/assistant/flow.mjs publish "<short English title>" --body-file <file>`. $ARGUMENTS
In cloud mode without the GitHub CLI, open the proposal with your own pull-request tool as the output says.
Give the person the link. If they are a collaborator, they can publish it themselves (`/გამოქვეყნება`);
otherwise explain that a collaborator reviews and publishes it. Never merge from this command.
