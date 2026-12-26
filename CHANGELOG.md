# Changelog

## 0.2.2

- The Get Pro row in settings, and the Pro line after a free export, now offer the Obsidian Pro Bundle as a clear alternative: six Pro licenses, including Docxwise Pro, US$39 once. Buying Docxwise Pro on its own stays US$19. The README Pro section says the same.


## 0.2.1

- The Pro settings row and the Pro line after a free export now describe the Obsidian Pro bundle as all six Pro licenses (Importwise, Binderwise, Sheetwise, Passagewise, Streakwise and Docxwise): US$39 once instead of US$76 (save US$37). The sentence is still static text with a link to https://formchime.com/obsidian-bundle/; nothing is loaded from the internet. Pro price is unchanged.

## 0.2.0

- Images with alt text, and embeds with a text alias, get a visible caption under the figure. Size-only aliases such as `300` stay sizes.
- Code blocks with a language show that language above the shaded block. Plain fences stay unlabeled.
- Export file names drop characters that Windows cannot save (`: ? *` and similar), so a note title with those characters still writes a `.docx`.
- Pro adds built-in formatting presets (Academic, Business report, Clean manuscript), an optional table of contents from headings 1 to 3, and an optional running header with the note title. Free single-note export keeps the default look. A saved Word template still sets fonts, header, footer and page setup when Pro applies it. Price stays US$19 once (bundle US$39).

## 0.1.7

- After a free single-note export, the saved-file notice can add one Pro line: a Word template that was skipped, a note that links to other notes, or a short summary of Pro (your own Word template, and several notes in one .docx, US$19 once). It links to the product page, to Pro settings (checkout only after the region check and the terms checkbox), and to the FormChime Obsidian 4-in-1 bundle (US$39 once). The line shows at most once per session, then stays hidden for 7 days. Not now hides it for 7 days. Don't show again turns it off. It never shows when Pro is on. Nothing is sent until you open a link.
- Export options for .docx (command palette, the note menu, and See Docxwise Pro) lists the free single-note export beside the Pro template and merge actions, with what each one does. Export this note runs the same free export. The ribbon icon, Export current note to .docx, and Export to .docx stay one click. A locked Pro command opens this dialog instead of exporting. While Pro is off, opening the dialog sends the same region check as Settings. Buy Pro in the dialog is shown only when that check allows a purchase, and only after the terms checkbox.

## 0.1.6

- License activation and validation requests now send the `Polar-Version: 2026-10` header, so they keep using the current Polar API version after Polar switches unversioned requests to 2027-01 on January 11, 2027. No change to license behavior.

## 0.1.5

- After a free single-note export, the export notice can add one Pro line: when the note links to 2 or more other notes (Pro merges them into one .docx), or when a Word template is saved in settings but was skipped because Pro is off. The line has See Docxwise Pro (opens settings on the Pro section) and Don't show again. It appears at most once per Obsidian session, never when Pro is on, and never again after Don't show again. Nothing is sent anywhere.

## 0.1.4

- After Buy opens checkout, the Get Docxwise Pro row shows one line: Polar emails the license key, and it is pasted into License key. The line lasts only until settings is closed, and it is not saved.
- The Get Docxwise Pro description mentions the four-plugin bundle (US$39 once instead of US$55) with a link to https://formchime.com/obsidian-bundle/. The sentence is static. Nothing is loaded from the internet. The row stays hidden when Pro is already on, in Japan, or while the region check has not allowed a purchase.
