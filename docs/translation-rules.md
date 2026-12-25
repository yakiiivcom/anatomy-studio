# Translation Rules and Adding New Languages (CSV)

Anatomy Studio localization is built on two-column CSV dictionaries:

- In code, translatable strings use the `__('English text')` helper (double underscore).
- Each language lives in a **single CSV file** inside [`i18n/`](../i18n/) named `<lang>_<REGION>.csv`, for example:
  - `i18n/en_US.csv` — English template (source and target columns are identical)
  - `i18n/ru_RU.csv` — Russian
  - `i18n/uk_UA.csv` — Ukrainian
  - `i18n/es_ES.csv` — Spanish
  - `i18n/de_DE.csv` — German
  - `i18n/fr_FR.csv` — French
  - `i18n/it_IT.csv` — Italian

**No `.ts` or `.tsx` edits are required to add a new language.** The app automatically discovers valid CSV files in `i18n/` and exposes them in the two-letter language selector in the header.

---

## CSV File Format

Standard RFC 4180 UTF-8 CSV with **two columns** and no header row:
- **Column 1** — exact source string in English;
- **Column 2** — translation in the target language.

Example (`i18n/es_ES.csv`):

```csv
"Explore","Explorar"
"Course","Curso"
"Compare","Comparar"
"Search anatomy","Buscar anatomía"
"Heart","Corazón"
"Show all ({count} hidden)","Mostrar todo ({count} ocultos)"
```

- Any spreadsheet or text editor works (Excel, Google Sheets, LibreOffice Calc, VS Code, Notepad).
- Keep placeholders in curly braces (`{count}`, `{name}`, `{first}`, `{last}`, `{total}`, `{step}`, `{minutes}`, etc.) verbatim.
- Escape double quotes inside a string by doubling them (`""`).

---

## How to Add a New Language (2 Steps)

### Step 1. Create `i18n/<lang>_<REGION>.csv`

1. Copy [`i18n/en_US.csv`](../i18n/en_US.csv) — it contains the full set of UI labels, anatomical structure names, medical cards, layers, pathways, and course content.
2. Rename the copy using standard ISO codes (`<2-letter language>_<2-letter region>.csv`), such as `i18n/es_ES.csv` or `i18n/lt_LT.csv`.
3. Translate column 2 while keeping column 1 (English) unchanged.

> **Language validation:** Two-letter language codes are validated against the ISO 639-1 registry in [`app/i18n/languages.ts`](../app/i18n/languages.ts). Files with invalid or invented codes (for example, `xx_XX.csv`) or non-matching filenames are ignored and never appear in the selector. Languages without a CSV file in `i18n/` are not shown.

### Step 2. Verify Locally

```sh
npm test
npm run dev
```

1. Open the app and select the new two-letter language code (`es`, `de`, `fr`, ...) from the header capsule (or open `/?lang=es`).
2. Verify that search works in both the new language and English.
3. Check the layout at `1280 × 720` and a narrow mobile width in both light and dark themes.

---

## For Developers: Wrapping New Strings

1. In React components, use the `useI18n()` hook:
   ```tsx
   import { useI18n } from './i18n/index';

   const __ = useI18n();
   return <button>{__('Pull apart')}</button>;
   ```
2. In plain `.ts` modules, import `__` directly:
   ```ts
   import { __ } from './i18n/index.ts';

   const label = __('Show all ({count} hidden)', { count });
   ```
3. Add the new English string to `i18n/en_US.csv` and any existing language CSVs. If a translation is missing from a language's CSV, `__('...')` safely falls back to the English text.
