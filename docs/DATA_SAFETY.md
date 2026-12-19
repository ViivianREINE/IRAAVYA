# Play Console "Data safety" answers for IRAAVYA

**Does your app collect or share any of the required user data types?** Yes (only when the user chats with Iraa while online).

**Is all user data collected by your app encrypted in transit?** Yes (HTTPS).

**Do you provide a way for users to request that their data is deleted?** Yes: Settings → Delete everything (data is on-device; the server stores nothing).

| Data type | Collected? | Shared? | Purpose | Optional? | Notes |
|---|---|---|---|---|---|
| Health info (symptoms, cycle, mood) | **Collected** only if the user turns on "Share my recent summary with Iraa" | Shared with service provider (Anthropic, to generate the reply) | App functionality | Yes, off by default | Anonymous 14-day summary, processed transiently, not stored |
| Messages (in-app chat with Iraa) | **Collected** when using Iraa online | Shared with service provider (Anthropic) | App functionality | Yes | Processed transiently, not stored by IRAAVYA |
| Audio: voice or sound recordings | Shared (processed, not stored) | No | Yes, in transit | Optional (voice call is user-started) | App functionality: live voice call with Iraa via Vapi (Azure Speech, Groq-hosted model, ElevenLabs). Not recorded. |
| Health info: medicine names | Shared (processed, not stored) | No | Yes, in transit | Optional | App functionality: AI lookup of a medicine the user adds that is not in the built-in list |
| Personal info (name) | Not collected | — | — | — | Optional first name stays on the device |
| Location, contacts, photos, files, financial info, device IDs, app activity / analytics | Not collected | — | — | — | No analytics or ads SDKs |

**Data processed only on the device (not "collected" under Play's definition):** cycle logs, bleeding (PBAC), pain, relief, symptoms, mood, PHQ-9/GAD-7 answers, medicines, notes, settings.

**Security practices to declare:** Data encrypted in transit; user can request deletion; no data sold; follows Families policy: not applicable (18+).
