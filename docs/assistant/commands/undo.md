---
name: undo
ka: გაუქმება
label: "გაუგზავნელი ცვლილების გაუქმება (ასლი ინახება)"
description: "Undo changes that were not sent yet (a copy is kept and can be brought back)"
group: send
---
Follow the „გააუქმე“ row in docs/assistant/PLAYBOOK.md section 5. $ARGUMENTS
Before `flow.mjs set-aside`, tell the person in one line what will be undone and ask for a yes. Mention it can be
restored (`flow.mjs bring-back`). Already sent but not approved: change nothing yourself; ask whether to change the
proposal or to ask a collaborator to close it. Already live: start a new change that reverses it.
