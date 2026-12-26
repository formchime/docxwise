# Docxwise

![A page of an exported .docx with equations, citations, callouts and a footnote](docs/sample-output.png)

*A page exported by Docxwise, rendered with LibreOffice for this screenshot. Equations are native Word equations; Word's own rendering can differ slightly.*

Export Obsidian notes to clean, editable Word (`.docx`) files. No Pandoc, no extra installs; works on desktop and mobile. **Free:** headings, lists with real Word numbering, tables, images with captions, code with language labels, callouts, embedded notes, footnotes, native Word equations, citations (APA, Chicago, MLA, IEEE or any `.csl` style), Mermaid diagrams and Dataview results; it works offline. **Pro** (US$19 once, plus tax where applicable; no subscription) adds formatting presets (Academic, Business report, Clean manuscript), a table of contents, a running header, your own Word template (fonts, heading styles, header and footer, page size and margins), and merging a folder, or a note and everything it links to, into one document.

**[Product page and screenshots](https://formchime.com/docxwise/)** · **[Buy Docxwise Pro – US$19 once](https://formchime.com/docxwise/#pro)** · Install free: Settings → Community plugins → Browse → "Docxwise"

![Exporting a note: the notice shows where the .docx was saved](docs/export-notice.png)

## Features

- Headings, bold, italic, strikethrough, ==highlights==, inline code, links
- Lists with real Word numbering (nested levels, restarts, custom start numbers), task lists
- Tables with column alignment and a repeating header row
- Images: local, embedded (`![[image.png|300]]`) and web images, sized to fit the page. SVG and WebP are converted to PNG so Word can show them. Alt text, or a text alias such as `![[chart.png|Results]]`, becomes a caption under the figure.
- Code blocks with syntax colouring for common languages (Python, JavaScript/TypeScript, Java, C/C++, C#, Go, Rust, SQL, Bash, JSON, YAML, HTML/XML, CSS, Markdown and more), with the language name above the block
- Callouts as shaded boxes in the callout's colour, including nested callouts
- Embedded notes, headings and blocks: `![[Note]]`, `![[Note#Section]]`, `![[Note#^block]]`
- Footnotes, including inline footnotes `^[like this]`, as real Word footnotes
- Math: `$...$` and `$$...$$` (including `aligned`, matrices and cases) become native Word equations you can edit in Word
- Citations: `[@key]`, `[@key, p. 12]`, `[see @a; @b]`, `@key` with a `.bib` or CSL JSON file (for example exported from Zotero). APA, Chicago (author-date and notes), MLA and IEEE are built in; any other `.csl` style file works too. Note styles such as Chicago notes produce footnotes automatically. The reference list goes at the end, or where you put `<!-- bibliography -->`.
- Mermaid diagrams are drawn with Obsidian's own Mermaid and inserted as images (light theme, even in dark mode).
- Dataview: regular ` ```dataview ` TABLE and LIST queries are exported as their results, as real Word tables and lists, when the Dataview plugin is enabled. DataviewJS blocks and inline queries can't be exported and stay as code; the export notice tells you.
- Comments `%%...%%` and block ids are left out.
- The free features work fully offline (see Network use disclosure).

**Docxwise Pro** (optional, one-time US$19 license)

- Formatting presets: Academic (Times New Roman, 1.5 line spacing), Business report (navy headings), or Clean manuscript (Georgia, wider margins)
- Table of contents from headings 1 to 3, placed after the title
- Note title (or merged document name) in the page header
- Your own Word template (`.docx` or `.dotx`): fonts, heading styles, colours, header and footer (including logos and page numbers), page size and margins, and document language
- Merge a folder, or a note and everything it links to, into one document

Pro checks your license online at most once a day and works offline for up to 7 days. Use it on up to 5 devices; full refund within 14 days. Not sold in Japan.

## Usage

Click the **Export current note to .docx** icon in the left ribbon, run the command of the same name from the command palette, or right-click a note → **Export to .docx**.

**Upgrade to Pro or enter license key** in the command palette opens Settings → Docxwise at the Pro section.

**Export options for .docx** (command palette, or right-click a note) lists the free single-note export and what Pro adds: formatting presets, a table of contents, a running header, your own Word template, this note plus the notes it links to, and a folder as one document. **Export this note** in that dialog is the same free export. The ribbon icon and **Export to .docx** still export the current note in one click and do not open the dialog.

- The file is named after the note (`Meeting notes.md` → `Meeting notes.docx`) and saved next to it, unless you set an output folder in Settings → Docxwise. Characters that Windows cannot use in a file name are replaced. Exporting again replaces the earlier .docx.
- On desktop the .docx opens in your default app (turn this off in settings), and the notice has a **Show in folder** button. Obsidian hides .docx files in its file list unless Settings → Files and links → **Detect all file extensions** is on.
- On iPhone and iPad the file is in your vault folder: open the Files app → On My iPhone/iPad → Obsidian → your vault (or iCloud Drive → Obsidian). On Android it is in the vault folder you chose when creating the vault. From there you can open it in Word or share it.
- If something could not be exported exactly (a missing image, an unknown citation key, a DataviewJS block), the file is still saved and the notice lists what to check.

![Docxwise settings](docs/settings.png)

Per-note overrides in properties: `bibliography: refs/other.bib`, `csl: refs/nature.csl`, `reference-section-title: Sources`.

## Payment disclosure

- **The plugin is free to use. Pro is an optional paid license.** No account is needed for the free features.
- **One-time purchase, includes all future updates.** No subscription, and your key doesn't expire.
- Docxwise Pro costs **US$19 (plus VAT/sales tax where applicable, calculated and shown at checkout)** and is sold through **Polar** (https://polar.sh), which acts as the merchant of record and handles payment, tax and invoices. Polar emails you a license key. Obsidian does not sell or handle this payment.
- Or choose the [Obsidian Pro Bundle](https://formchime.com/obsidian-bundle/) (6 plugins, US$39 once), which includes Docxwise Pro.
- The **Buy Pro** button is shown only after you tick "I agree to the Terms of Service and Privacy Policy". It opens https://formchime.com/api/checkout?product=docxwise-pro, which redirects to a Polar checkout; checkout creates a customer record with Polar (email).
- A key can be active on **5 devices**. Paste the key in Settings → Docxwise → License key and press **Activate**. Need a 6th device? Deactivate an old one in the Polar customer portal (https://polar.sh/formchime/portal), then press **Activate** on the new device. Pressing **Remove** also releases that device's slot.
- **Refunds:** full refund within 14 days, just email support@formchime.com (or reply to your Polar receipt email). After a refund the license key is revoked and Pro features lock again; the free export keeps working.
- **Not available in Japan.** The Buy Pro button is hidden there. If you're charged from Japan, we refund in full and revoke the key; you can also email support@formchime.com. The free features work everywhere.
- The Pro settings row offers the bundle as a clear alternative: Or choose the [Obsidian Pro Bundle](https://formchime.com/obsidian-bundle/) (6 plugins, US$39 once), which includes Docxwise Pro. It is plain text with a link to that page. Nothing is loaded from the internet.
- After a free single-note export, the export notice may add one Pro line, at most once every 7 days and once per session. The line is about a saved Word template that was skipped, about notes this note links to, or a short summary of Pro (formatting presets, a table of contents, your own Word template, and merged documents, US$19 once). It links to the product page (https://formchime.com/docxwise/), to Pro settings, and to the [Obsidian Pro Bundle](https://formchime.com/obsidian-bundle/) (6 plugins, US$39 once), which includes Docxwise Pro. **Buy Pro – US$19** opens Pro settings; checkout at https://formchime.com/api/checkout?product=docxwise-pro still waits for the region check and the terms checkbox. **See Docxwise Pro** opens Export options for .docx. **Not now** hides the line for 7 days. **Don't show again** turns it off. Nothing is sent until you open a link or Export options for .docx.
- **Export options for .docx** shows a Free badge on the single-note export and a Pro badge on the template and merge actions. **Export this note** runs the free export. While Pro is off, opening the dialog sends the same region check as Settings. The Buy Pro button in the dialog is shown only when that check allows a purchase, and only after you tick the terms checkbox. Pro commands (merge a folder, or merge linked notes) open this dialog instead of exporting.

## Network use disclosure

- **Exporting never sends your notes anywhere.** Conversion runs entirely on your device.
- **Web images:** if a note links an image by `https://` URL, that image is downloaded from its server when you export the note (the same request your browser would make; that server sees your IP address). Local images make no requests.
- **Region check:** when you open Settings → Docxwise without an active Pro key, Docxwise sends one `GET https://formchime.com/api/region` request to check whether Pro can be sold in your region (nothing else is sent). Opening Export options for .docx while Pro is off sends one `GET https://formchime.com/api/region` request as well. Exporting a note does not send it, and the post-export Pro line does not send it either; that line only opens a link if you click one. This request sends your IP address to formchime.com, which reads only the country Cloudflare derives from it. formchime.com does not store your IP or country, and logging for its Worker is turned off; Cloudflare, which runs formchime.com, may keep short-term operational logs under its own policy. If the answer is "blocked", the Buy Pro button is hidden. If the request fails, times out (10 seconds) or returns an unexpected answer, the Buy Pro button is also hidden and the panel says "Couldn't check your region. Reopen settings later to try again."
- **Checkout:** when you press Buy Pro, formchime.com passes your IP to Polar to create the checkout (tax and fraud checks) and records your two-letter country code and the product name in that checkout's metadata; formchime.com itself does not keep them.
- **License:** with a key, when you press **Activate** or **Remove**, then at most **once a day** on startup, Docxwise contacts Polar:
  - `POST https://api.polar.sh/v1/customer-portal/license-keys/activate`: reserves one of the key's 5 device slots (sends the key, our public Polar organization ID and a device label such as "Obsidian – macOS – a1b2": app, platform and a random 4-character device code; no vault name, user name or host name).
  - `POST https://api.polar.sh/v1/customer-portal/license-keys/deactivate`: only when you press **Remove** (sends the key, organization ID and activation ID).
  - `POST https://api.polar.sh/v1/customer-portal/license-keys/validate`: confirms the key (sends the key, organization ID and activation ID).
- Nothing from your vault is sent: no note content, file names or citations.
- Offline: after a successful check, Pro stays unlocked for **7 days** without internet.
- No telemetry, analytics or ads. Privacy policies: formchime.com https://formchime.com/docxwise/privacy, Polar https://polar.sh/legal/privacy

## Data storage

- Settings and the cached license result are stored in `.obsidian/plugins/docxwise/data.json` in your vault.
- **License key:** on Obsidian 1.11.4+ it is stored in Obsidian's **Keychain** (Settings → Keychain, ID `docxwise-license-key`), not in vault files. On older Obsidian it is stored in plain text in `data.json`; the settings tab says so.
- The random device code is kept in Obsidian's local storage on this device, not in `data.json`.
- Exported `.docx` files are written inside your vault (next to the note, or in the output folder you set). No files outside your vault are read or written (besides Obsidian's own Keychain).

## Known limits

- Equations are made for Microsoft Word. LibreOffice opens them, but some layouts can differ slightly.
- The 7-day offline period uses your device clock.

## Support

Bugs and questions: [GitHub issues](https://github.com/formchime/docxwise/issues). Billing and refunds: support@formchime.com.

## Credits

Docxwise bundles: docx (MIT, including its vendored fflate, nanoid and adapted stream-browserify code, all MIT), JSZip (MIT option of MIT/GPL-3.0) with pako (MIT and Zlib), markdown-it, markdown-it-footnote, linkify-it, mdurl, uc.micro and punycode.js (MIT), entities (BSD-2-Clause), Temml (MIT), highlight.js (BSD-3-Clause), citeproc-js by Frank Bennett (CPAL-1.0, bundled unmodified; its source is in `third_party/citeproc-2.4.63/`), and CSL styles and the en-US locale from the Citation Style Language project (CC BY-SA 3.0). Full license texts and the CPAL source-code notice are in `THIRD_PARTY_NOTICES.md`, which is also appended to `main.js`.

## License

MIT (see LICENSE). Bundled third-party components keep their own licenses (see `THIRD_PARTY_NOTICES.md`).

## Other FormChime plugins

Step by step, with screenshots: [How to export an Obsidian note to Word](https://formchime.com/obsidian-to-word/).

Other plugins from FormChime, each with a free version:

- [Importwise](https://formchime.com/importwise/): imports Word `.docx` files (including Google Docs downloads) as clean Markdown notes. [Guide](https://formchime.com/import-word-to-obsidian/)
- [Passagewise](https://formchime.com/passagewise/): imports Kindle, Kobo, KOReader and Moon+ Reader highlights into one note per book. [Guide](https://formchime.com/kobo-highlights-to-obsidian/)
- [Streakwise](https://formchime.com/streakwise/): turns the habits in your daily notes into a heatmap and streak tracker. [Guide](https://formchime.com/obsidian-writing-streak/)
- [Binderwise](https://formchime.com/binderwise/): imports a Scrivener 3 or 2 zip backup as folders and notes in binder order. [Guide](https://formchime.com/scrivener-to-obsidian/)
- [Sheetwise](https://formchime.com/sheetwise/): imports an Excel or CSV file as a Markdown table and exports a Markdown table to `.xlsx`. [Guide](https://formchime.com/excel-to-obsidian/)
- [Mapwise](https://formchime.com/mapwise/): shows a note as a mind map built from its headings and lists. [Guide](https://formchime.com/obsidian-mind-map/)

Or choose the [Obsidian Pro Bundle](https://formchime.com/obsidian-bundle/) (6 plugins, US$39 once), which includes Docxwise Pro. Bought separately, the six Pro licenses are US$76.

See how all seven plugins fit together in order (01–07): [FormChime Obsidian Workflow](https://formchime.com/obsidian-workflow/).
