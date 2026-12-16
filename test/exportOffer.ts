// Export-notice Pro line (0.1.5): when it shows, its text, and its two buttons. No Obsidian, no network.
import { DONT_SHOW_AGAIN_LABEL, ExportOfferInput, SEE_PRO_LABEL, exportOfferText, renderExportOffer } from '../src/exportOffer';
import { ProNoticeSession } from '../src/proEntry';

let fails = 0;
const ok = (c: boolean, name: string) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); if (!c) fails++; };

const base: ExportOfferInput = { isPro: false, checkoutReady: true, dismissed: false, shownThisSession: false, single: true, linkedNotes: 3, templateSaved: false };

ok(exportOfferText(base) === 'This note links to 3 other notes. Docxwise Pro (US$19 once) can export it with them as one .docx.', 'linked notes: exact sentence');
ok(exportOfferText({ ...base, linkedNotes: 1 }) === null, 'one linked note: no offer');
ok(exportOfferText({ ...base, linkedNotes: 0 }) === null, 'no links: no offer');
ok(exportOfferText({ ...base, linkedNotes: 0, templateSaved: true }) === 'Your Word template was not applied: templates are part of Docxwise Pro (US$19 once).', 'saved template while free: template sentence');
ok(exportOfferText({ ...base, templateSaved: true })?.startsWith('Your Word template') === true, 'template case wins over links');
ok(exportOfferText({ ...base, isPro: true }) === null, 'Pro: never');
ok(exportOfferText({ ...base, checkoutReady: false }) === null, 'checkout closed: never');
ok(exportOfferText({ ...base, dismissed: true }) === null, "Don't show again: never");
ok(exportOfferText({ ...base, shownThisSession: true }) === null, 'once per session');
ok(exportOfferText({ ...base, single: false }) === null, 'merged export: never');

const s = new ProNoticeSession();
ok(!s.has('export-offer') && s.claim('export-offer') && s.has('export-offer') && !s.claim('export-offer'), 'session key: claimed once');

class El {
	children: El[] = []; cls = ''; text = ''; attrs: Record<string, string> = {}; tag = 'div';
	private l: Array<() => void> = [];
	createDiv(o?: { cls?: string; text?: string }): El { return this.createEl('div', o); }
	createEl(tag: string, o?: { cls?: string; text?: string; attr?: Record<string, string> }): El {
		const n = new El(); n.tag = tag; n.cls = o?.cls ?? ''; n.text = o?.text ?? ''; n.attrs = { ...(o?.attr ?? {}) }; this.children.push(n); return n;
	}
	addEventListener(_t: 'click', fn: () => void): void { this.l.push(fn); }
	click(): void { for (const f of this.l) f(); }
}
const root = new El();
let opened = 0, dismissed = 0;
const box = renderExportOffer(root, 'X', { open: () => { opened++; }, dismiss: () => { dismissed++; } });
const all = (n: El): El[] => [n, ...n.children.flatMap(all)];
const buttons = all(box).filter((n) => n.tag === 'button');
ok(box.cls === 'dw-notice-pro' && box.children[0]?.text === 'X', 'line text rendered');
ok(buttons.length === 2 && buttons[0]?.text === SEE_PRO_LABEL && buttons[1]?.text === DONT_SHOW_AGAIN_LABEL, 'two buttons with labels');
ok(buttons.every((b) => b.attrs.type === 'button' && !('style' in b.attrs)), 'type=button, no inline style');
buttons[0]?.click(); buttons[1]?.click();
ok(opened === 1 && dismissed === 1, 'buttons call open and dismiss');

if (fails) { console.log(`${fails} failed`); process.exit(1); }
console.log('exportOffer: all passed');
