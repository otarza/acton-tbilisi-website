---
name: add-photo
ka: ფოტო
label: "ფოტოს დამატება (აღწერით და თანხმობის სტატუსით)"
description: "Add a photo with Georgian alt text and consent status (location data removed)"
argument-hint: "[ფაილი] [სად გამოვიყენოთ]"
group: content
---
Photo task: $ARGUMENTS

1. Find the file: a path they gave, or the newest files in `_new-photos/`. Look at it. If they pasted an image into
   the chat and you have no file path, ask them to drop the file into `_new-photos` (local: `open _new-photos`).
2. Consent: photos of enrolled children are covered by the enrolment contract → `signed`. Other identifiable
   children (visitors, siblings, trial week) → ask whether written consent exists; if unsure → `pending`.
   No identifiable children → `none-needed`.
3. Write Georgian alt text describing the scene. Never a child's name.
4. Start or continue a change (`flow.mjs begin photo-<hint>`), then run
   `node scripts/assistant/add-photo.mjs <file> <latin-dashed-id> "<alt>" <consent>` (resizes to ≤2000px,
   converts iPhone HEIC, removes location data, registers it in `src/content/photos.yaml`).
5. Ask where to use it if they didn't say, and use the id there (`photo:` / `cover:` fields). Don't delete the
   original from `_new-photos/`.
6. Run `npm run check`, show it (PLAYBOOK section 6) and offer to send it (`/გაგზავნა`).
