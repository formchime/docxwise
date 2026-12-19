/** Visible captions and code-block language names for the exported document. */

const SIZE_ONLY = /^\d+(?:x\d+)?$/;
const ALT_WITH_SIZE = /^(.*?)\|(\d+(?:x\d+)?)$/;

const LANG_LABELS: Record<string, string> = {
	js: 'JavaScript', javascript: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript',
	py: 'Python', python: 'Python', rb: 'Ruby', sh: 'Bash', bash: 'Bash', zsh: 'Bash',
	json: 'JSON', yaml: 'YAML', yml: 'YAML', xml: 'XML', html: 'HTML', css: 'CSS',
	sql: 'SQL', java: 'Java', c: 'C', cpp: 'C++', 'c++': 'C++', cs: 'C#', csharp: 'C#',
	go: 'Go', rust: 'Rust', r: 'R', latex: 'LaTeX', tex: 'LaTeX', md: 'Markdown', markdown: 'Markdown',
};

/** Markdown `![alt](src)` or `![alt|300](src)`: size is not a caption. */
export function splitImageAlt(alt: string): { caption: string; size: string | null } {
	const raw = alt.trim();
	const sized = ALT_WITH_SIZE.exec(raw);
	if (sized) return { caption: sized[1].trim(), size: sized[2] };
	if (SIZE_ONLY.test(raw)) return { caption: '', size: raw };
	return { caption: raw, size: null };
}

/** Wikilink embed alias: `300` / `300x200` is a size; any other alias is a caption. */
export function embedCaption(alias: string | undefined): { caption: string; size: string | undefined } {
	if (!alias) return { caption: '', size: undefined };
	const split = splitImageAlt(alias);
	return { caption: split.caption, size: split.size ?? undefined };
}

/** Fence language shown above a code block. Math, Mermaid and Dataview stay unlabeled. */
export function codeLanguageLabel(lang: string): string | null {
	const raw = lang.trim();
	if (!raw) return null;
	const l = raw.toLowerCase();
	if (l === 'math' || l === 'mermaid' || l === 'dataview' || l === 'dataviewjs') return null;
	return LANG_LABELS[l] ?? raw;
}
