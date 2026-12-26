// Export-notice Pro line: when it shows, its text, cooldown, and its buttons and links. No Obsidian, no network.
import { CHECKOUT_URL } from '../src/license/checkout';
import { BUNDLE_SENTENCE, BUNDLE_URL, BUY_PRO_LABEL, PRODUCT_URL } from '../src/license/proOffer';
import { DONT_SHOW_AGAIN_LABEL, EXPORT_OFFER_COOLDOWN_MS, ExportOfferInput, NOT_NOW_LABEL, PRODUCT_LINK_LABEL, SEE_PRO_LABEL, exportOfferLinks, exportOfferSnoozeUntil, exportOfferText, renderExportOffer } from '../src/exportOffer';
import { ProNoticeSession } from '../src/proEntry';

let fails = 0;
const ok = (c: boolean, name: string) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); if (!c) fails++; };

const NOW = 1_700_000_000_000;
const base: ExportOfferInput = { isPro: false, checkoutReady: true, dismissed: false, shownThisSession: false, single: true, linkedNotes: 3, templateSaved: false, now: NOW, snoozeUntil: 0 };

ok(exportOfferText(base) === 'This note links to 3 other notes. Docxwise Pro (US$19 once) can export them as one .docx.', 'linked notes: exact sentence');
ok(exportOfferText({ ...base, linkedNotes: 1 }) === 'This note links to 1 other note. Docxwise Pro (US$19 once) can export them as one .docx.', 'one linked note: merge sentence');
ok(exportOfferText({ ...base, linkedNotes: 0 }) === 'Docxwise Pro (US$19 once) adds formatting presets, a table of contents, your own Word template, and merged documents.', 'no links: general Pro sentence');
ok(exportOfferText({ ...base, linkedNotes: 0, templateSaved: true }) === 'Your Word template was not applied: templates are part of Docxwise Pro (US$19 once).', 'saved template while free: template sentence');
ok(exportOfferText({ ...base, templateSaved: true })?.startsWith('Your Word template') === true, 'template case wins over links');
ok(exportOfferText({ ...base, isPro: true }) === null, 'Pro: never');
ok(exportOfferText({ ...base, checkoutReady: false }) === null, 'checkout closed: never');
ok(exportOfferText({ ...base, dismissed: true }) === null, "Don't show again: never");
ok(exportOfferText({ ...base, shownThisSession: true }) === null, 'once per session');
ok(exportOfferText({ ...base, single: false }) === null, 'merged export: never');
ok(exportOfferText({ ...base, snoozeUntil: NOW + 1 }) === null, 'cooldown still ahead: hidden');
ok(exportOfferText({ ...base, snoozeUntil: NOW }) === exportOfferText(base), 'cooldown elapsed at this instant: shown');
ok(exportOfferText({ ...base, linkedNotes: 0, snoozeUntil: NOW + 1 }) === null, 'general line respects the cooldown');
ok(exportOfferText({ ...base, templateSaved: true, linkedNotes: 0, snoozeUntil: NOW + 1 }) === null, 'template explanation respects the cooldown');
ok(exportOfferSnoozeUntil(NOW) === NOW + EXPORT_OFFER_COOLDOWN_MS, 'snooze is one cooldown after now');
ok(EXPORT_OFFER_COOLDOWN_MS === 7 * 24 * 60 * 60 * 1000, 'cooldown is 7 days');

const links = exportOfferLinks();
ok(links.map((l) => l.url).join('|') === [PRODUCT_URL, CHECKOUT_URL, BUNDLE_URL].join('|'), 'notice links: product, checkout, bundle');
ok(links[0]?.label === PRODUCT_LINK_LABEL && links[1]?.label === BUY_PRO_LABEL && links[2]?.label === BUNDLE_SENTENCE, 'notice link labels keep the US$19 and US$39 sentences');
const prices = links.map((l) => l.label).join(' ');
ok(prices.includes('US$19') && prices.includes('US$39') && prices.includes('Or choose the Obsidian Pro Bundle') && prices.includes('includes Docxwise Pro') && !prices.includes('US$55'), 'prices stay US$19 and US$39, and the bundle sentence names Docxwise Pro');
ok(!/gmail|@[a-z0-9.-]+\.com/i.test(prices), 'notice links have no email address');

const s = new ProNoticeSession();
ok(!s.has('export-offer') && s.claim('export-offer') && s.has('export-offer') && !s.claim('export-offer'), 'session key: claimed once');

class El {
	children: El[] = []; cls = ''; text = ''; attrs: Record<string, string> = {}; tag = 'div';
	private l: Array<(ev?: { preventDefault(): void }) => void> = [];
	createDiv(o?: { cls?: string; text?: string }): El { return this.createEl('div', o); }
	createSpan(o?: { cls?: string; text?: string }): El { return this.createEl('span', o); }
	createEl(tag: string, o?: { cls?: string; text?: string; attr?: Record<string, string> }): El {
		const n = new El(); n.tag = tag; n.cls = o?.cls ?? ''; n.text = o?.text ?? ''; n.attrs = { ...(o?.attr ?? {}) }; this.children.push(n); return n;
	}
	addEventListener(_t: 'click', fn: () => void): void { this.l.push(fn); }
	click(): { prevented: boolean } {
		let prevented = false;
		const ev = { preventDefault() { prevented = true; } };
		for (const f of this.l) f(ev);
		return { prevented };
	}
}
const root = new El();
let opened = 0, later = 0, dismissed = 0;
const urls: string[] = [];
const box = renderExportOffer(root, 'X', { open: () => { opened++; }, later: () => { later++; }, dismiss: () => { dismissed++; }, openUrl: (u) => { urls.push(u); } });
const all = (n: El): El[] => [n, ...n.children.flatMap(all)];
const nodes = all(box);
const buttons = nodes.filter((n) => n.tag === 'button');
const anchors = nodes.filter((n) => n.tag === 'a');
ok(box.cls === 'dw-notice-pro' && nodes.some((n) => n.text === 'X'), 'line text rendered');
ok(nodes.some((n) => n.cls.includes('dw-badge-pro') && n.text === 'Pro'), 'Pro badge on the notice');
ok(buttons.length === 3 && buttons[0]?.text === SEE_PRO_LABEL && buttons[1]?.text === NOT_NOW_LABEL && buttons[2]?.text === DONT_SHOW_AGAIN_LABEL, 'three buttons with labels');
ok(buttons.every((b) => b.attrs.type === 'button' && !('style' in b.attrs)), 'type=button, no inline style');
buttons[0]?.click(); buttons[1]?.click(); buttons[2]?.click();
ok(opened === 1 && later === 1 && dismissed === 1, 'buttons call open, later, and dismiss');
ok(anchors.length === 3 && anchors.every((a) => a.attrs.target === '_blank' && a.attrs.rel === 'noopener'), 'three external anchors');
const clicks = anchors.map((a) => a.click());
ok(clicks.every((c) => c.prevented) && urls.join('|') === [PRODUCT_URL, CHECKOUT_URL, BUNDLE_URL].join('|'), 'anchor clicks are prevented and passed to openUrl');

if (fails) { console.log(`${fails} failed`); process.exit(1); }
console.log('exportOffer: all passed');
