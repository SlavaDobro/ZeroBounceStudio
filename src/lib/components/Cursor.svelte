<!--
	The site's own pointer, in the colours of the current theme (--color-visit), for mouse users only.
	A dot by default, a ring over links and buttons, and over the reel the dot plus the
	«Открыть сайт» label. Touch and pen keep the system pointer; so does a page without JS.
	Position is written straight to style.transform: no lag behind the hand.
-->
<script lang="ts">
	import { onMount } from 'svelte';

	let el = $state<HTMLElement>();
	let active = $state(false);

	onMount(() => {
		const fine = matchMedia('(hover: hover) and (pointer: fine)');
		if (!fine.matches || !el) return;
		const node = el;
		active = true;
		document.documentElement.classList.add('own-cursor');

		const set = (mode: string) => {
			if (node.dataset.mode !== mode) node.dataset.mode = mode;
		};
		const modeFor = (target: EventTarget | null) => {
			const t = target instanceof Element ? target : null;
			if (!t || t.closest('.projector')) return 'hidden';
			const reel = t.closest('.reel');
			if (reel) return reel.classList.contains('dragging') ? 'drag' : 'reel';
			if (t.closest('a, button, [role="button"], label, [data-cursor="ring"]')) return 'link';
			return 'dot';
		};
		const move = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return set('hidden');
			node.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
			set(modeFor(e.target));
		};
		const press = (e: PointerEvent) => {
			if (e.pointerType === 'mouse') node.classList.toggle('pressed', e.type === 'pointerdown');
			if (e.type === 'pointerup') requestAnimationFrame(() => set(modeFor(e.target)));
		};
		const leave = () => set('hidden');

		addEventListener('pointermove', move, { passive: true });
		addEventListener('pointerdown', press, { passive: true });
		addEventListener('pointerup', press, { passive: true });
		document.documentElement.addEventListener('pointerleave', leave);
		return () => {
			removeEventListener('pointermove', move);
			removeEventListener('pointerdown', press);
			removeEventListener('pointerup', press);
			document.documentElement.removeEventListener('pointerleave', leave);
			document.documentElement.classList.remove('own-cursor');
		};
	});
</script>

<div class="cursor" class:active bind:this={el} data-mode="hidden" aria-hidden="true">
	<span class="mark"></span>
	<span class="label">Открыть сайт</span>
</div>

<style>
	:global(html.own-cursor),
	:global(html.own-cursor *) {
		cursor: none !important;
	}

	.cursor {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 200;
		display: none;
		pointer-events: none;
	}
	.cursor.active {
		display: block;
	}
	/* One 36px circle, scaled: a 10px dot by default, full size as a ring over controls. */
	.mark {
		position: absolute;
		top: -18px;
		left: -18px;
		width: 36px;
		height: 36px;
		border: 1.5px solid var(--color-visit);
		border-radius: 50%;
		background: var(--color-visit);
		scale: 0.28;
	}
	.label {
		position: absolute;
		top: -1.2rem;
		left: 0.9rem;
		padding: 0.45rem 0.9rem;
		border-radius: 999px;
		background: var(--color-visit-fill);
		color: var(--color-on-visit);
		font-size: var(--text-sm);
		font-weight: 500;
		white-space: nowrap;
		/* Keeps the label apart from a panel of the same colour. */
		box-shadow:
			0 0 0 1px oklch(0 0 0 / 0.12),
			0 4px 14px oklch(0 0 0 / 0.28);
		opacity: 0;
	}

	.cursor:global([data-mode='hidden']) .mark {
		opacity: 0;
	}
	.cursor:global([data-mode='link']) .mark {
		background: transparent;
		scale: 1;
	}
	.cursor:global([data-mode='drag']) .mark {
		scale: 0.5;
	}
	.cursor:global(.pressed) .mark {
		scale: 0.22;
	}
	.cursor:global(.pressed[data-mode='link']) .mark {
		scale: 0.8;
	}
	.cursor:global([data-mode='reel']) .label {
		opacity: 1;
	}

	@media (prefers-reduced-motion: no-preference) {
		.mark {
			transition:
				scale 200ms cubic-bezier(0.2, 0, 0, 1),
				background-color 150ms ease-out,
				opacity 150ms ease-out;
		}
		.label {
			transition: opacity 150ms ease-out;
		}
	}
</style>
