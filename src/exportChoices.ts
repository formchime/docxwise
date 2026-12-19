/**
 * Export options: the free single-note export, and a preview of each Pro action.
 * Pure data plus a small DOM renderer. No network and no `obsidian` import.
 * Buying stays behind the region check and the terms checkbox (see exportModal.ts).
 */
import type { BuyState } from './license/buyGate';
import { BUNDLE_SENTENCE, BUNDLE_URL, BUY_PRO_LABEL, PRODUCT_URL, REGION_CHECKING_NAME, REGION_ERROR_DESC } from './license/proOffer';
import { OPEN_PRO_SETTINGS_LABEL } from './proEntry';
import { renderExternalLinks, type ExportOfferLink } from './exportOffer';

export const EXPORT_MODAL_TITLE = 'Export to .docx';
export const FREE_BADGE = 'Free';
export const PRO_BADGE = 'Pro';
export const EXPORT_NOTE_LABEL = 'Export this note';
export const EXPORT_LINKED_LABEL = 'Export as one .docx';
export const CHOOSE_FOLDER_LABEL = 'Choose a folder';
export const CHOOSE_TEMPLATE_LABEL = 'Choose a template';
export const TEMPLATE_SETTINGS_LABEL = 'Template settings';

export interface ExportChoiceModel {
	isPro: boolean;
	/** An open markdown note the free export can use. */
	hasNote: boolean;
	linkedNotes: number;
	templateSaved: boolean;
}

export type ExportChoiceId = 'single' | 'template' | 'linked' | 'folder';
export type ExportChoiceAction = 'export-single' | 'export-linked' | 'pick-folder' | 'open-pro';

export interface ExportChoice {
	id: ExportChoiceId;
	badge: typeof FREE_BADGE | typeof PRO_BADGE;
	title: string;
	detail: string;
	action: ExportChoiceAction;
	actionLabel: string;
	/** False hides the button. The title and detail still preview the feature. */
	enabled: boolean;
}

export function exportModalIntro(): string {
	return 'Export this note for free. Pro adds formatting presets, a table of contents, a running header, your own Word template, and merged documents (US$19 once, not sold in Japan).';
}

/** Product page and the bundle. Checkout is not in this list: it opens only after consent. */
export function exportInfoLinks(): ExportOfferLink[] {
	return [
		{ label: 'Product page', url: PRODUCT_URL },
		{ label: BUNDLE_SENTENCE, url: BUNDLE_URL },
	];
}

/** License key and the gated Buy button both live in Pro settings. Hidden once Pro is on. */
export function exportSettingsLabel(isPro: boolean): string | null {
	return isPro ? null : OPEN_PRO_SETTINGS_LABEL;
}

export type PurchasePanel = 'hidden' | 'checking' | 'error' | 'buy';

/** Same gate as the settings Buy row: explicit "show", and only while Pro is off. */
export function purchasePanel(isPro: boolean, region: BuyState): PurchasePanel {
	if (isPro) return 'hidden';
	if (region === 'unknown') return 'checking';
	if (region === 'error') return 'error';
	if (region === 'show') return 'buy';
	return 'hidden';
}

export function purchasePanelText(panel: PurchasePanel): string | null {
	if (panel === 'checking') return REGION_CHECKING_NAME;
	if (panel === 'error') return REGION_ERROR_DESC;
	return null;
}

export function exportChoices(m: ExportChoiceModel): ExportChoice[] {
	const buy = BUY_PRO_LABEL;
	const templateDetail = m.templateSaved
		? 'A Word template is saved in settings. Pro applies its fonts, heading styles, header, footer, and page setup on every export.'
		: 'Use your own .docx or .dotx: fonts, heading styles, header, footer, and page setup on every export.';
	const linkedDetail = m.linkedNotes === 1
		? 'This note links to 1 other note. Pro can export them together as one .docx.'
		: m.linkedNotes > 1
			? `This note links to ${m.linkedNotes} other notes. Pro can export them together as one .docx.`
			: 'Pro can export this note and the notes it links to as one .docx.';
	const templateActionLabel = m.isPro ? (m.templateSaved ? TEMPLATE_SETTINGS_LABEL : CHOOSE_TEMPLATE_LABEL) : buy;
	const canMergeLinks = m.isPro && m.linkedNotes > 0;
	return [
		{
			id: 'single',
			badge: FREE_BADGE,
			title: 'This note',
			detail: m.hasNote
				? 'Headings, lists, tables, images, callouts, embeds, equations, and citations. The .docx is saved next to the note, or in your output folder.'
				: 'Open a note, then export it. Headings, lists, tables, images, callouts, embeds, equations, and citations stay free.',
			action: 'export-single',
			actionLabel: EXPORT_NOTE_LABEL,
			enabled: m.hasNote,
		},
		{
			id: 'template',
			badge: PRO_BADGE,
			title: 'Word template',
			detail: m.isPro ? templateDetail : `${templateDetail} ${buy}.`,
			action: 'open-pro',
			actionLabel: templateActionLabel,
			enabled: m.isPro,
		},
		{
			id: 'linked',
			badge: PRO_BADGE,
			title: 'This note and linked notes',
			detail: m.isPro ? linkedDetail : `${linkedDetail} ${buy}.`,
			action: canMergeLinks ? 'export-linked' : 'open-pro',
			actionLabel: canMergeLinks ? EXPORT_LINKED_LABEL : buy,
			enabled: canMergeLinks,
		},
		{
			id: 'folder',
			badge: PRO_BADGE,
			title: 'A folder as one document',
			detail: (m.isPro ? 'Merges every note in a folder into one .docx, in file-name order.' : `Merges every note in a folder into one .docx, in file-name order. ${buy}.`),
			action: m.isPro ? 'pick-folder' : 'open-pro',
			actionLabel: m.isPro ? CHOOSE_FOLDER_LABEL : buy,
			enabled: m.isPro,
		},
	];
}

interface ChoiceHost {
	createDiv(o?: { cls?: string; text?: string }): ChoiceHost;
	createSpan(o?: { cls?: string; text?: string }): ChoiceHost;
	createEl(tag: 'button' | 'a', o?: { cls?: string; text?: string; attr?: Record<string, string> }): ChoiceHost;
	addEventListener(type: 'click', l: () => void): void;
}

/** Free row first, then each Pro preview with a badge. The free export button is the primary one. */
export function renderExportChoices<T extends ChoiceHost>(parent: T, choices: readonly ExportChoice[], onAction: (choice: ExportChoice) => void): void {
	for (const choice of choices) {
		const box = parent.createDiv({ cls: 'dw-choice' });
		const title = box.createDiv({ cls: 'dw-choice-title' });
		title.createSpan({ cls: choice.badge === PRO_BADGE ? 'dw-badge dw-badge-pro' : 'dw-badge', text: choice.badge });
		title.createSpan({ cls: 'dw-choice-name', text: choice.title });
		box.createDiv({ cls: 'dw-choice-detail', text: choice.detail });
		if (!choice.enabled) continue;
		const row = box.createDiv({ cls: 'dw-notice-actions' });
		const button = row.createEl('button', {
			...(choice.id === 'single' ? { cls: 'mod-cta' } : {}),
			text: choice.actionLabel,
			attr: { type: 'button' },
		});
		button.addEventListener('click', () => onAction(choice));
	}
}

export function renderExportInfoLinks<T extends ChoiceHost>(parent: T, openUrl: (url: string) => void): void {
	renderExternalLinks(parent as unknown as Parameters<typeof renderExternalLinks>[0], exportInfoLinks(), openUrl);
}
