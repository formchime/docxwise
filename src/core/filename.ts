/**
 * Safe .docx file names for vault writes on Windows, macOS, Linux, iOS and Android.
 * Obsidian already blocks most illegal note-name characters, but a title property,
 * a folder name, or a synced vault can still contain them.
 */

const ILLEGAL = /[<>:"/\\|?*]/g;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const MAX_STEM = 120;

function stripControls(name: string): string {
	let out = '';
	for (const ch of name) out += ch.charCodeAt(0) < 32 ? '-' : ch;
	return out;
}

/** Stem only (no `.docx`). Empty or fully stripped names become `Export`. */
export function sanitizeDocxFilename(name: string): string {
	let s = stripControls(name).replace(ILLEGAL, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/g, '');
	if (!s || s === '.' || s === '..') s = 'Export';
	if (RESERVED.test(s)) s = `${s}-note`;
	if (s.length > MAX_STEM) s = s.slice(0, MAX_STEM).replace(/[. ]+$/g, '') || 'Export';
	return s;
}
