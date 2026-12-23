import type { BuyState } from './buyGate';

/**
 * Static copy for the Get Docxwise Pro row. Not loaded from the network.
 * The bundle sentence is part of this row's description, so it hides with the row
 * (Pro already on, Japan, region still unknown, or the region check failed).
 */
export const PRO_BUY_LEAD = 'Formatting presets, a table of contents, a running header, your own Word templates, and several notes merged into one document. US$19 once (plus tax), all future updates, 5 devices, 14-day refund; not sold in Japan.';
export const BUNDLE_SENTENCE = 'Using more than one FormChime plugin? All six Pro licenses (Importwise, Binderwise, Sheetwise, Passagewise, Streakwise, Docxwise) are US$39 once instead of US$76.';
export const BUNDLE_URL = 'https://formchime.com/obsidian-bundle/';
export const PRODUCT_URL = 'https://formchime.com/docxwise/';
/** Same words as the Buy button. Price stays US$19. */
export const BUY_PRO_LABEL = 'Buy Pro – US$19';
export const REGION_CHECKING_NAME = 'Checking region…';
export const REGION_ERROR_DESC = 'Couldn\'t check your region. Reopen settings later to try again.';
export const PAID_HINT = 'Paid? Polar emails your license key. Paste it into License key below and press Activate. No email? Check spam or sign in at polar.sh/formchime/portal.';

export function getProBuyDescription(): string {
	return `${PRO_BUY_LEAD} ${BUNDLE_SENTENCE}`;
}

/**
 * The whole Get Pro row, including the bundle sentence.
 * Same S-34 gate as before: only an explicit "show" from the region check, and only while Pro is off.
 */
export function getProBuyRowVisible(isPro: boolean, region: BuyState): boolean {
	return !isPro && region === 'show';
}

/**
 * Whether the post-purchase line is on screen. Memory only: not a field of Settings, so saveData never writes it.
 * Cleared when the settings tab hides; the next open starts blank.
 */
export class PaidHintSession {
	private shown = false;

	noteCheckoutOpened(): void {
		this.shown = true;
	}

	get visible(): boolean {
		return this.shown;
	}

	clear(): void {
		this.shown = false;
	}
}
