/**
 * Export options dialog. The free "Export this note" action is the same single-note export
 * as the ribbon. Pro rows explain the template and merge benefits. Buy Pro is drawn only
 * after the region check allows it, and only after the terms checkbox, then it opens CHECKOUT_URL.
 * Opening this dialog while Pro is off runs that region check. Exporting a note does not.
 */
import { App, Modal, Notice } from 'obsidian';
import { EXPORT_MODAL_TITLE, exportChoices, exportModalIntro, exportSettingsLabel, purchasePanel, purchasePanelText, renderExportChoices, renderExportInfoLinks, type ExportChoice } from './exportChoices';
import { BuyGate } from './license/buyGate';
import { CHECKOUT_READY, CHECKOUT_URL } from './license/checkout';
import { ConsentState, openCheckoutIfConsented } from './license/consent';
import { buildConsentBlock } from './license/consentUi';
import { obsidianHttpGetJson } from './license/obsidianHttp';

export interface ExportModalHost {
	isPro: boolean;
	hasNote: boolean;
	linkedNotes: number;
	templateSaved: boolean;
	/** Shown above the intro when a locked Pro command opened the dialog. */
	lead?: string;
	exportSingle: () => void;
	exportLinked: () => void;
	pickFolder: () => void;
	openPro: () => void;
	openUrl: (url: string) => void;
}

export class ExportOptionsModal extends Modal {
	private alive = true;

	constructor(app: App, private readonly host: ExportModalHost) { super(app); }

	onOpen(): void {
		this.titleEl.setText(EXPORT_MODAL_TITLE);
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('dw-export-modal');
		if (this.host.lead) contentEl.createDiv({ cls: 'dw-export-intro', text: this.host.lead });
		contentEl.createDiv({ cls: 'dw-export-intro', text: exportModalIntro() });
		const choices = exportChoices(this.host);
		renderExportChoices(contentEl, choices, (choice) => { this.act(choice); });
		renderExportInfoLinks(contentEl, (url) => { this.host.openUrl(url); });
		const settingsLabel = exportSettingsLabel(this.host.isPro);
		if (settingsLabel) {
			const row = contentEl.createDiv({ cls: 'dw-notice-actions' });
			row.createEl('button', { text: settingsLabel, attr: { type: 'button' } }).addEventListener('click', () => {
				this.close();
				this.host.openPro();
			});
		}
		if (!this.host.isPro) this.mountPurchase(contentEl.createDiv({ cls: 'dw-purchase-slot' }));
	}

	onClose(): void {
		this.alive = false;
		this.contentEl.empty();
	}

	/** Free export always runs. Pro actions run only when this dialog was opened with Pro on. */
	private act(choice: ExportChoice): void {
		this.close();
		if (choice.action === 'export-single') { this.host.exportSingle(); return; }
		if (!this.host.isPro || choice.action === 'open-pro') { this.host.openPro(); return; }
		if (choice.action === 'export-linked') { this.host.exportLinked(); return; }
		if (choice.action === 'pick-folder') this.host.pickFolder();
	}

	private mountPurchase(slot: HTMLElement): void {
		const gate = new BuyGate(obsidianHttpGetJson);
		const paint = () => {
			if (!this.alive) return;
			slot.empty();
			const panel = purchasePanel(false, gate.current);
			const text = purchasePanelText(panel);
			if (text) { slot.createDiv({ cls: 'dw-export-intro', text }); return; }
			if (panel !== 'buy') return;
			const consent = new ConsentState();
			buildConsentBlock(slot, consent, () => {
				let openedWindow = false;
				const opened = openCheckoutIfConsented(consent, CHECKOUT_URL, (url) => {
					if (!CHECKOUT_READY) { new Notice('Docxwise Pro is not on sale yet.'); return; }
					window.open(url);
					openedWindow = true;
				});
				if (openedWindow) this.close();
				return opened;
			}, (url) => { window.open(url); });
		};
		paint();
		void gate.ensure(() => { paint(); });
	}
}
