# Changelog

## 0.1.6

- License activation and validation requests now send the `Polar-Version: 2026-10` header, so they keep using the current Polar API version after Polar switches unversioned requests to 2027-01 on January 11, 2027. No change to license behavior.

## 0.1.5

- After a free single-note export, the export notice can add one Pro line: when the note links to 2 or more other notes (Pro merges them into one .docx), or when a Word template is saved in settings but was skipped because Pro is off. The line has See Docxwise Pro (opens settings on the Pro section) and Don't show again. It appears at most once per Obsidian session, never when Pro is on, and never again after Don't show again. Nothing is sent anywhere.

## 0.1.4

- After Buy opens checkout, the Get Docxwise Pro row shows one line: Polar emails the license key, and it is pasted into License key. The line lasts only until settings is closed, and it is not saved.
- The Get Docxwise Pro description mentions the four-plugin bundle (US$39 once instead of US$55) with a link to https://formchime.com/obsidian-bundle/. The sentence is static. Nothing is loaded from the internet. The row stays hidden when Pro is already on, in Japan, or while the region check has not allowed a purchase.
