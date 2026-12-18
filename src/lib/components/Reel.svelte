<!--
	Portfolio reel: an endless band of case panels, each a device showing the site's first screen.
	It drifts slowly by itself and moves only when grabbed: drag or fling (page scroll and the wheel
	leave it alone). Moving fast, the band
	pinches toward the middle and the colours split (WebGL, see reel-gl.ts); at rest it is flat.
	Click: the projector grows the device's screen into the site. Without WebGL the same panels are
	plain pictures moved with transform.
-->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { works } from '#lib/content/works.ts';
	import { trackViewport, reducedMotion } from '#lib/viewport.svelte.ts';
	import { createReelGL, type Panel } from '#lib/reel-gl.ts';
	import { applyTheme } from '#lib/theme.ts';
	import Projector from './Projector.svelte';

	const N = works.length;
	/** Drift speed, px/s (negative: the band moves left). */
	const DRIFT = -36;

	/**
	 * `room`: height the reel and its caption row may take (the page fits on one screen);
	 * `gap`: the page's spacing, used above and below the band.
	 */
	let { room = Infinity, gap = 32 }: { room?: number; gap?: number } = $props();

	let W = $state(0);
	let footH = $state(48);
	/** Panel width from the window's width, then shrunk if the height does not fit. */
	const pwW = $derived(W < 768 ? W * 0.88 : Math.min(820, Math.max(420, W * 0.38)));
	const ph = $derived(Math.max(160, Math.min(pwW * 0.75, room - footH - 2 * gap)));
	const pw = $derived(ph / 0.75);
	/** Room above and below the band for the pinch. */
	const pad = $derived(ph * 0.25);
	const copies = $derived(pw ? Math.ceil((W + 2 * pw) / (N * pw)) : 2);
	const slots = $derived(Array.from({ length: N * copies }, (_, k) => k));

	let reel = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let projector = $state<ReturnType<typeof Projector>>();
	const links: HTMLAnchorElement[] = $state([]);
	const screens: HTMLElement[] = $state([]);

	let playing = $state(true);
	let motionOk = $state(true);
	let current = $state(0);
	let drawing = $state(false);
	/** The reel holds the middle of the window: the page wears the centred work's palette. */
	let themed = $state(false);
	/** Whose palette the page wears: follows `current` once the band slows down, so a fling
	 * does not flash through every theme. */
	let shown = $state(0);
	let dragging = $state(false);

	// Motion state: plain variables, written every frame without re-rendering.
	let offset = 0;
	let prev = 0;
	let vi = 0; // fling velocity, px/s
	let vel = 0; // smoothed visible velocity, px/s
	let auto = 1; // share of the drift, eases to 0 on hover or focus
	let seek: number | null = null;
	let hover = false;
	let focusIn = false;
	let visible = false;
	let busy = false;
	let renderer: ReturnType<typeof createReelGL> = null;

	const mod = (a: number, n: number) => ((a % n) + n) % n;
	const slotX = (k: number) => mod(k * pw + offset, N * copies * pw) - pw;

	function render() {
		const panels: Panel[] = [];
		let mid = 0;
		let best = Infinity;
		for (const k of slots) {
			const x = slotX(k);
			links[k]?.style.setProperty('transform', `translate3d(${x}px, 0, 0)`);
			if (x > -pw && x < W) panels.push({ x, y: pad, w: pw, h: ph, tex: k % N });
			const d = Math.abs(x + pw / 2 - W / 2);
			if (d < best) [best, mid] = [d, k % N];
		}
		if (mid !== current) current = mid;
		if (mid !== shown && Math.abs(vel) < 400) shown = mid;
		if (renderer && drawing) {
			const still = !motionOk || busy;
			const k = Math.max(-1, Math.min(1, vel / 2600));
			renderer.draw(
				panels,
				[W / 2, pad + ph / 2, W / 2],
				still ? 0 : Math.abs(k) * 0.24,
				still ? 0 : k * 0.012
			);
		}
	}

	function step(dt: number) {
		const target = playing && motionOk && !hover && !focusIn && !busy ? 1 : 0;
		auto += (target - auto) * (1 - Math.exp(-dt * 3));
		if (!dragging) {
			if (seek !== null) {
				const d = seek - offset;
				offset += motionOk ? d * (1 - Math.exp(-dt * 7)) : d;
				if (Math.abs(seek - offset) < 0.5) [offset, seek] = [seek, null];
			}
			offset += (DRIFT * auto + vi) * dt;
			vi *= Math.exp(-dt * 2.2);
			if (Math.abs(vi) < 2) vi = 0;
		}
		const v = (offset - prev) / dt;
		prev = offset;
		vel += (v - vel) * (1 - Math.exp(-dt * 12));
		render();
	}

	let raf = 0;
	let last = 0;
	function loop(t: number) {
		const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
		last = t;
		step(dt || 1 / 60);
		raf = visible && !busy ? requestAnimationFrame(loop) : 0;
		if (!raf) last = 0;
	}
	function start() {
		if (!raf && visible && !busy) raf = requestAnimationFrame(loop);
	}

	/** Put work slot `k` in the middle of the band. */
	function centerOffset(k: number) {
		const L = N * copies * pw;
		const want = W / 2 + pw / 2 - k * pw;
		return want + Math.round((offset - want) / L) * L;
	}

	// --- Drag and fling -------------------------------------------------------------------------
	let down = false;
	let moved = false;
	let startX = 0;
	let lastX = 0;
	let samples: { t: number; x: number }[] = [];

	function onDown(e: PointerEvent) {
		if (e.button !== 0 || busy) return;
		down = true;
		moved = false;
		startX = lastX = e.clientX;
		samples = [{ t: e.timeStamp, x: e.clientX }];
		vi = 0;
		seek = null;
	}
	function onMove(e: PointerEvent) {
		if (!down) return;
		if (!moved && Math.abs(e.clientX - startX) > 6) {
			moved = dragging = true;
			reel?.setPointerCapture(e.pointerId);
		}
		if (!moved) return;
		offset += e.clientX - lastX;
		lastX = e.clientX;
		samples.push({ t: e.timeStamp, x: e.clientX });
		while (samples.length > 2 && e.timeStamp - samples[0].t > 100) samples.shift();
		start();
	}
	function onUp(e: PointerEvent) {
		if (!down) return;
		down = false;
		if (!moved) return;
		dragging = false;
		const a = samples[0];
		const dt = (e.timeStamp - a.t) / 1000;
		// The band leaves the finger at the speed it was moving (no fling with reduced motion).
		vi = motionOk && dt > 0 ? Math.max(-4500, Math.min(4500, (e.clientX - a.x) / dt)) : 0;
		start();
	}
	/** A drag is not a click on the panel under the pointer. */
	function onClickCapture(e: MouseEvent) {
		if (moved) {
			e.preventDefault();
			e.stopPropagation();
			moved = false;
		}
	}

	// --- Open a case ----------------------------------------------------------------------------
	function open(e: MouseEvent, k: number) {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		if (!projector || !screens[k]) return;
		e.preventDefault();
		busy = true;
		vi = vel = 0;
		seek = null;
		render();
		projector.launch(works[k % N], screens[k], works[k % N].url);
	}

	function focusOn(k: number) {
		focusIn = true;
		seek = centerOffset(k);
		start();
	}

	async function landOn(slug: string | null) {
		const i = works.findIndex((w) => w.slug === slug);
		if (i < 0 || !projector) {
			projector?.close();
			return;
		}
		busy = true;
		await projector.land(works[i], () => {
			// Measured after the browser has restored the scroll position under the overlay.
			const r = reel?.getBoundingClientRect();
			if (r && (r.bottom < 0 || r.top > window.innerHeight))
				reel?.scrollIntoView({ block: 'center', behavior: 'instant' });
			offset = prev = centerOffset(i);
			vi = vel = 0;
			render();
			return screens[i];
		});
		busy = false;
		start();
	}

	function reveal() {
		document.documentElement.classList.remove('returning');
	}

	onMount(() => {
		trackViewport();
		motionOk = !reducedMotion();

		// Pictures into WebGL; until all are ready (or without WebGL) the DOM pictures show.
		try {
			renderer = canvas ? createReelGL(canvas) : null;
		} catch {
			renderer = null;
		}
		if (renderer) {
			Promise.all(
				works.map(async (w, i) => {
					const img = new Image();
					img.src = w.reel.image;
					await img.decode();
					renderer?.texture(i, img);
				})
			)
				.then(() => {
					renderer?.resize(W, ph + 2 * pad, Math.min(window.devicePixelRatio || 1, 2));
					drawing = true;
					render();
				})
				.catch(() => {});
		}

		const io = new IntersectionObserver(
			([e]) => {
				visible = e.isIntersecting;
				start();
			},
			{ rootMargin: '100px 0px' }
		);
		if (reel) io.observe(reel);

		const themeIo = new IntersectionObserver(([e]) => (themed = e.isIntersecting), {
			rootMargin: '-35% 0px -35% 0px'
		});
		if (reel) themeIo.observe(reel);

		// «Назад» from a case's site: the page comes from the browser cache with the projector open…
		const onShow = (e: PageTransitionEvent) => {
			if (e.persisted && projector?.isOpen()) landOn(projector.launchedSlug());
		};
		window.addEventListener('pageshow', onShow);

		// …or is loaded again: app.html already hid the page, the projector takes over from here.
		const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
		const slug = projector?.launchedSlug() ?? null;
		if (slug && nav?.type === 'back_forward') {
			new Promise((r) => {
				requestAnimationFrame(r);
				setTimeout(r, 50);
			}).then(() => landOn(slug).finally(reveal));
			setTimeout(reveal, 1500);
		} else {
			sessionStorage.removeItem('zbs:launched');
			reveal();
		}

		render();
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			themeIo.disconnect();
			applyTheme(null);
			window.removeEventListener('pageshow', onShow);
		};
	});

	$effect(() => applyTheme(themed ? works[shown].theme : null));

	// Size the canvas and re-place the panels when the width changes.
	let placed = false;
	$effect(() => {
		void [W, ph, pad, copies];
		untrack(() => {
			if (!W) return;
			if (!placed) {
				offset = prev = pw + W * 0.04;
				placed = true;
			}
			renderer?.resize(W, ph + 2 * pad, Math.min(window.devicePixelRatio || 1, 2));
			render();
		});
	});
</script>

<Projector bind:this={projector} onshown={reveal} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="reel"
	class:drawing
	class:dragging
	bind:this={reel}
	bind:clientWidth={W}
	style:height="{ph}px"
	style:--pad="{pad}px"
	style:--gap="{gap}px"
	onpointerdown={onDown}
	onpointermove={onMove}
	onpointerup={onUp}
	onpointercancel={onUp}
	onpointerenter={(e) => e.pointerType === 'mouse' && (hover = true)}
	onpointerleave={() => (hover = false)}
	onclickcapture={onClickCapture}
	onfocusout={(e) => {
		if (!reel?.contains(e.relatedTarget as Node)) focusIn = false;
	}}
>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	{#each slots as k (k)}
		{@const w = works[k % N]}
		{@const copy = k >= N}
		<a
			class="panel"
			href={w.url}
			bind:this={links[k]}
			style:width="{pw}px"
			style:height="{ph}px"
			tabindex={copy ? -1 : undefined}
			aria-hidden={copy ? 'true' : undefined}
			aria-label="{w.name}, {w.kind[0].toLowerCase() + w.kind.slice(1)}: открыть сайт"
			draggable="false"
			onclick={(e) => open(e, k)}
			onfocus={() => focusOn(k)}
		>
			<img
				src={w.reel.imageSmall}
				srcset="{w.reel.imageSmall} 800w, {w.reel.image} 1440w"
				sizes="{Math.round(pw)}px"
				alt=""
				draggable="false"
				loading={copy ? 'lazy' : 'eager'}
				decoding="async"
			/>
			<span
				class="screen"
				bind:this={screens[k]}
				style:left="{w.reel.screen.x * 100}%"
				style:top="{w.reel.screen.y * 100}%"
				style:width="{w.reel.screen.w * 100}%"
				style:height="{w.reel.screen.h * 100}%"
			></span>
		</a>
	{/each}
</div>

<div class="foot" bind:clientHeight={footH}>
	<p class="now">
		<span class="name">{works[current].name}</span>
		{works[current].kind}, {works[current].year}
	</p>
	{#if motionOk}
		<button
			class="pause"
			type="button"
			aria-pressed={!playing}
			onclick={() => (playing = !playing)}
		>
			{playing ? 'Остановить ленту' : 'Запустить ленту'}
		</button>
	{/if}
</div>

<style>
	.reel {
		position: relative;
		width: 100%;
		/* The page's spacing above and below; the pinch may spill into it while flung. */
		margin-block: var(--gap);
		/* Panels leave sideways; the pinch may grow past the band vertically. */
		overflow-x: clip;
		overflow-y: visible;
		touch-action: pan-y;
		cursor: grab;
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}
	.reel.dragging {
		cursor: grabbing;
	}
	canvas {
		position: absolute;
		left: 0;
		top: calc(var(--pad) * -1);
		width: 100%;
		height: calc(100% + var(--pad) * 2);
		pointer-events: none;
	}
	.panel {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 1;
		display: block;
		outline-offset: -4px;
		-webkit-user-drag: none;
	}
	.panel img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		-webkit-user-drag: none;
	}
	/* WebGL draws the pictures; the links stay on top for clicks and focus. */
	.drawing .panel img {
		opacity: 0;
	}
	.screen {
		position: absolute;
		border-radius: 3px;
		pointer-events: none;
	}
	.foot {
		width: 100%;
		max-width: var(--container-site);
		margin-inline: auto;
		padding-inline: max(1rem, env(safe-area-inset-left));
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem 2rem;
	}
	@media (min-width: 640px) {
		.foot {
			padding-inline: 2.5rem;
		}
	}
	.now {
		margin: 0;
		color: var(--color-dim);
		font-size: var(--text-sm);
	}
	.name {
		margin-inline-end: 0.5rem;
		color: var(--color-screen);
		font-size: var(--text-lg);
	}
	.pause {
		min-height: 44px;
		padding: 0 1.1rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		background: transparent;
		color: var(--color-screen);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}
	@media (hover: hover) and (pointer: fine) {
		.pause:hover {
			border-color: var(--color-dim);
		}
	}
</style>
