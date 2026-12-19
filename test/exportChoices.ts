// Export options: free export stays available, Pro rows are previews, purchase panel follows the region gate.
import { CHECKOUT_URL } from '../src/license/checkout';
import { BUNDLE_SENTENCE, BUNDLE_URL, PRODUCT_URL } from '../src/license/proOffer';
import { OPEN_PRO_SETTINGS_LABEL } from '../src/proEntry';
import {
	CHOOSE_FOLDER_LABEL,
	CHOOSE_TEMPLATE_LABEL,
	EXPORT_LINKED_LABEL,
	EXPORT_MODAL_TITLE,
	EXPORT_NOTE_LABEL,
	ExportChoiceModel,
	FREE_BADGE,
	PRO_BADGE,
	TEMPLATE_SETTINGS_LABEL,
	exportChoices,
	exportInfoLinks,
	exportModalIntro,
	exportSettingsLabel,
	purchasePanel,
	purchasePanelText,
	renderExportChoices,
	renderExportInfoLinks,
} from '../src/exportChoices';
import type { BuyState } from '../src/license/buyGate';

let fails = 0;
const ok = (c: boolean, name: string) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); if (!c) fails++; };

const free: ExportChoiceModel = { isPro: false, hasNote: true, linkedNotes: 3, templateSaved: false };
const choices = exportChoices(free);
const byId = (id: string) => choices.find((c) => c.id === id);

ok(EXPORT_MODAL_TITLE === 'Export to .docx', 'dialog title');
ok(byId('single')?.badge === FREE_BADGE && byId('single')?.action === 'export-single' && byId('single')?.enabled === true && byId('single')?.actionLabel === EXPORT_NOTE_LABEL, 'free single-note export stays enabled');
ok(/callouts/.test(byId('single')?.detail ?? '') && /equations/.test(byId('single')?.detail ?? '') && /citations/.test(byId('single')?.detail ?? ''), 'free detail still names callouts, equations, and citations');
ok(['template', 'linked', 'folder'].every((id) => byId(id)?.badge === PRO_BADGE), 'template, linked notes, and folder are badged Pro');
ok(['template', 'linked', 'folder'].every((id) => byId(id)?.enabled === false && byId(id)?.action !== 'export-single' && byId(id)?.action !== 'export-linked' && byId(id)?.action !== 'pick-folder'), 'free user: Pro rows are previews and do not export');
ok(/3 other notes/.test(byId('linked')?.detail ?? '') && /US\$19/.test(byId('linked')?.detail ?? ''), 'linked preview names the count and the price');
ok(/folder/.test(byId('folder')?.detail ?? '') && /one \.docx/.test(byId('folder')?.detail ?? ''), 'folder preview says one document');
ok(/\.dotx/.test(byId('template')?.detail ?? ''), 'template preview names the file type');

const saved = exportChoices({ ...free, templateSaved: true });
ok(/saved in settings/.test(saved.find((c) => c.id === 'template')?.detail ?? ''), 'saved template is explained, not applied, while Pro is off');

const noNote = exportChoices({ ...free, hasNote: false, linkedNotes: 0 });
ok(noNote.find((c) => c.id === 'single')?.enabled === false, 'no open note: free export button is hidden');
ok(/stay free/.test(noNote.find((c) => c.id === 'single')?.detail ?? ''), 'no open note: copy still says the export stays free');

const pro = exportChoices({ isPro: true, hasNote: true, linkedNotes: 2, templateSaved: true });
ok(pro.find((c) => c.id === 'single')?.action === 'export-single', 'Pro: single note is still a free-style export action');
ok(pro.find((c) => c.id === 'linked')?.action === 'export-linked' && pro.find((c) => c.id === 'linked')?.actionLabel === EXPORT_LINKED_LABEL, 'Pro with links: merge runs');
ok(pro.find((c) => c.id === 'folder')?.action === 'pick-folder' && pro.find((c) => c.id === 'folder')?.actionLabel === CHOOSE_FOLDER_LABEL, 'Pro: folder picker');
ok(pro.find((c) => c.id === 'template')?.actionLabel === TEMPLATE_SETTINGS_LABEL, 'Pro with a template: settings label');
ok(!/US\$19/.test(pro.map((c) => c.detail).join(' ')), 'Pro copy does not repeat the price on every row');

const proEmpty = exportChoices({ isPro: true, hasNote: true, linkedNotes: 0, templateSaved: false });
ok(proEmpty.find((c) => c.id === 'linked')?.enabled === false && proEmpty.find((c) => c.id === 'linked')?.action === 'open-pro', 'Pro with no links: merge button hidden');
ok(proEmpty.find((c) => c.id === 'template')?.actionLabel === CHOOSE_TEMPLATE_LABEL, 'Pro without a template: choose one');

ok(exportSettingsLabel(false) === OPEN_PRO_SETTINGS_LABEL && exportSettingsLabel(true) === null, 'Open Pro settings only while Pro is off');
ok(exportModalIntro().includes('US$19 once') && exportModalIntro().includes('not sold in Japan') && exportModalIntro().includes('for free'), 'intro keeps the price, the Japan line, and that export is free');
ok(/formatting presets/.test(exportModalIntro()) && /table of contents/.test(exportModalIntro()), 'intro names the new Pro layout features');

const info = exportInfoLinks();
ok(info.map((l) => l.url).join('|') === [PRODUCT_URL, BUNDLE_URL].join('|'), 'dialog links are the product page and the bundle, not checkout');
ok(info[1]?.label === BUNDLE_SENTENCE && info[1].label.includes('US$39'), 'bundle sentence is unchanged');
ok(!info.some((l) => l.url === CHECKOUT_URL), 'checkout URL is not a bare dialog link');

const regions: BuyState[] = ['unknown', 'show', 'hide', 'error'];
for (const region of regions) {
	ok(purchasePanel(true, region) === 'hidden', `Pro on + ${region}: no purchase panel`);
}
ok(purchasePanel(false, 'unknown') === 'checking', 'free + unknown: checking');
ok(purchasePanel(false, 'show') === 'buy', 'free + show: buy');
ok(purchasePanel(false, 'hide') === 'hidden', 'free + blocked: buy hidden');
ok(purchasePanel(false, 'error') === 'error', 'free + error: fail closed');
ok(purchasePanelText('checking') === 'Checking region…', 'checking copy matches settings');
ok(purchasePanelText('error') === 'Couldn\'t check your region. Reopen settings later to try again.', 'error copy matches settings');
ok(purchasePanelText('buy') === null && purchasePanelText('hidden') === null, 'buy and hidden panels have no extra sentence');

class El {
	children: El[] = []; cls = ''; text = ''; attrs: Record<string, string> = {}; tag = 'div';
	private l: Array<(ev?: { preventDefault(): void }) => void> = [];
	createDiv(o?: { cls?: string; text?: string }): El { return this.createEl('div', o); }
	createSpan(o?: { cls?: string; text?: string }): El { return this.createEl('span', o); }
	createEl(tag: string, o?: { cls?: string; text?: string; attr?: Record<string, string> }): El {
		const n = new El(); n.tag = tag; n.cls = o?.cls ?? ''; n.text = o?.text ?? ''; n.attrs = { ...(o?.attr ?? {}) }; this.children.push(n); return n;
	}
	addEventListener(_t: 'click', fn: () => void): void { this.l.push(fn); }
	click(): void { const ev = { preventDefault() { /* recorded by the handler */ } }; for (const f of this.l) f(ev); }
}
const root = new El();
const seen: string[] = [];
renderExportChoices(root, exportChoices(free), (c) => { seen.push(c.id); });
const all = (n: El): El[] => [n, ...n.children.flatMap(all)];
const nodes = all(root);
const badges = nodes.filter((n) => n.cls.split(' ').includes('dw-badge') || n.cls.includes('dw-badge-pro'));
ok(badges.filter((b) => b.text === 'Free').length === 1 && badges.filter((b) => b.text === 'Pro').length === 3, 'one Free badge and three Pro badges');
const buttons = nodes.filter((n) => n.tag === 'button');
ok(buttons.length === 1 && buttons[0]?.text === EXPORT_NOTE_LABEL && buttons[0].cls === 'mod-cta', 'free user sees only the free export button');
buttons[0]?.click();
ok(seen.join(',') === 'single', 'clicking Export this note does not run a Pro action');
const proRoot = new El();
const proSeen: string[] = [];
renderExportChoices(proRoot, pro, (c) => { proSeen.push(`${c.id}:${c.action}`); });
const proButtons = all(proRoot).filter((n) => n.tag === 'button');
ok(proButtons.map((b) => b.text).join('|') === [EXPORT_NOTE_LABEL, TEMPLATE_SETTINGS_LABEL, EXPORT_LINKED_LABEL, CHOOSE_FOLDER_LABEL].join('|'), 'Pro user gets an action for each row');
proButtons[2]?.click();
ok(proSeen.join(',') === 'linked:export-linked', 'Pro merge button is the linked export');

const urls: string[] = [];
renderExportInfoLinks(root, (u) => { urls.push(u); });
const anchors = all(root).filter((n) => n.tag === 'a');
ok(anchors.length === 2 && anchors[0]?.attrs.href === PRODUCT_URL && anchors[1]?.attrs.href === BUNDLE_URL, 'info links point at the product page and the bundle');
anchors.forEach((a) => a.click());
ok(urls.join('|') === [PRODUCT_URL, BUNDLE_URL].join('|'), 'info link clicks go through openUrl');

const blob = [exportModalIntro(), ...exportChoices(free).map((c) => `${c.title} ${c.detail} ${c.actionLabel}`), ...exportInfoLinks().map((l) => l.label)].join('\n');
ok(!/gmail\.com|@[a-z0-9.-]+\.(com|net|org)/i.test(blob), 'export options copy has no email address');
ok(!/US\$12\b|%\s*off|discount/i.test(blob), 'no invented discount');

if (fails) { console.log(`${fails} failed`); process.exit(1); }
console.log('exportChoices: all passed');
