/**
 * Page palette. The studio's own colours live in layout.css; while the reel is in view the page
 * takes the palette of the work in the middle (Reel.svelte). The colour tokens are registered with
 * @property, so the switch blends over 700 ms (instantly with reduced motion).
 */
export type Theme = {
	hall: string;
	seat: string;
	line: string;
	screen: string;
	dim: string;
	visit: string;
	visitFill: string;
	visitHover: string;
	onVisit: string;
	/** Light page: native controls and scrollbars switch to light. */
	light?: boolean;
};

const tokens: Record<Exclude<keyof Theme, 'light'>, string> = {
	hall: '--color-hall',
	seat: '--color-seat',
	line: '--color-line',
	screen: '--color-screen',
	dim: '--color-dim',
	visit: '--color-visit',
	visitFill: '--color-visit-fill',
	visitHover: '--color-visit-hover',
	onVisit: '--color-on-visit'
};

const STUDIO_HALL = '#16121f';
let applied: Theme | null = null;

/** Put a work's palette on the page, or `null` for the studio's own. */
export function applyTheme(theme: Theme | null) {
	if (theme === applied || typeof document === 'undefined') return;
	applied = theme;
	const root = document.documentElement.style;
	for (const [key, prop] of Object.entries(tokens) as [keyof typeof tokens, string][]) {
		if (theme) root.setProperty(prop, theme[key]);
		else root.removeProperty(prop);
	}
	root.colorScheme = theme?.light ? 'light' : '';
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute('content', theme?.hall ?? STUDIO_HALL);
}
