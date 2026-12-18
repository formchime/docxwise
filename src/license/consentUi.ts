import { CONSENT_HINT, ConsentState, PRIVACY_URL, TERMS_URL } from './consent';
import { BUNDLE_SENTENCE, BUNDLE_URL, BUY_PRO_LABEL, PAID_HINT, PaidHintSession } from './proOffer';

let seq = 0;

/**
 * Consent block under the "Get Streakwise Pro" description (UIUX spec):
 * checkbox row, then the Buy button, then the hint; left-aligned, no box.
 * Uses Obsidian's DOM helpers (createEl/createDiv/...) only; no `obsidian` import, so it is unit-testable.
 * - The native checkbox is wrapped by a <label> covering the whole row (hit area >= 44px via CSS).
 * - Links open in a new window (rel=noopener) and never toggle the checkbox.
 * - Unchecked: the button is aria-disabled (not disabled), described by the hint. Clicking it does not
 *   open checkout; focus moves to the checkbox and the hint uses the error colour until the box is checked.
 */
export function buildConsentBlock(
	parent: HTMLElement,
	consent: ConsentState,
	buy: () => boolean,
	openUrl: (url: string) => void,
): { box: HTMLInputElement; button: HTMLButtonElement; hint: HTMLElement; block: HTMLElement; label: HTMLElement; links: HTMLElement[] } {
	const id = `dw-consent-${++seq}`;
	const block = parent.createDiv({ cls: 'dw-consent-block' });

	const label = block.createEl('label', { cls: 'dw-consent' });
	const box = label.createEl('input', { type: 'checkbox', attr: { id: `${id}-box` } });
	box.checked = false;
	const text = label.createSpan({ cls: 'dw-consent-text' });
	const links: HTMLElement[] = [];
	const link = (s: string, url: string) => {
		// Opening a link must not toggle the checkbox (the label would otherwise forward the click).
		links.push(appendExternalLink(text, s, url, openUrl));
	};
	text.appendText('I agree to the ');
	link('Terms of Service', TERMS_URL);
	text.appendText(' and ');
	link('Privacy Policy', PRIVACY_URL);
	text.appendText('.');

	const button = block.createEl('button', { cls: 'dw-buy-button mod-cta', text: BUY_PRO_LABEL, attr: { type: 'button' } });
	const hint = block.createDiv({ cls: 'dw-consent-hint', text: CONSENT_HINT, attr: { id: `${id}-hint` } });

	const apply = (on: boolean) => {
		if (on) {
			button.removeAttribute('aria-disabled');
			button.removeAttribute('aria-describedby');
			hint.removeClass('dw-consent-hint-error');
			hint.detach();
		} else {
			button.setAttr('aria-disabled', 'true');
			button.setAttr('aria-describedby', `${id}-hint`);
			if (!hint.parentElement) block.appendChild(hint);
		}
	};
	apply(false);
	box.addEventListener('change', () => consent.set(box.checked));
	consent.onChange(apply);

	button.addEventListener('click', (e) => {
		if (!consent.isChecked) {
			e.preventDefault();
			box.focus();
			// Stays in the error colour until the user checks the box.
			hint.addClass('dw-consent-hint-error');
			return;
		}
		buy();
	});

	return { box, button, hint, block, label, links };
}

/**
 * Same path as the Terms and Privacy links: a static anchor, click goes through openUrl
 * (the caller passes window.open). Nothing is fetched.
 */
export function appendExternalLink(parent: HTMLElement, text: string, url: string, openUrl: (url: string) => void): HTMLAnchorElement {
	const a = parent.createEl('a', { cls: 'dw-consent-link', text, attr: { href: url, target: '_blank', rel: 'noopener' } });
	a.createSpan({ cls: 'dw-sr-only', text: ' (opens in new window)' });
	a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openUrl(url); });
	return a;
}

/**
 * Turn the trailing bundle sentence in the Get Pro description into a link.
 * The sentence stays in the description string so settings search still finds it.
 * No-op when the sentence is absent, so the line cannot appear outside that row.
 */
export function linkifyBundleSentence(descEl: HTMLElement, openUrl: (url: string) => void): HTMLElement | null {
	const existing = descEl.querySelector('.dw-bundle-link');
	if (existing) return existing as HTMLElement;
	const full = descEl.getText();
	const at = full.lastIndexOf(BUNDLE_SENTENCE);
	if (at < 0) return null;
	descEl.setText(full.slice(0, at));
	const a = appendExternalLink(descEl, BUNDLE_SENTENCE, BUNDLE_URL, openUrl);
	a.addClass('dw-bundle-link');
	return a;
}

/** One static line under the Buy button. Replaces an earlier copy so a re-render does not stack them. */
export function showPaidHint(parent: HTMLElement): HTMLElement {
	parent.querySelectorAll('.dw-paid-hint').forEach((el) => el.remove());
	return parent.createDiv({ cls: 'dw-paid-hint', text: PAID_HINT });
}

/** Drop a leftover hint, then show it again only when this settings visit already opened checkout. */
export function syncPaidHint(parent: HTMLElement, session: PaidHintSession): void {
	parent.querySelectorAll('.dw-paid-hint').forEach((el) => el.remove());
	if (session.visible) showPaidHint(parent);
}

/**
 * Call with the return value of openCheckoutIfConsented.
 * The line appears only when that call opened checkout (true). An unchecked box returns false and leaves the row unchanged.
 */
export function noteCheckoutOpened(parent: HTMLElement, session: PaidHintSession, opened: boolean): void {
	if (!opened) return;
	session.noteCheckoutOpened();
	showPaidHint(parent);
}
