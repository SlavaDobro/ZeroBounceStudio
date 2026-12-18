<!--
	The studio name set huge, with the «o» of Zero as a ball in the theme colour.
	On load the ball falls into its place and lands dead: no rebound, only a short squash.
	It can be grabbed and thrown; it falls back, again without bouncing, and rolls home.
	Purely decorative (aria-hidden): the page heading is the h1 below it.
	Reduced motion: the ball simply sits in the word and does not move.
-->
<script lang="ts">
	import { onMount } from 'svelte';

	let ball = $state<HTMLElement>();
	let body = $state<HTMLElement>();
	let alive = $state(false);

	const G = 5200; // px/s², fall
	const HOME = 8; // rad/s, critically damped roll home: no overshoot
	const AIR = 0.6; // 1/s, horizontal drag in flight

	let x = 0;
	let y = 0; // ≤ 0, offset above the baseline
	let vx = 0;
	let vy = 0;
	let mode: 'rest' | 'fall' | 'roll' | 'drag' = 'rest';
	/** Where the ball may go, as offsets from its slot: inside the hero, below the header. */
	let box = { minX: -Infinity, maxX: Infinity, minY: -Infinity };
	let raf = 0;
	let last = 0;
	let grab = { x: 0, y: 0 };
	let samples: { t: number; x: number; y: number }[] = [];

	function place() {
		ball?.style.setProperty('transform', `translate3d(${x}px, ${y}px, 0)`);
	}

	function land() {
		y = 0;
		vy = 0;
		body?.animate([{ scale: '1.16 0.8' }, { scale: '1 1' }], {
			duration: 260,
			easing: 'cubic-bezier(0.2, 0, 0, 1)'
		});
	}

	function measure() {
		if (!ball) return;
		const r = ball.getBoundingClientRect();
		const home = { left: r.left - x, right: r.right - x, top: r.top - y };
		const area = ball.closest('section')?.getBoundingClientRect();
		if (!area) return;
		box = {
			minX: area.left - home.left,
			maxX: area.right - home.right,
			minY: Math.max(area.top, 80) - home.top
		};
	}
	const clampX = (v: number) => Math.max(box.minX, Math.min(box.maxX, v));

	function step(t: number) {
		const dt = last ? Math.min((t - last) / 1000, 0.04) : 1 / 60;
		last = t;
		if (mode === 'fall') {
			// Free flight: it keeps its throw, and walls or the ceiling stop it dead, never bounce it.
			vy += G * dt;
			y += vy * dt;
			if (y < box.minY) [y, vy] = [box.minY, 0];
			vx *= Math.exp(-dt * AIR);
			x += vx * dt;
			if (x !== clampX(x)) [x, vx] = [clampX(x), 0];
			if (y >= 0) {
				land();
				mode = 'roll';
			}
		} else if (mode === 'roll') {
			// On the ground: rolls back into the word along a critically damped spring.
			const a = -HOME * HOME * x - 2 * HOME * vx;
			vx += a * dt;
			x += vx * dt;
			if (Math.abs(x) < 0.3 && Math.abs(vx) < 5) {
				[x, vx] = [0, 0];
				mode = 'rest';
			}
		}
		place();
		const still = mode === 'rest' && x === 0 && y === 0;
		raf = still ? 0 : requestAnimationFrame(step);
		if (!raf) last = 0;
	}
	function run() {
		if (!raf) raf = requestAnimationFrame(step);
	}

	function onDown(e: PointerEvent) {
		if (!alive || !ball) return;
		e.preventDefault();
		ball.setPointerCapture(e.pointerId);
		mode = 'drag';
		vx = vy = 0;
		measure();
		grab = { x: e.clientX - x, y: e.clientY - y };
		samples = [{ t: e.timeStamp, x: e.clientX, y: e.clientY }];
		run();
	}
	function onMove(e: PointerEvent) {
		if (mode !== 'drag') return;
		x = clampX(e.clientX - grab.x);
		y = Math.max(box.minY, Math.min(0, e.clientY - grab.y));
		samples.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
		while (samples.length > 2 && e.timeStamp - samples[0].t > 80) samples.shift();
	}
	function onUp(e: PointerEvent) {
		if (mode !== 'drag') return;
		const a = samples[0];
		const dt = (e.timeStamp - a.t) / 1000;
		const cap = (v: number) => Math.max(-2400, Math.min(2400, v));
		vx = dt > 0.008 ? cap((e.clientX - a.x) / dt) : 0;
		vy = dt > 0.008 ? cap((e.clientY - a.y) / dt) : 0;
		mode = y < 0 ? 'fall' : 'roll';
		run();
	}

	onMount(() => {
		if (!ball || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		alive = true;
		// Start above the top of the window and drop in after the word has appeared.
		const r = ball.getBoundingClientRect();
		y = -(r.bottom + 40);
		place();
		const t = setTimeout(() => {
			box = { minX: 0, maxX: 0, minY: -Infinity };
			mode = 'fall';
			run();
		}, 380);
		return () => {
			clearTimeout(t);
			cancelAnimationFrame(raf);
		};
	});
</script>

<p class="mark" aria-hidden="true">
	<span class="word">
		Zer<span
			class="ball"
			role="presentation"
			class:alive
			bind:this={ball}
			data-cursor="ring"
			onpointerdown={onDown}
			onpointermove={onMove}
			onpointerup={onUp}
			onpointercancel={onUp}
		>
			<span class="body" bind:this={body}></span>
		</span>
	</span>
	<span class="word">Bounce</span>
</p>

<style>
	.mark {
		display: flex;
		flex-wrap: wrap;
		column-gap: 0.2em;
		margin: 0;
		font-size: min(15.6vw, 14rem);
		font-weight: 300;
		font-variation-settings: 'SHRP' 60;
		line-height: 0.86;
		letter-spacing: -0.045em;
		white-space: nowrap;
		user-select: none;
	}
	@media (max-width: 639px) {
		.mark {
			flex-direction: column;
			font-size: 25vw;
			line-height: 0.9;
		}
	}
	.word {
		display: block;
	}
	/* Same size as the lower-case letters, sitting on the baseline. */
	.ball {
		display: inline-block;
		width: 0.53em;
		height: 0.53em;
		margin-inline: 0.06em 0.02em;
		touch-action: none;
	}
	.ball.alive {
		cursor: grab;
	}
	/* Before the script takes over, keep the ball hidden so it does not flash in place first. */
	@media (prefers-reduced-motion: no-preference) {
		:global(html.js) .ball:not(.alive) .body {
			visibility: hidden;
		}
	}
	.body {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: var(--color-visit);
		transform-origin: 50% 100%;
	}
</style>
