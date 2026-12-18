<!--
	The transition from a work's card to its site.
	launch(): the hall goes dark, the device's screen on the panel grows to the whole window and becomes
	the first screen of the site, then the browser opens the site.
	land(): coming back with «Назад», the window shrinks back into the device's screen.
	Two pictures ride in the frame: `start` is the desktop screenshot exactly as the panel shows it
	(the same cover-and-top rule as art/compose.py), `full` is the first screen for this window
	(on a phone, the phone screenshot). `full` fades in while the screen grows.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import type { Work } from '#lib/content/works.ts';
	import Shot from './Shot.svelte';
	import { viewport, reducedMotion } from '#lib/viewport.svelte.ts';

	/** Called once the overlay covers the window (the page under it may be shown again). */
	let { onshown }: { onshown?: () => void } = $props();

	const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
	const KEY = 'zbs:launched';

	let work = $state<Work | null>(null);
	let slow = $state(false);
	let root = $state<HTMLDivElement>();
	let dim = $state<HTMLDivElement>();
	let layer = $state<HTMLDivElement>();
	let frame = $state<HTMLDivElement>();
	let full = $state<HTMLDivElement>();
	/** Where the panel's screen sits inside the window-sized frame. */
	let box = $state({ left: 0, width: 0, height: 0 });
	/** Pose before the animations take over: on launch the overlay is born on the panel's screen. */
	let pose = $state<{ clip: string; transform: string } | null>(null);
	let busy = false;

	/** Where the card's screen is and how the window-sized shot maps onto it. */
	function geometry(el: HTMLElement) {
		const r = el.getBoundingClientRect();
		const vw = viewport.w;
		const vh = viewport.h;
		const s = Math.max(r.width / vw, r.height / vh);
		const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
		box = { left: (vw - r.width / s) / 2, width: r.width / s, height: r.height / s };
		return {
			clip: `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px round ${radius}px)`,
			transform: `translate(${r.left + (r.width - vw * s) / 2}px, ${r.top}px) scale(${s})`
		};
	}
	const FULL = {
		clip: 'inset(0px 0px 0px 0px round 0px)',
		transform: 'translate(0px, 0px) scale(1)'
	};

	async function show(w: Work) {
		work = w;
		await tick();
		const img = frame?.querySelector('img');
		// Wait for the photo (already cached by the card) so the first frame is not empty.
		if (img) await Promise.race([img.decode().catch(() => {}), wait(250)]);
	}
	const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
	/** An animation's end, or its planned end if the browser does not draw (hidden tab). */
	const done = (a: Animation, ms: number) => Promise.race([a.finished, wait(ms + 250)]);
	const isMobile = () => viewport.w < 768;

	/** Grow the card's screen to the window, then open the site. */
	export async function launch(w: Work, from: HTMLElement, href: string) {
		if (busy) return;
		busy = true;
		const g = geometry(from);
		pose = g;
		await show(w);
		if (!root || !dim || !layer || !frame || !full) return void (busy = false);
		sessionStorage.setItem(KEY, w.slug);

		if (reducedMotion()) {
			await done(
				root.animate({ opacity: [0, 1] }, { duration: 220, easing: 'ease-out', fill: 'both' }),
				220
			);
		} else {
			const duration = isMobile() ? 820 : 760;
			const timing = { duration, delay: 90, easing: EASE, fill: 'both' } as const;
			dim.animate({ opacity: [0, 1] }, { duration: 320, easing: 'ease-out', fill: 'both' });
			full.animate(
				{ opacity: [0, 1] },
				{ duration: duration * 0.45, delay: 90 + duration * 0.3, easing: 'ease-out', fill: 'both' }
			);
			layer.animate({ clipPath: [g.clip, FULL.clip] }, timing);
			await done(
				frame.animate({ transform: [g.transform, FULL.transform] }, timing),
				duration + 90
			);
		}
		// If the site takes a while to answer, say what is happening…
		const t = setTimeout(() => (slow = true), 700);
		// …but not when «Назад» brings this page back from the browser's cache.
		addEventListener('pagehide', () => (clearTimeout(t), (slow = false)), { once: true });
		location.assign(href);
	}

	/** The page under the overlay stops moving (the browser restores the scroll position on «Назад»). */
	async function scrollSettled() {
		const frameWait = () => new Promise((r) => requestAnimationFrame(r));
		let last = -1;
		let still = 0;
		for (let i = 0; i < 30 && still < 3; i++) {
			await Promise.race([frameWait(), wait(50)]);
			still = window.scrollY === last ? still + 1 : 0;
			last = window.scrollY;
		}
	}

	let landing = 0;

	/**
	 * Back from a site: cover the window with the site's first screen, let the page settle under it,
	 * then shrink into the card that `target()` returns (it may scroll the card into view).
	 */
	export async function land(w: Work, target: () => HTMLElement | undefined) {
		const id = ++landing;
		busy = true;
		slow = false;
		root?.getAnimations({ subtree: true }).forEach((a) => a.cancel());
		sessionStorage.removeItem(KEY);
		pose = null;
		try {
			await show(w);
			onshown?.();
			await scrollSettled();
			const to = target();
			if (id !== landing || !to || !root || !dim || !layer || !frame || !full) return;

			if (reducedMotion()) {
				await done(
					root.animate({ opacity: [1, 0] }, { duration: 200, easing: 'ease-out', fill: 'both' }),
					200
				);
			} else {
				const g = geometry(to);
				const timing = { duration: 560, easing: EASE, fill: 'both' } as const;
				full.animate(
					{ opacity: [1, 0] },
					{ duration: 260, delay: 120, easing: 'ease-out', fill: 'both' }
				);
				dim.animate(
					{ opacity: [1, 0] },
					{ duration: 360, delay: 200, easing: 'ease-out', fill: 'both' }
				);
				layer.animate({ clipPath: [FULL.clip, g.clip] }, timing);
				await done(frame.animate({ transform: [FULL.transform, g.transform] }, timing), 560);
			}
		} catch {
			// An animation was cancelled by a newer landing: that one closes the overlay.
		} finally {
			if (id === landing) close();
		}
	}

	/** Remove the overlay at once (e.g. the page came back from the browser cache). */
	export function close() {
		root?.getAnimations({ subtree: true }).forEach((a) => a.cancel());
		work = null;
		pose = null;
		slow = false;
		busy = false;
	}

	/** Slug of the work whose site the visitor left for, if any. */
	export function launchedSlug() {
		return sessionStorage.getItem(KEY);
	}
	export function isOpen() {
		return work !== null;
	}
</script>

{#if work}
	<div class="projector" bind:this={root}>
		<div class="dim" bind:this={dim}></div>
		<div class="layer" bind:this={layer} style:clip-path={pose?.clip}>
			<div
				class="frame"
				bind:this={frame}
				style:transform={pose?.transform}
				style:width="{viewport.w}px"
				style:height="{viewport.h}px"
			>
				{#if box.width}
					<img
						class="start"
						src={work.shot.desktop}
						alt=""
						style:left="{box.left}px"
						style:width="{box.width}px"
						style:height="{box.height}px"
					/>
				{/if}
				<div class="full" bind:this={full} style:opacity={pose ? 0 : undefined}>
					<Shot {work} eager />
				</div>
			</div>
		</div>
		<p class="status" class:on={slow} role="status">
			{#if slow}Открываем сайт «{work.name}»…{/if}
		</p>
	</div>
{/if}

<style>
	.projector {
		position: fixed;
		inset: 0;
		z-index: 100;
		/* Clicks during the transition must not reach the page below. */
		touch-action: none;
	}
	.dim {
		position: absolute;
		inset: 0;
		background: var(--color-hall);
	}
	.layer {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	.frame {
		position: absolute;
		top: 0;
		left: 0;
		transform-origin: 0 0;
		will-change: transform;
	}
	.start {
		position: absolute;
		top: 0;
		object-fit: cover;
		object-position: top center;
	}
	.full {
		position: absolute;
		inset: 0;
	}
	.status {
		position: absolute;
		inset-inline: 0;
		bottom: max(1.5rem, env(safe-area-inset-bottom));
		margin: 0 auto;
		width: fit-content;
		padding: 0.6rem 1.1rem;
		border-radius: 999px;
		background: color-mix(in oklab, var(--color-hall) 88%, transparent);
		color: var(--color-screen);
		font-size: var(--text-sm);
		opacity: 0;
		transition: opacity 200ms ease-out;
	}
	.status.on {
		opacity: 1;
	}
</style>
