// Command palette and Pro notice (no network, no Obsidian).
import {
	OPEN_PRO_SETTINGS_LABEL,
	UPGRADE_COMMAND_ID,
	UPGRADE_COMMAND_NAME,
	ProNoticeSession,
	findProScrollTarget,
	openPluginSettings,
	proNoticeMessage,
	proScrollStillPending,
	runUpgradeCommand,
	scrollProSectionIntoView,
	upgradeCommandShown,
} from '../src/proEntry';

let fails = 0;
const ok = (c: boolean, name: string) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); if (!c) fails++; };

class El {
	cls: string[] = [];
	hidden = false;
	style: { display?: string } = {};
	children: El[] = [];
	parentElement: El | null = null;
	didScrollIntoView = false;
	constructor(cls?: string) { if (cls) this.cls = cls.split(' '); }
	add(cls: string): El {
		const n = new El(cls);
		n.parentElement = this;
		this.children.push(n);
		return n;
	}
	querySelector(sel: string): El | null {
		const want = sel.startsWith('.') ? sel.slice(1) : sel;
		const walk = (n: El): El | null => {
			if (n.cls.includes(want)) return n;
			for (const c of n.children) { const f = walk(c); if (f) return f; }
			return null;
		};
		for (const c of this.children) { const f = walk(c); if (f) return f; }
		return null;
	}
	scrollIntoView(): void { this.didScrollIntoView = true; }
}

ok(UPGRADE_COMMAND_ID === 'upgrade-or-enter-license', 'command id');
ok(!/docxwise|obsidian/i.test(UPGRADE_COMMAND_ID), 'command id has no plugin id and no "obsidian"');
ok(UPGRADE_COMMAND_NAME === 'Upgrade to Pro or enter license key', 'command name');
ok(OPEN_PRO_SETTINGS_LABEL === 'Open Pro settings', 'notice button label');

ok(upgradeCommandShown(false, true), 'visible when not Pro and checkout is ready');
ok(!upgradeCommandShown(true, true), 'hidden when Pro is on');
ok(!upgradeCommandShown(false, false), 'hidden when this build cannot check out');
ok(!upgradeCommandShown(true, false), 'hidden when Pro is on and checkout is off');

let opened = 0;
ok(runUpgradeCommand(true, false, true, () => { opened++; }) && opened === 0, 'palette check does not open settings');
ok(runUpgradeCommand(false, false, true, () => { opened++; }) && opened === 1, 'running the command opens settings');
ok(!runUpgradeCommand(false, true, true, () => { opened++; }) && opened === 1, 'Pro: command hidden, settings stay closed');
ok(!runUpgradeCommand(false, false, false, () => { opened++; }) && opened === 1, 'no checkout: command hidden, settings stay closed');

const order: string[] = [];
const setting = {
	open() { order.push('open'); },
	openTabById(id: string) { order.push(`tab:${id}`); },
};
ok(openPluginSettings(setting, 'docxwise') && order.join(',') === 'open,tab:docxwise', 'opens the settings window, then this plugin tab');
ok(!openPluginSettings(undefined, 'docxwise'), 'missing settings host does nothing');

const session = new ProNoticeSession();
ok(session.claim('Merging notes') && !session.claim('Merging notes'), 'same feature, same session, one notice');
ok(session.claim('Other'), 'a different feature can still notify once');
ok(proNoticeMessage('Merging notes') === 'Merging notes is part of Docxwise Pro (US$19 once). To buy it or enter your license key, open Settings → Docxwise.', 'notice text is unchanged');

const root = new El();
const heading = root.add('dw-pro-section');
const anchor = root.add('dw-pro-anchor');
const buy = root.add('setting-item');
const consent = buy.add('dw-consent-block');
ok(findProScrollTarget(root) === consent && scrollProSectionIntoView(root) && consent.didScrollIntoView, 'scroll prefers the visible consent block');
ok(!heading.didScrollIntoView && !anchor.didScrollIntoView, 'heading and anchor stay put when consent is shown');

consent.hidden = true;
heading.didScrollIntoView = false;
ok(findProScrollTarget(root) === heading && scrollProSectionIntoView(root) && heading.didScrollIntoView, 'hidden consent falls back to the Pro heading');

heading.hidden = true;
ok(findProScrollTarget(root) === anchor, 'without a heading, scroll to the first Pro row');
ok(!scrollProSectionIntoView(new El()), 'nothing to scroll to');

ok(proScrollStillPending(false, null) && proScrollStillPending(false, 'unknown'), 'keep trying before the region check settles');
ok(!proScrollStillPending(true, 'unknown'), 'stop once consent is shown');
ok(!proScrollStillPending(false, 'show') && !proScrollStillPending(false, 'hide') && !proScrollStillPending(false, 'error'), 'stop once the region check has settled');

console.log(fails ? `${fails} FAILED` : 'all pro entry tests passed');
process.exit(fails ? 1 : 0);
