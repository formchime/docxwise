/**
 * Pro line in the export notice, after a free single-note export succeeded.
 * The line is chosen from what is already in memory (no network):
 *   - a Word template is saved, but Pro is off, so the export skipped it;
 *   - the note links to at least one other note (Pro can merge them);
 *   - otherwise a short summary of those two Pro features.
 * At most once per Obsidian session, then not again until the cooldown ends.
 * Never when Pro is on, checkout is closed, or "Don't show again" is set.
 * "Not now" uses the same cooldown. Nothing is sent until the user opens a link.
 */
import { CHECKOUT_URL } from './license/checkout';
import { BUNDLE_SENTENCE, BUNDLE_URL, BUY_PRO_LABEL, PRODUCT_URL } from './license/proOffer';

export const EXPORT_OFFER_SESSION_KEY = 'export-offer';
export const SEE_PRO_LABEL = 'See Docxwise Pro';
export const NOT_NOW_LABEL = 'Not now';
export const DONT_SHOW_AGAIN_LABEL = "Don't show again";
export const PRODUCT_LINK_LABEL = 'Product page';
/** A single linked note is enough to describe the merge. The general line covers notes with none. */
export const MIN_LINKED_NOTES = 1;
/** After the line is shown, or after "Not now", it stays hidden this long. */
export const EXPORT_OFFER_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export interface ExportOfferLink { label: string; url: string }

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
	/** Epoch ms. Injected so tests do not read the clock. */
	now: number;
	/** Epoch ms. The line stays hidden while this is still ahead of now. 0 means never snoozed. */
	snoozeUntil: number;
}

export function exportOfferSnoozeUntil(now: number): number {
	return now + EXPORT_OFFER_COOLDOWN_MS;
}

/** Product page, the checkout URL (opened via Pro settings, after consent), and the bundle. */
export function exportOfferLinks(): ExportOfferLink[] {
	return [
		{ label: PRODUCT_LINK_LABEL, url: PRODUCT_URL },
		{ label: BUY_PRO_LABEL, url: CHECKOUT_URL },
		{ label: BUNDLE_SENTENCE, url: BUNDLE_URL },
	];
}

/** The sentence to show, or null. The template case wins: it explains why the file looks plain. */
export function exportOfferText(i: ExportOfferInput): string | null {
	if (i.isPro || !i.checkoutReady || i.dismissed || i.shownThisSession || !i.single) return null;
	if (i.snoozeUntil > i.now) return null;
	if (i.templateSaved) return 'Your Word template was not applied: templates are part of Docxwise Pro (US$19 once).';
	if (i.linkedNotes >= MIN_LINKED_NOTES) {
		const noun = i.linkedNotes === 1 ? 'note' : 'notes';
		return `This note links to ${i.linkedNotes} other ${noun}. Docxwise Pro (US$19 once) can export them as one .docx.`;
	}
	return 'Docxwise Pro (US$19 once) adds formatting presets, a table of contents, your own Word template, and merged documents.';
}

interface OfferParent {
	createDiv(o?: { cls?: string; text?: string }): OfferParent;
	createSpan(o?: { cls?: string; text?: string }): OfferParent;
	createEl(tag: 'button' | 'a', o?: { cls?: string; text?: string; attr?: Record<string, string> }): OfferParent;
	addEventListener(type: 'click', l: () => void): void;
}

/** Appends the line, its buttons, and the product / checkout / bundle links. Styling lives in styles.css. */
export function renderExportOffer<T extends OfferParent>(parent: T, text: string, actions: { open: () => void; later: () => void; dismiss: () => void; openUrl: (url: string) => void }): T {
	const box = parent.createDiv({ cls: 'dw-notice-pro' }) as T;
	const title = box.createDiv({ cls: 'dw-choice-title' });
	title.createSpan({ cls: 'dw-badge dw-badge-pro', text: 'Pro' });
	title.createSpan({ text: 'Docxwise Pro' });
	box.createDiv({ cls: 'dw-notice-sub', text });
	const row = box.createDiv({ cls: 'dw-notice-actions' }) as T;
	row.createEl('button', { cls: 'mod-cta', text: SEE_PRO_LABEL, attr: { type: 'button' } }).addEventListener('click', actions.open);
	row.createEl('button', { text: NOT_NOW_LABEL, attr: { type: 'button' } }).addEventListener('click', actions.later);
	row.createEl('button', { text: DONT_SHOW_AGAIN_LABEL, attr: { type: 'button' } }).addEventListener('click', actions.dismiss);
	renderExternalLinks(box, exportOfferLinks(), actions.openUrl);
	return box;
}

/**
 * Real anchors (href is the destination). The click handler prevents the in-app navigation
 * and calls openUrl, the same path as the Terms link. The checkout URL is one of these hrefs;
 * the caller opens Pro settings for that URL so the region check and terms consent still run.
 */
export function renderExternalLinks<T extends OfferParent>(parent: T, links: readonly ExportOfferLink[], openUrl: (url: string) => void): T {
	const row = parent.createDiv({ cls: 'dw-notice-links' }) as T;
	for (const link of links) {
		const a = row.createEl('a', { cls: 'dw-consent-link', text: link.label, attr: { href: link.url, target: '_blank', rel: 'noopener' } });
		a.addEventListener('click', (ev?: { preventDefault(): void }) => { ev?.preventDefault(); openUrl(link.url); });
	}
	return row;
}
