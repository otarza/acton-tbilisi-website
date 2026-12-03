# Analytics (Google Analytics 4)

- **Account:** "Acton Academy Tbilisi" in Google Analytics, owned by Otar's personal Google account.
  Property `actonsaburtalo.edu.ge` (time zone Georgia, currency GEL), one web data stream.
- **Measurement ID:** `gaMeasurementId` in `src/content/settings/ka.yaml` (public, not a secret). Empty = off.
- **Code:** `src/components/layout/Analytics.astro`, included in the `<head>` by `BaseLayout.astro`, so every Georgian
  and English page has it.
- **Where it runs:** only when the page is opened on `actonsaburtalo.edu.ge` (or `www.`). Local dev and every
  `*.pages.dev` preview skip it, so test visits never reach the reports. The tag loads async and does not block rendering.

## Events

Forms call `window.actonTrack(name, params)` after the server accepts the request. No form contents
(name, phone, email) are ever sent to Google.

| Event           | When                                         | Params                        | Key event |
| --------------- | -------------------------------------------- | ----------------------------- | --------- |
| `generate_lead` | Meeting form sent (`LeadForm.astro`)         | `lead_type: meeting`          | yes       |
| `generate_lead` | Club sign-up sent (`ClubSignup.astro`)       | `lead_type: club`             | yes       |
| `sign_up`       | Newsletter subscription sent (`Newsletter`)  | `method: newsletter`          | no        |

To split leads by type in reports, `lead_type` is registered as an event-scoped custom dimension
(Admin → Custom definitions).

The privacy page (`src/content/pages/{ka,en}/privacy.yaml`) describes this; keep it in sync.
