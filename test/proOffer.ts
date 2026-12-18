// Get Pro row: bundle sentence, region gate, and the post-purchase line (no network, no Obsidian).
import { CHECKOUT_URL } from '../src/license/checkout';
import { ConsentState, openCheckoutIfConsented } from '../src/license/consent';
import { linkifyBundleSentence, noteCheckoutOpened, showPaidHint, syncPaidHint } from '../src/license/consentUi';
import { BUNDLE_SENTENCE, BUNDLE_URL, BUY_PRO_LABEL, PAID_HINT, PRODUCT_URL, PaidHintSession, getProBuyDescription, getProBuyRowVisible } from '../src/license/proOffer';
import type { BuyState } from '../src/license/buyGate';

let fails = 0;
const ok = (c: boolean, name: string) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); if (!c) fails++; };

class FakeEl {
	text = '';
	cls = '';
	attrs: Record<string, string> = {};
	children: FakeEl[] = [];
	parent: FakeEl | null = null;
	listeners: Record<string, Array<(ev: { preventDefault(): void; stopPropagation(): void }) => void>> = {};

	setText(v: string): void { this.text = v; this.children = []; }
	getText(): string { return this.text + this.children.map((c) => c.getText()).join(''); }
	addClass(c: string): void { this.cls = `${this.cls} ${c}`.trim(); }
	createEl(_tag: string, o?: { cls?: string; text?: string; attr?: Record<string, string> }): FakeEl {
		const n = new FakeEl();
		n.cls = o?.cls ?? '';
		n.text = o?.text ?? '';
		n.attrs = { ...(o?.attr ?? {}) };
		n.parent = this;
		this.children.push(n);
		return n;
	}
	createDiv(o?: { cls?: string; text?: string }): FakeEl { return this.createEl('div', o); }
	createSpan(o?: { cls?: string; text?: string }): FakeEl { return this.createEl('span', o); }
	addEventListener(type: string, fn: (ev: { preventDefault(): void; stopPropagation(): void }) => void): void {
		(this.listeners[type] ??= []).push(fn);
	}
	querySelector(sel: string): FakeEl | null {
		const want = sel.startsWith('.') ? sel.slice(1) : sel;
		const walk = (n: FakeEl): FakeEl | null => {
			if (n.cls.split(' ').includes(want)) return n;
			for (const c of n.children) { const f = walk(c); if (f) return f; }
			return null;
		};
		for (const c of this.children) { const f = walk(c); if (f) return f; }
		return null;
	}
	querySelectorAll(sel: string): FakeEl[] {
		const want = sel.startsWith('.') ? sel.slice(1) : sel;
		const out: FakeEl[] = [];
		const walk = (n: FakeEl) => {
			if (n.cls.split(' ').includes(want)) out.push(n);
			n.children.forEach(walk);
		};
		this.children.forEach(walk);
		return out;
	}
	remove(): void {
		if (!this.parent) return;
		this.parent.children = this.parent.children.filter((c) => c !== this);
		this.parent = null;
	}
	click(): { defaultPrevented: boolean } {
		let defaultPrevented = false;
		const ev = { preventDefault() { defaultPrevented = true; }, stopPropagation() { /* label must not see the click */ } };
		for (const fn of this.listeners.click ?? []) fn(ev);
		return { defaultPrevented };
	}
}

const asEl = (el: FakeEl) => el as unknown as HTMLElement;

const descText = getProBuyDescription();
ok(descText.includes('US$39') && descText.endsWith(BUNDLE_SENTENCE), 'Get Pro description ends with the US$39 bundle sentence');
ok(BUNDLE_URL === 'https://formchime.com/obsidian-bundle/', 'bundle link target');
ok(PRODUCT_URL === 'https://formchime.com/docxwise/', 'product page');
ok(BUY_PRO_LABEL === 'Buy Pro – US$19', 'buy label keeps US$19');
ok(PAID_HINT.startsWith('Paid? Polar emails your license key.'), 'paid line copy');

const regions: BuyState[] = ['unknown', 'show', 'hide', 'error'];
for (const region of regions) {
	ok(getProBuyRowVisible(false, region) === (region === 'show'), `free + ${region}: row only when the region check says show`);
	ok(!getProBuyRowVisible(true, region), `Pro on + ${region}: whole row hidden`);
}

const openedUrls: string[] = [];
const desc = new FakeEl();
desc.setText(descText);
const link = linkifyBundleSentence(asEl(desc), (u) => openedUrls.push(u));
ok(!!link && openedUrls.length === 0, 'painting the link does not open a window');
const anchor = desc.querySelector('.dw-bundle-link');
ok(anchor?.attrs.href === BUNDLE_URL && anchor.attrs.target === '_blank' && anchor.attrs.rel === 'noopener', 'bundle anchor matches the Terms link attributes');
ok(desc.getText().includes('US$39') && desc.getText().includes('US$19'), 'description keeps US$19 and US$39');
const click = anchor?.click();
ok(click?.defaultPrevented === true && openedUrls.length === 1 && openedUrls[0] === BUNDLE_URL, 'click goes through openUrl and nowhere else');
ok(linkifyBundleSentence(asEl(desc), (u) => openedUrls.push(u)) === asEl(anchor!), 'a second paint does not add another bundle link');
ok(openedUrls.length === 1, 'second paint still does not open a window');

const bare = new FakeEl();
bare.setText('No bundle sentence here.');
ok(linkifyBundleSentence(asEl(bare), (u) => openedUrls.push(u)) === null && openedUrls.length === 1, 'without the sentence, no link is added');

const info = new FakeEl();
const session = new PaidHintSession();
const consent = new ConsentState();
const checkoutUrls: string[] = [];
const opened = openCheckoutIfConsented(consent, CHECKOUT_URL, (u) => checkoutUrls.push(u));
noteCheckoutOpened(asEl(info), session, opened);
ok(!opened && checkoutUrls.length === 0 && !session.visible && info.querySelectorAll('.dw-paid-hint').length === 0, 'Buy without consent does not show the paid line');

consent.set(true);
const openedAfter = openCheckoutIfConsented(consent, CHECKOUT_URL, (u) => checkoutUrls.push(u));
noteCheckoutOpened(asEl(info), session, openedAfter);
const hint = info.querySelector('.dw-paid-hint');
ok(openedAfter && checkoutUrls.length === 1 && checkoutUrls[0] === CHECKOUT_URL, 'consent opens the existing checkout URL');
ok(session.visible && hint?.getText() === PAID_HINT && hint.children.length === 0, 'paid line is the exact static sentence, not a link');
showPaidHint(asEl(info));
ok(info.querySelectorAll('.dw-paid-hint').length === 1, 'showing the line again replaces the previous one');

session.clear();
ok(!session.visible, 'closing settings forgets the paid line');
syncPaidHint(asEl(info), session);
ok(info.querySelectorAll('.dw-paid-hint').length === 0, 'the next settings open does not show the paid line');

console.log(fails ? `${fails} FAILED` : 'all pro offer tests passed');
process.exit(fails ? 1 : 0);
