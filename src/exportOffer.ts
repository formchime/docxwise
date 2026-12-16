/**
 * 0.1.5: one Pro line in the export notice, at the moment a free export could have done more.
 * Two cases, both read from the note or settings already in memory (no network):
 *   - the exported note links to 2 or more other notes (Pro merges them into one .docx);
 *   - a Word template is saved in settings but Pro is off, so the export skipped it.
 * At most once per Obsidian session, never when Pro is on or checkout is closed,
 * and never again after "Don't show again" (stored as exportOfferDismissed in data.json).
 */

export const EXPORT_OFFER_SESSION_KEY = 'export-offer';
export const SEE_PRO_LABEL = 'See Docxwise Pro';
export const DONT_SHOW_AGAIN_LABEL = "Don't show again";
/** Fewer linked notes than this is not worth a merge offer. */
export const MIN_LINKED_NOTES = 2;

export interface ExportOfferInput {
	isPro: boolean;
	checkoutReady: boolean;
	dismissed: boolean;
	/** Already shown this session. */
	shownThisSession: boolean;
	/** Single-note export (merges never get the offer: they are Pro already). */
	single: boolean;
	/** Distinct other notes the exported note links to. */
	linkedNotes: number;
	/** A template path is saved in settings. */
	templateSaved: boolean;
}

/** The sentence to show, or null. The template case wins: it explains why the file looks plain. */
export function exportOfferText(i: ExportOfferInput): string | null {
	if (i.isPro || !i.checkoutReady || i.dismissed || i.shownThisSession || !i.single) return null;
	if (i.templateSaved) return 'Your Word template was not applied: templates are part of Docxwise Pro (US$19 once).';
	if (i.linkedNotes >= MIN_LINKED_NOTES) return `This note links to ${i.linkedNotes} other notes. Docxwise Pro (US$19 once) can export it with them as one .docx.`;
	return null;
}

interface OfferParent {
	createDiv(o?: { cls?: string; text?: string }): OfferParent;
	createEl(tag: 'button', o?: { cls?: string; text?: string; attr?: Record<string, string> }): OfferParent;
	addEventListener(type: 'click', l: () => void): void;
}

/** Appends the line and its two buttons to the export notice fragment. Styling lives in styles.css. */
export function renderExportOffer<T extends OfferParent>(parent: T, text: string, actions: { open: () => void; dismiss: () => void }): T {
	const box = parent.createDiv({ cls: 'dw-notice-pro' }) as T;
	box.createDiv({ cls: 'dw-notice-sub', text });
	const row = box.createDiv({ cls: 'dw-notice-actions' }) as T;
	row.createEl('button', { cls: 'mod-cta', text: SEE_PRO_LABEL, attr: { type: 'button' } }).addEventListener('click', actions.open);
	row.createEl('button', { text: DONT_SHOW_AGAIN_LABEL, attr: { type: 'button' } }).addEventListener('click', actions.dismiss);
	return box;
}
