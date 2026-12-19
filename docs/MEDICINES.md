# Medicine library: sources and method

`src/lib/meds.ts` lists about 50 medicines used worldwide and in India for endometriosis, adenomyosis, PCOS/PCOD, period pain, heavy bleeding and raised prolactin. Each entry has its generic name, common brands and effect flags. The app uses the flags to adapt:

- `stops` / `may_stop`: offers treatment mode (predictions off, bleed-free days and breakthrough bleeding tracked).
- `mood` / `impulse`: the medicine is added to the mood watch automatically (before-and-after mood comparison in the doctor report).
- `clot`, `preg`, `bone`, `dependence`: shown as caution chips and printed in the doctor report.

## Sources

- ESHRE Guideline: Endometriosis (2022)
- NICE NG73 Endometriosis (updated 2024); NICE TA1067 linzagolix (2025); NICE appraisal of relugolix combination therapy (2025)
- International Evidence-based Guideline for the Assessment and Management of PCOS (2023)
- ACOG Practice Bulletins on dysmenorrhoea and endometriosis
- FOGSI good clinical practice recommendations
- Product labels: FDA (DailyMed), EMA SmPC, UK eMC, CDSCO. Elagolix, dienogest, GnRH agonists, cabergoline and gabapentinoids carry mood or suicidality warnings, which is why they are flagged.

## Medicines that aren't in the list

When someone types or says a medicine the library doesn't know:

1. The app sends only the name and language to `POST /api/medicine`.
2. The server asks the configured AI (`AI_PROVIDER`: Groq by default, using `gpt-oss-120b` with Groq's built-in browser search (answers without a real search are rejected); or Anthropic Claude, OpenAI or xAI Grok). The AI is told to identify the medicine from official labels and guidelines and return strict JSON: effects, a plain-language summary in the user's language, when to contact a doctor, and source URLs.
3. The app keeps the sources, shows them under the medicine, and applies the same effect rules as above.
4. If the lookup fails or the phone is offline, the medicine is still saved with the mood watch on (the safer default).

The library is information for tracking and conversations with a doctor. It never gives doses or tells anyone to start or stop a medicine.
