/**
 * Size of the visitor's window without the scrollbar. Work shots are drawn at exactly this size,
 * so a card is a true miniature of the window and the projector only has to scale it up.
 */
export const viewport = $state({ w: 0, h: 0 });

let started = false;

export function trackViewport() {
	if (started || typeof window === 'undefined') return;
	started = true;
	const update = () => {
		viewport.w = document.documentElement.clientWidth;
		viewport.h = window.innerHeight;
	};
	update();
	window.addEventListener('resize', update, { passive: true });
}

export const reducedMotion = () =>
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
