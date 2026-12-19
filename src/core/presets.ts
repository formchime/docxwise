/**
 * Built-in Word looks. `default` is the free export (unchanged Calibri layout).
 * Academic, Business report and Clean manuscript are Pro: they change fonts,
 * heading colour, spacing and margins. A Pro Word template still wins for fonts
 * and page setup when one is applied.
 */

export type FormatPreset = 'default' | 'academic' | 'business' | 'manuscript';

export const FORMAT_PRESETS: { id: FormatPreset; label: string }[] = [
	{ id: 'default', label: 'Default' },
	{ id: 'academic', label: 'Academic' },
	{ id: 'business', label: 'Business report' },
	{ id: 'manuscript', label: 'Clean manuscript' },
];

export interface PresetLayout {
	id: FormatPreset;
	font: string;
	bodySize: number;
	bodyAfter: number;
	bodyLine: number;
	titleSize: number;
	headingColor: string;
	heading2Color: string;
	margin: number;
}

const LAYOUTS: Record<FormatPreset, PresetLayout> = {
	default: { id: 'default', font: 'Calibri', bodySize: 22, bodyAfter: 140, bodyLine: 276, titleSize: 48, headingColor: '111827', heading2Color: '111827', margin: 1440 },
	academic: { id: 'academic', font: 'Times New Roman', bodySize: 24, bodyAfter: 200, bodyLine: 360, titleSize: 48, headingColor: '111827', heading2Color: '111827', margin: 1440 },
	business: { id: 'business', font: 'Calibri', bodySize: 22, bodyAfter: 120, bodyLine: 276, titleSize: 44, headingColor: '1E3A8A', heading2Color: '1E40AF', margin: 1440 },
	manuscript: { id: 'manuscript', font: 'Georgia', bodySize: 24, bodyAfter: 200, bodyLine: 360, titleSize: 48, headingColor: '1F2937', heading2Color: '1F2937', margin: 1800 },
};

export function normalizePreset(value: unknown): FormatPreset {
	return value === 'academic' || value === 'business' || value === 'manuscript' ? value : 'default';
}

export function presetLayout(id: unknown): PresetLayout {
	return LAYOUTS[normalizePreset(id)];
}

/** Free exports always use the default look, with TOC and header off. */
export function activeLayout(isPro: boolean, preset: unknown, toc: boolean, header: boolean): { preset: FormatPreset; toc: boolean; header: boolean } {
	if (!isPro) return { preset: 'default', toc: false, header: false };
	return { preset: normalizePreset(preset), toc: !!toc, header: !!header };
}

export function pageMetrics(page: 'A4' | 'Letter', margin: number): { width: number; height: number; contentTwip: number; contentPx: number } {
	const width = page === 'A4' ? 11906 : 12240;
	const height = page === 'A4' ? 16838 : 15840;
	const contentTwip = width - margin * 2;
	return { width, height, contentTwip, contentPx: Math.round(contentTwip / 1440 * 96) };
}
