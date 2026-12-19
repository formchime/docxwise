// New 0.2.0 features: filenames, captions, code labels, presets, TOC, header, and Pro gating.
import * as fs from 'fs';
import * as path from 'path';
import JSZip from 'jszip';
import { Converter, VaultHost } from '../src/core/convert';
import { sanitizeDocxFilename } from '../src/core/filename';
import { codeLanguageLabel, embedCaption, splitImageAlt } from '../src/core/labels';
import { activeLayout, normalizePreset, pageMetrics, presetLayout } from '../src/core/presets';

let fails = 0;
const ok = (c: boolean, name: string) => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); if (!c) fails++; };

ok(sanitizeDocxFilename('Meeting notes') === 'Meeting notes', 'plain name stays');
ok(sanitizeDocxFilename('Q1: results?') === 'Q1- results-', 'Windows-illegal characters become hyphens');
ok(sanitizeDocxFilename('  spaced   name  ') === 'spaced name', 'runs of spaces collapse');
ok(sanitizeDocxFilename('trail.') === 'trail', 'trailing dots are stripped');
ok(sanitizeDocxFilename('CON') === 'CON-note', 'Windows reserved stem is suffixed');
ok(sanitizeDocxFilename('...') === 'Export', 'empty after strip becomes Export');
ok(sanitizeDocxFilename('a/b\\c') === 'a-b-c', 'path separators cannot escape the folder');
ok(sanitizeDocxFilename('note\u0001name') === 'note-name', 'control characters become hyphens');
ok(!/[<>:"/\\|?*]/.test(sanitizeDocxFilename('bad<>:"/\\|?*name')), 'sanitized name has no illegal characters');

ok(splitImageAlt('A photo|300').caption === 'A photo' && splitImageAlt('A photo|300').size === '300', 'markdown alt with size');
ok(splitImageAlt('300').caption === '' && splitImageAlt('300').size === '300', 'size-only alt is not a caption');
ok(splitImageAlt('Figure 1. Results').caption === 'Figure 1. Results' && splitImageAlt('Figure 1. Results').size === null, 'plain alt is a caption');
ok(embedCaption('400').caption === '' && embedCaption('400').size === '400', 'embed size alias is not a caption');
ok(embedCaption('Chart of trials').caption === 'Chart of trials', 'embed text alias is a caption');
ok(embedCaption(undefined).caption === '', 'embed without alias has no caption');

ok(codeLanguageLabel('python') === 'Python', 'python label');
ok(codeLanguageLabel('ts') === 'TypeScript', 'ts alias');
ok(codeLanguageLabel('c++') === 'C++', 'c++ label');
ok(codeLanguageLabel('') === null, 'plain fence has no label');
ok(codeLanguageLabel('mermaid') === null && codeLanguageLabel('dataview') === null && codeLanguageLabel('math') === null, 'special fences stay unlabeled');
ok(codeLanguageLabel('brainfuck') === 'brainfuck', 'unknown language keeps the fence name');

ok(normalizePreset('academic') === 'academic' && normalizePreset('nope') === 'default', 'unknown preset falls back to default');
ok(presetLayout('default').font === 'Calibri' && presetLayout('default').margin === 1440, 'default look is unchanged');
ok(presetLayout('academic').font === 'Times New Roman' && presetLayout('academic').bodyLine === 360, 'academic uses Times and 1.5 spacing');
ok(presetLayout('business').headingColor === '1E3A8A', 'business report uses navy headings');
ok(presetLayout('manuscript').font === 'Georgia' && presetLayout('manuscript').margin === 1800, 'manuscript uses Georgia and wider margins');
ok(pageMetrics('A4', 1440).contentTwip === 9026 && pageMetrics('Letter', 1440).contentTwip === 9360, 'default content width matches the previous layout');
ok(pageMetrics('A4', 1800).contentTwip === 8306, 'manuscript margins shrink the content width');

ok(activeLayout(false, 'academic', true, true).preset === 'default' && !activeLayout(false, 'academic', true, true).toc && !activeLayout(false, 'academic', true, true).header, 'free export ignores Pro layout settings');
ok(activeLayout(true, 'business', true, true).preset === 'business' && activeLayout(true, 'business', true, true).toc && activeLayout(true, 'business', true, true).header, 'Pro export keeps the chosen layout');

const vault = path.resolve(__dirname, '../test-vault');
const host: VaultHost = {
	async readText(p) { try { return fs.readFileSync(path.join(vault, p), 'utf8'); } catch { return null; } },
	async readBinary(p) { try { const b = fs.readFileSync(path.join(vault, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } catch { return null; } },
	resolve(link, from) {
		const withExt = /\.\w+$/.test(link) ? link : `${link}.md`;
		const rel = path.normalize(path.join(path.dirname(from), withExt));
		if (fs.existsSync(path.join(vault, rel))) return rel;
		const base = path.basename(withExt);
		const hits: string[] = [];
		const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : hits.push(path.relative(vault, p)); } };
		walk(vault);
		return hits.find((f) => f === withExt) ?? hits.find((f) => path.basename(f) === base) ?? null;
	},
};

async function xmlOf(data: Uint8Array, part: string): Promise<string> {
	const zip = await JSZip.loadAsync(data);
	return (await zip.file(part)?.async('string')) ?? '';
}

(async () => {
	const note = [
		'# Layout sample',
		'',
		'## Methods',
		'',
		'![Figure 1. Sample photo|300](../attachments/photo%20sample.jpg)',
		'',
		'![[chart.png]]',
		'',
		'![[chart.png|Results chart]]',
		'',
		'```python',
		'print(1)',
		'```',
		'',
		'```',
		'plain',
		'```',
		'',
		'| A | B |',
		'|---|---|',
		'| 1 | 2 |',
	].join('\n');

	const free = new Converter(host, { page: 'A4', breaks: true, title: 'auto', pageNumbers: true, wikilinks: 'text' });
	const freeOut = await free.convert(note, 'Notes/Images and Code.md', 'Layout sample');
	const freeDoc = await xmlOf(freeOut.data, 'word/document.xml');
	const freeStyles = await xmlOf(freeOut.data, 'word/styles.xml');
	ok(freeDoc.includes('Figure 1. Sample photo'), 'free export writes a visible figure caption');
	ok(freeDoc.includes('Results chart'), 'embed alias becomes a caption');
	ok(!/>chart\.png</.test(freeDoc), 'embed without alias does not invent a caption from the file name');
	ok(freeDoc.includes('Python'), 'code block shows its language');
	ok(freeStyles.includes('Calibri') && !freeStyles.includes('Times New Roman'), 'free export keeps the default Calibri look');
	ok(!(await xmlOf(freeOut.data, 'word/header1.xml')), 'free export has no running header');
	ok(!freeDoc.includes('TOCHeading') && !/w:docPartGallery[^>]*Table of Contents/.test(freeDoc) && !freeDoc.includes('w:sdt'), 'free export has no table of contents');

	const pro = new Converter(host, {
		page: 'A4', breaks: true, title: 'auto', pageNumbers: true, wikilinks: 'text',
		preset: 'academic', toc: true, header: true, headerTitle: 'Layout sample',
	});
	const proOut = await pro.convert(note, 'Notes/Images and Code.md', 'Layout sample');
	const proDoc = await xmlOf(proOut.data, 'word/document.xml');
	const proStyles = await xmlOf(proOut.data, 'word/styles.xml');
	const header = await xmlOf(proOut.data, 'word/header1.xml');
	const settings = await xmlOf(proOut.data, 'word/settings.xml');
	ok(proStyles.includes('Times New Roman'), 'academic preset sets Times New Roman');
	ok(proDoc.includes('Contents') && (proDoc.includes('TOC') || proDoc.includes('w:sdt') || /instrText[^>]*>[^<]*TOC/.test(proDoc)), 'Pro TOC is written into the document');
	ok(header.includes('Layout sample'), 'Pro header carries the note title');
	ok(/updateFields/.test(settings), 'TOC asks Word to update fields');

	const biz = new Converter(host, { page: 'Letter', breaks: true, title: 'never', pageNumbers: false, wikilinks: 'text', preset: 'business' });
	const bizOut = await biz.convert('# Report\n\nBody.', 'Notes/Methods.md', 'Report');
	ok((await xmlOf(bizOut.data, 'word/styles.xml')).includes('1E3A8A'), 'business preset colours headings navy');

	const ms = new Converter(host, { page: 'A4', breaks: true, title: 'never', pageNumbers: true, wikilinks: 'text', preset: 'manuscript' });
	const msOut = await ms.convert('# Draft\n\nBody.', 'Notes/Methods.md', 'Draft');
	const msDoc = await xmlOf(msOut.data, 'word/document.xml');
	ok((await xmlOf(msOut.data, 'word/styles.xml')).includes('Georgia'), 'manuscript preset uses Georgia');
	ok(/w:left="1800"/.test(msDoc) && /w:right="1800"/.test(msDoc), 'manuscript preset uses wider margins');

	const outDir = path.resolve(__dirname, '../out');
	fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(path.join(outDir, 'features-free.docx'), freeOut.data);
	fs.writeFileSync(path.join(outDir, 'features-pro.docx'), proOut.data);

	if (fails) { console.error(`${fails} failed`); process.exit(1); }
	console.log('features: all passed');
})().catch((e) => { console.error(e); process.exit(1); });
