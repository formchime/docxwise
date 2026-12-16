/**
 * Command-palette and notice entry to the Pro settings section.
 * Neither path contacts the network or opens a browser; buying stays on the settings page.
 */

export const UPGRADE_COMMAND_ID = 'upgrade-or-enter-license';
export const UPGRADE_COMMAND_NAME = 'Upgrade to Pro or enter license key';
export const OPEN_PRO_SETTINGS_LABEL = 'Open Pro settings';

/** Hidden once Pro is on, and in a build that cannot sell (CHECKOUT_READY false). */
export function upgradeCommandShown(isPro: boolean, checkoutReady: boolean): boolean {
	return !isPro && checkoutReady;
}

/**
 * checkCallback body. Returns whether the command is available.
 * Opens settings only when Obsidian is running the command, not when it is only asking.
 */
export function runUpgradeCommand(checking: boolean, isPro: boolean, checkoutReady: boolean, openSettings: () => void): boolean {
	if (!upgradeCommandShown(isPro, checkoutReady)) return false;
	if (!checking) openSettings();
	return true;
}

/** Existing locked-feature sentence, unchanged. The notice adds a button after it. */
export function proNoticeMessage(feature: string): string {
	return `${feature} is part of Docxwise Pro (US$19 once). To buy it or enter your license key, open Settings → Docxwise.`;
}

/** One notice per feature name for this Obsidian session. */
export class ProNoticeSession {
	private readonly shown = new Set<string>();

	/** Whether this key was already claimed this session. */
	has(feature: string): boolean { return this.shown.has(feature); }

	/** True the first time this feature is requested this session. */
	claim(feature: string): boolean {
		if (this.shown.has(feature)) return false;
		this.shown.add(feature);
		return true;
	}
}

export interface SettingOpener {
	open(): void;
	openTabById(id: string): void;
}

/** Open the settings window and this plugin's tab. No network, no browser. */
export function openPluginSettings(setting: SettingOpener | undefined, pluginId: string): boolean {
	if (!setting) return false;
	setting.open();
	setting.openTabById(pluginId);
	return true;
}

interface ElLike {
	hidden?: boolean;
	parentElement?: ElLike | null;
	style?: { display?: string };
	ownerDocument?: { defaultView?: { getComputedStyle?: (el: unknown) => { display: string; visibility: string } | null } | null } | null;
	querySelector?: (sel: string) => ElLike | null;
	scrollIntoView?: (opts?: ScrollIntoViewOptions) => void;
}

function asEl(root: unknown): ElLike | null {
	if (!root || typeof root !== 'object') return null;
	return root;
}

function isShown(el: ElLike | null | undefined): el is ElLike {
	let n: ElLike | null | undefined = el;
	while (n) {
		if (n.hidden) return false;
		if (n.style?.display === 'none') return false;
		const view = n.ownerDocument?.defaultView;
		const cs = view?.getComputedStyle?.(n);
		if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
		n = n.parentElement;
	}
	return !!el;
}

/** Prefer the visible consent block; otherwise the Pro heading, then the first Pro row. */
export function findProScrollTarget(root: unknown): ElLike | null {
	const el = asEl(root);
	if (!el?.querySelector) return null;
	const consent = el.querySelector('.dw-consent-block');
	if (isShown(consent)) return consent;
	const heading = el.querySelector('.dw-pro-section');
	if (isShown(heading)) return heading;
	const anchor = el.querySelector('.dw-pro-anchor');
	if (isShown(anchor)) return anchor;
	return null;
}

export function scrollProSectionIntoView(root: unknown): boolean {
	const target = findProScrollTarget(root);
	if (!target?.scrollIntoView) return false;
	target.scrollIntoView({ block: 'center', inline: 'nearest' });
	return true;
}

/** Whether the consent block is in the tab, so retries can stop. */
export function proConsentIsShown(root: unknown): boolean {
	const el = asEl(root);
	return !!el?.querySelector && isShown(el.querySelector('.dw-consent-block'));
}

/**
 * Keep scrolling until consent is on screen, or the region check has settled
 * (blocked, failed, or allowed — allowed draws consent on the next render).
 * A null region means the check has not been created yet.
 */
export function proScrollStillPending(consentShown: boolean, region: 'unknown' | 'show' | 'hide' | 'error' | null): boolean {
	if (consentShown) return false;
	if (region !== null && region !== 'unknown') return false;
	return true;
}
