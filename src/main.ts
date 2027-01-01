import { AbstractInputSuggest, App, FuzzySuggestModal, Menu, Notice, Platform, Plugin, PluginSettingTab, Setting, SettingDefinitionGroup, SettingDefinitionItem, TAbstractFile, TFile, TFolder, normalizePath, requireApiVersion } from 'obsidian';
import { ExportOptionsModal } from './exportModal';
import { Converter, ExportOptions } from './core/convert';
import { sanitizeDocxFilename } from './core/filename';
import { FORMAT_PRESETS, activeLayout, normalizePreset, type FormatPreset } from './core/presets';
import { parseBibtex, CslItem } from './core/bibtex';
import { ObsidianHost } from './obsidianHost';
import { STYLES, LOCALE_EN_US } from './styles';
import { LicenseManager, DEFAULT_LICENSE_CONFIG } from './license/licenseManager';
import { EMPTY_LICENSE, LicenseCache, HttpPost } from './license/types';
import { KeyStore, selectKeyStore } from './license/keyStore';
import { requestUrl } from 'obsidian';
import { BuyGate } from './license/buyGate';
import { CHECKOUT_READY, CHECKOUT_URL } from './license/checkout';
import { ConsentState, openCheckoutIfConsented } from './license/consent';
import { buildConsentBlock, linkifyBundleSentence, noteCheckoutOpened, syncPaidHint } from './license/consentUi';
import { PaidHintSession, REGION_CHECKING_NAME, REGION_ERROR_DESC, getProBuyDescription, getProBuyRowVisible } from './license/proOffer';
import { obsidianHttpGetJson } from './license/obsidianHttp';
import { appLocalStore, buildDeviceLabel, getDeviceCode } from './license/deviceLabel';
import { EXPORT_OFFER_SESSION_KEY, exportOfferSnoozeUntil, exportOfferText, renderExportOffer } from './exportOffer';
import { ProNoticeSession, UPGRADE_COMMAND_ID, UPGRADE_COMMAND_NAME, openPluginSettings, proConsentIsShown, proNoticeMessage, proScrollStillPending, runUpgradeCommand, scrollProSectionIntoView } from './proEntry';
import {
	OBSIDIAN_BUNDLE_URL, appendBundleButton, renderComparisonTable, renderLicenseFeedback,
	renderMilestoneNotice, shouldShowMilestoneOffer,
} from './upgradeUi';

interface Settings {
	outputFolder: string; // '' = next to the note
	page: 'A4' | 'Letter';
	title: 'auto' | 'always' | 'never';
	pageNumbers: boolean;
	bibFile: string;
	style: string; // key of STYLES or 'custom'
	customCsl: string;
	refTitle: string; // '' = style default
	openAfter: boolean;
	templateFile: string; // Pro
	/** Pro: built-in look. Free exports always use default. */
	preset: FormatPreset;
	/** Pro: table of contents from headings. */
	toc: boolean;
	/** Pro: note title in the page header. */
	header: boolean;
	/** The Pro line in the export notice was turned off with "Don't show again". */
	exportOfferDismissed: boolean;
	/** Epoch ms. The post-export Pro line stays hidden until this time. 0 means it has not been shown. */
	exportOfferSnoozeUntil: number;
	freeUseCount: number;
	milestoneOfferDismissed: boolean;
	license: LicenseCache;
}
const DEFAULTS: Settings = { outputFolder: '', page: 'A4', title: 'auto', pageNumbers: true, bibFile: '', style: 'apa', customCsl: '', refTitle: '', openAfter: true, templateFile: '', preset: 'default', toc: false, header: false, exportOfferDismissed: false, exportOfferSnoozeUntil: 0, freeUseCount: 0, milestoneOfferDismissed: false, license: { ...EMPTY_LICENSE } };

const httpPost: HttpPost = async (url, body) => {
	const res = await requestUrl({ url, method: 'POST', contentType: 'application/json', headers: { 'Polar-Version': '2026-10' }, body: JSON.stringify(body), throw: false });
	let json: unknown = null;
	try { json = res.json; } catch { json = null; }
	return { status: res.status, json };
};

export default class DocxwisePlugin extends Plugin {
	settings!: Settings;
	license!: LicenseManager;
	keyStore!: KeyStore;
	private host!: ObsidianHost;
	deviceCode = '';
	deviceLabel = '';
	settingTab!: DocxwiseSettingTab;
	/** Notices already shown this session, keyed by the feature name passed to requirePro. */
	private readonly proNotices = new ProNoticeSession();
	private exportModal: ExportOptionsModal | null = null;

	async onload() {
		await this.loadSettings();
		this.host = new ObsidianHost(this.app);
		this.deviceCode = getDeviceCode(appLocalStore(this.app));
		this.deviceLabel = buildDeviceLabel(Platform, this.deviceCode);
		this.license = new LicenseManager(this.settings.license, DEFAULT_LICENSE_CONFIG, httpPost, () => Date.now(), async (cache) => {
			this.keyStore.save(cache.key);
			this.settings.license = cache;
			await this.saveSettings();
		}, () => performance.now(), (ms) => new Promise((r) => window.setTimeout(r, ms)));
		this.license.setDeviceLabel(this.deviceLabel);

		this.addCommand({
			id: 'export-current-note',
			name: 'Export current note to .docx',
			checkCallback: (checking) => {
				const f = this.app.workspace.getActiveFile();
				if (!f || f.extension !== 'md') return false;
				if (!checking) void this.exportNotes([f], f);
				return true;
			},
		});
		this.addCommand({
			id: 'export-folder-merged',
			name: 'Export a folder as one .docx (Pro)',
			callback: () => { if (!this.requirePro('Merging notes')) return; new FolderPicker(this.app, (folder) => void this.exportFolder(folder)).open(); },
		});
		this.addCommand({
			id: 'export-linked-merged',
			name: 'Export current note and the notes it links to as one .docx (Pro)',
			checkCallback: (checking) => {
				const f = this.app.workspace.getActiveFile();
				if (!f || f.extension !== 'md') return false;
				if (!checking) void this.exportLinked(f);
				return true;
			},
		});
		this.addCommand({
			id: 'export-options',
			name: 'Export options for .docx',
			checkCallback: (checking) => {
				const f = this.app.workspace.getActiveFile();
				if (!f || f.extension !== 'md') return false;
				if (!checking) this.openExportOptions(f);
				return true;
			},
		});
		this.addRibbonIcon('file-output', 'Export current note to .docx', () => {
			const f = this.app.workspace.getActiveFile();
			if (!f || f.extension !== 'md') { new Notice('Open a note first, then export it to .docx.'); return; }
			void this.exportNotes([f], f);
		});
		this.registerEvent(this.app.workspace.on('file-menu', (menu: Menu, file: TAbstractFile) => {
			if (file instanceof TFile && file.extension === 'md') {
				menu.addItem((i) => i.setTitle('Export to .docx').setIcon('file-output').onClick(() => void this.exportNotes([file], file)));
				menu.addItem((i) => i.setTitle('Export options for .docx').setIcon('list').onClick(() => { this.openExportOptions(file); }));
			}
			if (file instanceof TFolder) menu.addItem((i) => i.setTitle(this.isPro() ? 'Export folder as one .docx' : 'Export folder as one .docx (Pro)').setIcon('files').onClick(() => void this.exportFolder(file)));
		}));
		this.settingTab = new DocxwiseSettingTab(this.app, this);
		this.addSettingTab(this.settingTab);
		this.addCommand({
			id: UPGRADE_COMMAND_ID,
			name: UPGRADE_COMMAND_NAME,
			checkCallback: (checking) => runUpgradeCommand(checking, this.isPro(), CHECKOUT_READY, () => { this.openProSettings(); }),
		});
		if (this.settings.license.key) this.app.workspace.onLayoutReady(() => { void this.license.onLoad(); });
	}

	onunload(): void { this.exportModal?.close(); }

	isPro(): boolean { return this.license.isPro(); }

	/** Open Settings → Docxwise at the Pro section. No network and no browser. */
	openProSettings(): void {
		// `setting` is not on the public App type. eslint-plugin-obsidianmd has no rule for it;
		// no-unsupported-api only sees typed members, so this cast is the smallest call that typechecks.
		const setting = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): void } }).setting;
		if (openPluginSettings(setting, this.manifest.id)) this.settingTab.scheduleScrollToPro();
	}

	/** Pro gate for merge commands and the folder menu item. Opens Export options instead of running the export. */
	private requirePro(feature: string): boolean {
		if (this.isPro()) return true;
		this.openExportOptions(this.activeNote(), proNoticeMessage(feature));
		return false;
	}

	private activeNote(): TFile | null {
		const f = this.app.workspace.getActiveFile();
		return f && f.extension === 'md' ? f : null;
	}

	/**
	 * Free and Pro export choices. Does not export by itself.
	 * The checkout URL in the post-export notice is handled by openProSettings (region check, then consent).
	 * Product and bundle links open in the browser.
	 */
	openExportOptions(file: TFile | null, lead?: string): void {
		this.exportModal?.close();
		const note = file && file.extension === 'md' ? file : null;
		const modal = new ExportOptionsModal(this.app, {
			isPro: this.isPro(),
			hasNote: !!note,
			linkedNotes: note ? this.linkedNotes(note).length : 0,
			templateSaved: !!this.settings.templateFile.trim(),
			lead,
			exportSingle: () => { if (note) void this.exportNotes([note], note); },
			exportLinked: () => { if (note) void this.exportLinked(note); },
			pickFolder: () => { new FolderPicker(this.app, (folder) => void this.exportFolder(folder)).open(); },
			openPro: () => { this.openProSettings(); },
			openUrl: (url) => {
				if (url === CHECKOUT_URL) { this.openProSettings(); return; }
				window.open(url);
			},
		});
		this.exportModal = modal;
		modal.open();
	}

	async exportFolder(folder: TFolder) {
		if (!this.requirePro('Merging notes')) return;
		const files: TFile[] = [];
		const walk = (f: TFolder) => { for (const c of f.children) { if (c instanceof TFile && c.extension === 'md') files.push(c); else if (c instanceof TFolder) walk(c); } };
		walk(folder);
		files.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
		if (!files.length) { new Notice('This folder has no notes.'); return; }
		await this.exportNotes(files, null, folder.name || this.app.vault.getName(), folder.path);
	}

	/** Distinct other notes a note links to, in link order (what "export linked" merges after the note). */
	private linkedNotes(file: TFile): TFile[] {
		const links = this.app.metadataCache.getFileCache(file)?.links ?? [];
		const files: TFile[] = [];
		for (const l of links) {
			const t = this.app.metadataCache.getFirstLinkpathDest(l.link.split('#')[0], file.path);
			if (t && t.extension === 'md' && !files.includes(t) && t !== file) files.push(t);
		}
		return files;
	}

	async exportLinked(file: TFile) {
		if (!this.requirePro('Merging notes')) return;
		const files = this.linkedNotes(file);
		if (!files.length) { new Notice('This note has no links to other notes.'); return; }
		await this.exportNotes(files, null, file.basename, file.parent?.path ?? '');
	}

	private async loadBibliography(file: TFile | null): Promise<ExportOptions['bibliography']> {
		const fm = file ? this.app.metadataCache.getFileCache(file)?.frontmatter : undefined;
		const bibPath = (typeof fm?.bibliography === 'string' && fm.bibliography) || this.settings.bibFile;
		if (!bibPath) return undefined;
		const resolved = this.host.resolve(bibPath, file?.path ?? '') ?? normalizePath(bibPath);
		const text = await this.host.readText(resolved);
		if (text == null) { new Notice(`Bibliography file not found: ${bibPath}`); return undefined; }
		let items: CslItem[] = [];
		try { items = /\.json$/i.test(resolved) ? (JSON.parse(text) as CslItem[]) : parseBibtex(text); }
		catch { new Notice(`Could not read ${bibPath}. Use a .bib or CSL JSON file.`); return undefined; }
		const cslFm = typeof fm?.csl === 'string' ? fm.csl : '';
		let styleXml = STYLES[this.settings.style]?.xml ?? STYLES.apa.xml;
		let refTitle = this.settings.refTitle || STYLES[this.settings.style]?.refTitle || 'References';
		const customPath = cslFm || (this.settings.style === 'custom' ? this.settings.customCsl : '');
		if (customPath) {
			if (STYLES[customPath]) { styleXml = STYLES[customPath].xml; refTitle = this.settings.refTitle || STYLES[customPath].refTitle; }
			else {
				const p = this.host.resolve(customPath, file?.path ?? '') ?? normalizePath(customPath);
				const x = await this.host.readText(p);
				if (x) styleXml = x; else new Notice(`Citation style not found: ${customPath}. Using ${STYLES[this.settings.style]?.label ?? 'APA'}.`);
			}
		}
		if (typeof fm?.['reference-section-title'] === 'string') refTitle = fm['reference-section-title'];
		return { items: new Map(items.filter((i) => i && i.id).map((i) => [String(i.id), i])), styleXml, localeXml: LOCALE_EN_US, title: refTitle };
	}

	private async exportNotes(files: TFile[], single: TFile | null, mergedName?: string, mergedFolder?: string) {
		const notice = new Notice('Exporting…', 0);
		try {
			let template: ArrayBuffer | undefined;
			if (this.settings.templateFile && this.isPro()) {
				const p = normalizePath(this.settings.templateFile);
				template = (await this.host.readBinary(p)) ?? undefined;
				if (!template) new Notice(`Template not found: ${this.settings.templateFile}`);
			}
			const strict = (this.app.vault as unknown as { getConfig?: (k: string) => unknown }).getConfig?.('strictLineBreaks') === true;
			const layout = activeLayout(this.isPro(), this.settings.preset, this.settings.toc, this.settings.header);
			const headerTitle = single ? titleFor(this.app, single) : (mergedName ?? 'Export');
			const opts: ExportOptions = {
				page: this.settings.page, breaks: !strict, title: this.settings.title, pageNumbers: this.settings.pageNumbers, wikilinks: 'text',
				bibliography: await this.loadBibliography(single ?? files[0]), template,
				preset: layout.preset, toc: layout.toc, header: layout.header, headerTitle,
			};
			const conv = new Converter(this.host, opts);
			const result = single
				? await conv.convert(await this.app.vault.cachedRead(single), single.path, titleFor(this.app, single))
				: await conv.convertMany(await Promise.all(files.map(async (f) => ({ markdown: await this.app.vault.cachedRead(f), path: f.path, title: titleFor(this.app, f) }))));
			const baseName = sanitizeDocxFilename(single ? single.basename : mergedName ?? 'Export');
			const folder = this.settings.outputFolder ? normalizePath(this.settings.outputFolder) : (single ? single.parent?.path ?? '' : mergedFolder ?? '');
			const outPath = normalizePath(`${folder && folder !== '/' ? folder + '/' : ''}${baseName}.docx`);
			if (folder && folder !== '/' && !this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
			const existing = this.app.vault.getAbstractFileByPath(outPath);
			if (existing && !(existing instanceof TFile)) throw new UserError(`There is a folder named "${outPath}". Rename it or set another output folder in Settings → Docxwise.`);
			const bytes = result.data.buffer.slice(result.data.byteOffset, result.data.byteOffset + result.data.byteLength) as ArrayBuffer;
			try {
				if (existing instanceof TFile) await this.app.vault.modifyBinary(existing, bytes);
				else await this.app.vault.createBinary(outPath, bytes);
			} catch (e) {
				const code = (e as { code?: string }).code ?? '';
				if (/EBUSY|EPERM|EACCES/.test(code + (e as Error).message)) throw new UserError(`Couldn't save ${outPath}: the file is open in another app (for example Word) or is read-only. Close it and export again.`);
				throw e;
			}
			notice.hide();
			const offerNow = Date.now();
			const offer = exportOfferText({
				isPro: this.isPro(), checkoutReady: CHECKOUT_READY, dismissed: this.settings.exportOfferDismissed,
				shownThisSession: this.proNotices.has(EXPORT_OFFER_SESSION_KEY), single: !!single,
				linkedNotes: single ? this.linkedNotes(single).length : 0, templateSaved: !!this.settings.templateFile.trim(),
				now: offerNow, snoozeUntil: this.settings.exportOfferSnoozeUntil,
			});
			if (offer) {
				this.proNotices.claim(EXPORT_OFFER_SESSION_KEY);
				this.settings.exportOfferSnoozeUntil = exportOfferSnoozeUntil(offerNow);
				void this.saveSettings();
			}
			let done: Notice | undefined;
			const app = this.app as unknown as { openWithDefaultApp?: (p: string) => void; showInFolder?: (p: string) => void };
			const autoOpen = this.settings.openAfter && Platform.isDesktopApp && !!app.openWithDefaultApp;
			const frag = createFragment((f) => {
				f.createDiv({ text: `${existing ? 'Updated' : 'Saved'} ${outPath}` });
				if (result.warnings.length) {
					f.createDiv({ cls: 'dw-notice-sub', text: `${result.warnings.length} thing${result.warnings.length > 1 ? 's' : ''} to check:` });
					const ul = f.createEl('ul', { cls: 'dw-notice-list' });
					for (const w of result.warnings.slice(0, 5)) ul.createEl('li', { text: w });
					if (result.warnings.length > 5) ul.createEl('li', { text: `…and ${result.warnings.length - 5} more` });
				}
				if (Platform.isDesktopApp) {
					const row = f.createDiv({ cls: 'dw-notice-actions' });
					if (!autoOpen && app.openWithDefaultApp) row.createEl('button', { text: 'Open' }).addEventListener('click', () => app.openWithDefaultApp?.call(this.app, outPath));
					if (app.showInFolder) row.createEl('button', { text: 'Show in folder' }).addEventListener('click', () => app.showInFolder?.call(this.app, outPath));
				} else {
					f.createDiv({ cls: 'dw-notice-sub', text: 'It is in your vault folder. Open it from the Files app or share it from there.' });
				}
				if (offer) renderExportOffer(f, offer, {
					open: () => { done?.hide(); this.openExportOptions(single); },
					later: () => { done?.hide(); this.settings.exportOfferSnoozeUntil = exportOfferSnoozeUntil(Date.now()); void this.saveSettings(); },
					dismiss: () => { done?.hide(); this.settings.exportOfferDismissed = true; void this.saveSettings(); },
					openUrl: (url) => {
						// Checkout stays behind Pro settings: region check, then the terms checkbox, then CHECKOUT_URL.
						if (url === CHECKOUT_URL) { done?.hide(); this.openProSettings(); return; }
						window.open(url);
					},
				});
			});
			done = new Notice(frag, result.warnings.length || offer ? 15000 : 8000);
			if (!this.isPro()) {
				this.settings.freeUseCount = (this.settings.freeUseCount ?? 0) + 1;
				if (!offer && shouldShowMilestoneOffer({
					isPro: false,
					dismissed: this.settings.milestoneOfferDismissed,
					freeUseCount: this.settings.freeUseCount,
					threshold: 3,
				})) {
					this.settings.milestoneOfferDismissed = true;
					const mFrag = createFragment();
					let mNotice: Notice | undefined;
					renderMilestoneNotice(mFrag, {
						text: "You've exported 3 notes to .docx with Docxwise. Pro adds whole-folder merged exports, custom Word templates, layout presets, TOC & headers — US$19 once, or all 6 FormChime plugins for US$39.",
						proLabel: 'Get Docxwise Pro',
					}, {
						openPro: () => { mNotice?.hide(); this.openProSettings(); },
						openBundle: () => { mNotice?.hide(); window.open(OBSIDIAN_BUNDLE_URL); },
						dismiss: () => { mNotice?.hide(); },
					});
					mNotice = new Notice(mFrag, 14000);
				}
				void this.saveSettings();
			}
			if (autoOpen) app.openWithDefaultApp?.call(this.app, outPath);
		} catch (e) {
			notice.hide();
			if (e instanceof UserError) { new Notice(e.message, 10000); return; }
			console.error('Docxwise export failed', e);
			new Notice(`Export failed: ${(e as Error).message || String(e)}. If this keeps happening, please report it with a copy of the note.`, 10000);
		}
	}

	async loadSettings() {
		const raw = ((await this.loadData()) ?? {}) as Partial<Settings>;
		this.settings = { ...DEFAULTS, ...raw, license: { ...EMPTY_LICENSE, ...(raw.license ?? {}) } };
		this.settings.preset = normalizePreset(this.settings.preset);
		this.settings.toc = this.settings.toc === true;
		this.settings.header = this.settings.header === true;
		if (typeof this.settings.exportOfferSnoozeUntil !== 'number' || !Number.isFinite(this.settings.exportOfferSnoozeUntil)) this.settings.exportOfferSnoozeUntil = 0;
		this.keyStore = selectKeyStore(this.app);
		this.settings.license.key = this.keyStore.load(this.settings.license.key);
	}
	async saveSettings() {
		await this.saveData({ ...this.settings, license: { ...this.settings.license, key: this.keyStore.keyForDataJson(this.settings.license.key) } });
	}
}

/** An error whose message is written for the user (no stack, no prefix). */
class UserError extends Error {}

function titleFor(app: App, f: TFile): string {
	const t: unknown = app.metadataCache.getFileCache(f)?.frontmatter?.title;
	return typeof t === 'string' && t.trim() ? t.trim() : f.basename;
}

/** Vault path suggestions under a settings text field (folders, or files with given extensions). */
class PathSuggest extends AbstractInputSuggest<TAbstractFile> {
	constructor(app: App, private input: HTMLInputElement, private kind: 'folder' | RegExp, private onPick: (path: string) => void) { super(app, input); }
	getSuggestions(q: string): TAbstractFile[] {
		const query = q.toLowerCase();
		return this.app.vault.getAllLoadedFiles()
			.filter((f) => (this.kind === 'folder' ? f instanceof TFolder && f.path !== '/' : f instanceof TFile && (this.kind).test(f.name)))
			.filter((f) => f.path.toLowerCase().includes(query))
			.sort((a, b) => a.path.localeCompare(b.path))
			.slice(0, 50);
	}
	renderSuggestion(f: TAbstractFile, el: HTMLElement): void { el.setText(f.path); }
	selectSuggestion(f: TAbstractFile): void { this.input.value = f.path; this.onPick(f.path); this.close(); }
}

class FolderPicker extends FuzzySuggestModal<TFolder> {
	constructor(app: App, private pick: (f: TFolder) => void) { super(app); this.setPlaceholder('Pick a folder to export as one document'); }
	getItems(): TFolder[] { return this.app.vault.getAllLoadedFiles().filter((f): f is TFolder => f instanceof TFolder); }
	getItemText(f: TFolder): string { return f.path || '/'; }
	onChooseItem(f: TFolder): void { this.pick(f); }
}

/** One settings row. The same rows feed getSettingDefinitions() (Obsidian 1.13+) and display() (older). */
interface Row { name: string; desc?: string; visible?: () => boolean; build?: (st: Setting) => unknown }
interface Section { heading?: string; rows: Row[] }

class DocxwiseSettingTab extends PluginSettingTab {
	private buyGate: BuyGate | null = null;
	private consent: ConsentState | null = null;
	private keyDraft = '';
	/** Post-purchase line for this settings visit only. Not saved in data.json. */
	private paidHint = new PaidHintSession();
	/** Set when openProSettings runs; cleared once consent is in view, the region check settles, or the tab hides. */
	private pendingScrollToPro = false;
	constructor(app: App, private plugin: DocxwisePlugin) { super(app, plugin); }

	hide(): void { this.pendingScrollToPro = false; this.buyGate = null; this.consent = null; this.paidHint.clear(); }

	/** Scroll to Pro / consent after the tab is drawn. Region check can finish later; the callback below scrolls again. */
	scheduleScrollToPro(): void {
		this.pendingScrollToPro = true;
		const tick = (n: number) => {
			if (!this.pendingScrollToPro && n > 0) return;
			this.scrollToProSection();
			if (this.pendingScrollToPro && n < 25) window.setTimeout(() => tick(n + 1), 50);
		};
		if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(() => tick(0));
		else tick(0);
	}

	scrollToProSection(): boolean {
		const ok = scrollProSectionIntoView(this.containerEl);
		this.pendingScrollToPro = proScrollStillPending(proConsentIsShown(this.containerEl), this.buyGate?.current ?? null);
		return ok;
	}

	/** Re-render after a change that adds, removes or rewrites rows: update() on 1.13+, the legacy renderer before. */
	private refresh(): void {
		if (requireApiVersion('1.13.0')) this.update();
		else this.renderLegacy();
	}

	/** Same flow as Streakwise 0.2.1: status, Buy Pro (region-gated, consent first), device, key. */
	private proRows(): Row[] {
		const s = this.plugin.settings;
		const lic = this.plugin.license;
		const pro = lic.isPro();
		const rows: Row[] = [];
		rows.push({ name: 'Word template', desc: 'Pro. A .docx or .dotx in your vault. Its fonts, heading styles, colors, header, footer and language are used for every export.',
			build: (st) => { st.settingEl.addClass('dw-pro-anchor'); return st.addText((t) => {
				const set = async (v: string) => { s.templateFile = v.trim(); await this.plugin.saveSettings(); };
				t.setPlaceholder('Templates/report.dotx').setValue(s.templateFile).setDisabled(!pro).onChange(set);
				if (pro) new PathSuggest(this.app, t.inputEl, /\.(docx|dotx)$/i, (p) => void set(p));
			}); } });
		const status = pro ? `Pro is active. Works offline for ${lic.graceDaysLeft()} more day${lic.graceDaysLeft() === 1 ? '' : 's'}.`
			: lic.state.status === 'invalid' ? 'Pro is locked: this key isn\'t active.' : 'You\'re on the free version.';
		rows.push({ name: 'Status', desc: lic.state.message ? `${status} ${lic.state.message}` : status,
			// The region check starts when the tab is rendered (not when it is indexed for search), once per session.
			build: () => {
				const gate = this.buyGate ?? (this.buyGate = new BuyGate(obsidianHttpGetJson));
				void gate.ensure(() => {
					this.refresh();
					if (!this.pendingScrollToPro) return;
					if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(() => { this.scrollToProSection(); });
					else this.scrollToProSection();
				});
			} });

		const gateState = () => this.buyGate?.current ?? 'unknown';
		if (!pro) {
			rows.push({
				name: 'Free vs Pro',
				build: (st) => {
					renderComparisonTable(st.infoEl, {
						proTitle: 'Docxwise Pro (US$19 once)',
						freeItems: [
							'Single-note .docx export without Pandoc',
							'Editable LaTeX equations & BibTeX/CSL citations',
							'Callouts, embeds, tables & A4/Letter pages',
							'Desktop & mobile, works offline',
						],
						proItems: [
							'Export a folder or linked notes as one merged .docx',
							'Custom Word .docx style templates',
							'Built-in layout presets',
							'Table of Contents & running page headers',
						],
					});
				},
			});
		}
		const buyRows: Row[] = [
			{ name: REGION_CHECKING_NAME, visible: () => !pro && gateState() === 'unknown' },
			{ name: 'Docxwise Pro', desc: REGION_ERROR_DESC, visible: () => !pro && gateState() === 'error' },
			// Blocked region (Japan): no purchase option. The bundle sentence lives in this row, so it hides with it.
			{ name: 'Get Docxwise Pro', desc: getProBuyDescription(),
				visible: () => getProBuyRowVisible(pro, gateState()),
				build: (st) => {
					// 1.13+ can re-render a row in place (update()); its info element is kept, so drop an earlier block first.
					st.infoEl.querySelectorAll('.dw-consent-block').forEach((e) => e.remove());
					const openExternal = (u: string) => { window.open(u); };
					linkifyBundleSentence(st.descEl, openExternal);
					const consent = this.consent = new ConsentState();
					const { block } = buildConsentBlock(st.infoEl, consent, () => {
						const opened = openCheckoutIfConsented(consent, CHECKOUT_URL, (u) => {
							if (!CHECKOUT_READY) { new Notice('Docxwise Pro is not on sale yet.'); return; }
							openExternal(u);
						});
						// Below the Buy button, and only after checkout actually opened. Unchecked consent returns false.
						noteCheckoutOpened(st.infoEl, this.paidHint, opened);
						return opened;
					}, openExternal);
					const bundleRow = appendBundleButton(st.infoEl, openExternal);
					syncPaidHint(st.infoEl, this.paidHint);
					return () => { block.remove(); bundleRow.remove(); st.infoEl.querySelectorAll('.dw-paid-hint').forEach((e) => e.remove()); };
				} },
		];
		const keyFirst = !!lic.state.key;
		if (!keyFirst) rows.push(...buyRows);
		rows.push({ name: 'This device', desc: `Device code ${this.plugin.deviceCode}. In the Polar customer portal this device is listed as "${this.plugin.deviceLabel}".` });
		this.keyDraft = lic.state.key;
		rows.push({ name: 'License key',
			desc: (this.plugin.keyStore.kind === 'keychain' ? 'Kept in Obsidian Keychain, not in your vault. '
				: 'Your Obsidian version has no Keychain, so the key is kept in plain text in this plugin\'s data.json. Update Obsidian to 1.11.4 or later to keep it in Keychain. ')
				+ 'Sent only to Polar (api.polar.sh), at most once a day.',
			build: (st) => st
				.addText((t) => { t.inputEl.type = 'password'; t.setPlaceholder('License key').setValue(this.keyDraft).onChange((v) => { this.keyDraft = v.trim(); }); })
				.addButton((b) => b.setButtonText('Activate').setCta().onClick(async () => {
					if (!this.keyDraft) { new Notice('Paste your license key first.'); return; }
					b.setDisabled(true);
					try {
						await lic.activate(this.keyDraft, this.plugin.deviceLabel);
						if (lic.isPro()) new Notice('Docxwise Pro activated! All Pro features are now unlocked.');
						else new Notice(`Couldn't activate license key: ${lic.state.message || 'Please check the key and try again.'}`, 8000);
					} finally {
						b.setDisabled(false);
						this.refresh();
					}
				}))
				.addButton((b) => b.setButtonText('Remove').onClick(async () => { await lic.clear(); new Notice('License key removed.'); this.refresh(); })) });
		if (pro || lic.state.status === 'invalid' || (lic.state.key && lic.state.message)) {
			rows.push({
				name: 'License status',
				build: (st) => {
					renderLicenseFeedback(st.infoEl, {
						isPro: pro,
						status: lic.state.status,
						message: lic.state.message ?? '',
						graceDaysLeft: lic.graceDaysLeft(),
						hasKey: !!lic.state.key,
					});
				},
			});
		}
		if (keyFirst) rows.push(...buyRows);
		return rows;
	}

	private sections(): Section[] {
		const s = this.plugin.settings;
		const save = () => this.plugin.saveSettings();
		const general: Row[] = [
			{ name: 'Output folder', desc: 'Leave empty to save each .docx next to its note. Exports always stay inside your vault; an existing .docx with the same name is replaced.',
				build: (st) => st.addText((t) => {
					const set = async (v: string) => { s.outputFolder = v.trim(); await save(); };
					t.setPlaceholder('Exports').setValue(s.outputFolder).onChange(set);
					new PathSuggest(this.app, t.inputEl, 'folder', (p) => void set(p));
				}) },
			{ name: 'Page size', build: (st) => st.addDropdown((d) => d.addOptions({ A4: 'A4', Letter: 'US Letter' }).setValue(s.page).onChange(async (v) => { s.page = v as Settings['page']; await save(); })) },
			{ name: 'Note name as title', desc: 'Automatic adds the note name as a title only when the note does not start with a top-level heading.',
				build: (st) => st.addDropdown((d) => d.addOptions({ auto: 'Automatic', always: 'Always', never: 'Never' }).setValue(s.title).onChange(async (v) => { s.title = v as Settings['title']; await save(); })) },
			{ name: 'Page numbers', desc: 'Centered in the footer. A Word template\'s own footer replaces it.', build: (st) => st.addToggle((t) => t.setValue(s.pageNumbers).onChange(async (v) => { s.pageNumbers = v; await save(); })) },
			{ name: 'Open after export', desc: 'Open the .docx in your default app, for example Word, right after saving.', visible: () => Platform.isDesktopApp,
				build: (st) => st.addToggle((t) => t.setValue(s.openAfter).onChange(async (v) => { s.openAfter = v; await save(); })) },
			{ name: 'Formatting preset', desc: this.plugin.isPro() ? 'Academic, business report, or clean manuscript. A Word template still sets fonts when one is saved.' : 'Pro. Academic, business report, or clean manuscript. Free exports keep the default look.',
				build: (st) => st.addDropdown((d) => {
					for (const p of FORMAT_PRESETS) d.addOption(p.id, p.label);
					d.setValue(this.plugin.isPro() ? s.preset : 'default').setDisabled(!this.plugin.isPro()).onChange(async (v) => { s.preset = normalizePreset(v); await save(); });
				}) },
			{ name: 'Table of contents', desc: this.plugin.isPro() ? 'Headings 1 to 3, after the title. Word fills in page numbers when it opens the file.' : 'Pro. Headings 1 to 3, after the title.',
				build: (st) => st.addToggle((t) => t.setValue(this.plugin.isPro() && s.toc).setDisabled(!this.plugin.isPro()).onChange(async (v) => { s.toc = v; await save(); })) },
			{ name: 'Note title in the header', desc: this.plugin.isPro() ? 'The note title, or the merged document name, at the top of each page. A Word template\'s own header replaces it.' : 'Pro. The note title at the top of each page.',
				build: (st) => st.addToggle((t) => t.setValue(this.plugin.isPro() && s.header).setDisabled(!this.plugin.isPro()).onChange(async (v) => { s.header = v; await save(); })) },
		];
		const citations: Row[] = [
			{ name: 'Bibliography file', desc: 'A .bib or CSL JSON file in your vault, for example exported from Zotero. A note can override it with a "bibliography" property.',
				build: (st) => st.addText((t) => {
					const set = async (v: string) => { s.bibFile = v.trim(); await save(); };
					t.setPlaceholder('References/library.bib').setValue(s.bibFile).onChange(set);
					new PathSuggest(this.app, t.inputEl, /\.(bib|json)$/i, (p) => void set(p));
				}) },
			{ name: 'Citation style', build: (st) => st.addDropdown((d) => {
				for (const [k, v] of Object.entries(STYLES)) d.addOption(k, v.label);
				d.addOption('custom', 'Other (.csl file)…');
				d.setValue(s.style).onChange(async (v) => { s.style = v; await save(); this.refresh(); });
			}) },
			{ name: 'Style file', desc: 'Any CSL style from zotero.org/styles, saved in your vault.', visible: () => s.style === 'custom',
				build: (st) => st.addText((t) => {
					const set = async (v: string) => { s.customCsl = v.trim(); await save(); };
					t.setPlaceholder('References/nature.csl').setValue(s.customCsl).onChange(set);
					new PathSuggest(this.app, t.inputEl, /\.csl$/i, (p) => void set(p));
				}) },
			{ name: 'Reference list heading', desc: 'Leave empty to use the style default.',
				build: (st) => st.addText((t) => t.setPlaceholder(STYLES[s.style]?.refTitle ?? 'References').setValue(s.refTitle).onChange(async (v) => { s.refTitle = v; await save(); })) },
		];
		return [{ rows: general }, { heading: 'Citations', rows: citations }, { heading: 'Pro', rows: this.proRows() }];
	}

	private static fill(st: Setting, r: Row): void | (() => void) {
		st.setName(r.name);
		if (r.desc) st.setDesc(r.desc);
		// A builder may return a cleanup function (run before 1.13+ tears the row down); anything else is ignored.
		const cleanup = r.build?.(st);
		return typeof cleanup === 'function' ? cleanup as () => void : undefined;
	}

	/** Obsidian 1.13+: declarative settings, also indexed by the settings search. */
	getSettingDefinitions(): SettingDefinitionItem[] {
		return this.sections().map((sec): SettingDefinitionGroup => ({
			type: 'group',
			heading: sec.heading,
			items: sec.rows.map((r) => ({ name: r.name, desc: r.desc, visible: r.visible, render: (st: Setting) => DocxwiseSettingTab.fill(st, r) })),
		}));
	}

	/** Obsidian 1.5–1.12 only (minAppVersion 1.5.0). 1.13+ renders getSettingDefinitions() and never calls this. */
	display(): void { this.renderLegacy(); }

	private renderLegacy(): void {
		const { containerEl: el } = this;
		el.empty();
		for (const sec of this.sections()) {
			if (sec.heading) {
				const heading = new Setting(el).setName(sec.heading).setHeading();
				if (sec.heading === 'Pro') heading.settingEl.addClass('dw-pro-section');
			}
			for (const r of sec.rows) if (!r.visible || r.visible()) DocxwiseSettingTab.fill(new Setting(el), r);
		}
	}
}
