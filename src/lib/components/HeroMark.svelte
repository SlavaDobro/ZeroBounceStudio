<!--
	The studio name set huge in a book serif (Tinos, a Times-style face), with the «o» of Zero drawn like the logo's: a ring in the text colour
	with the theme-coloured dot inside. It is a ball: on load it drops into its place and bounces
	a few times, losing energy on each hit. It can be grabbed and thrown; it bounces off the floor,
	the sides of the hero and the ceiling, squashing on impact, then rolls smoothly back home.
	Purely decorative (aria-hidden): the page heading is the h1 below it.
	Reduced motion: the ball simply sits in the word and does not move.
-->
<script lang="ts">
	import '@fontsource/tinos/latin-400.css';
	import { onMount } from 'svelte';

	let ball = $state<HTMLElement>();
	let body = $state<HTMLElement>();
	let alive = $state(false);

	const G = 5200; // px/s², fall
	const HOME = 6; // rad/s, critically damped roll home: no overshoot
	const AIR = 0.6; // 1/s, horizontal drag in flight
	const FLOOR = 0.52; // share of speed kept after hitting the floor
	const WALL = 0.6; // … after hitting a side or the ceiling
	const SETTLE = 480; // px/s: a slower hit on the floor stops the bouncing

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

	/** Squash on impact, along the axis of the hit, scaled by its speed. */
	function squash(side: 'bottom' | 'top' | 'left' | 'right', speed: number) {
		const k = Math.min(Math.abs(speed) / 2600, 1) * 0.22;
		if (!body || k < 0.02) return;
		const flat = side === 'bottom' || side === 'top';
		body.style.transformOrigin = flat
			? `50% ${side === 'top' ? 0 : 100}%`
			: `${side === 'left' ? 0 : 100}% 50%`;
		body.animate([{ scale: flat ? `${1 + k} ${1 - k}` : `${1 - k} ${1 + k}` }, { scale: '1 1' }], {
			duration: 120 + k * 600,
			easing: 'cubic-bezier(0.2, 0, 0, 1)'
		});
	}

	/** A critically damped spring overshoots only when it starts towards home faster than HOME·x:
	 * cap that speed, so the ball always comes to rest in its slot without rolling past it. */
	function startRoll() {
		if (vx * x < 0 && Math.abs(vx) > HOME * Math.abs(x)) vx = -HOME * x;
		mode = 'roll';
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
			vy += G * dt;
			y += vy * dt;
			vx *= Math.exp(-dt * AIR);
			x += vx * dt;
			if (y < box.minY) {
				squash('top', vy);
				[y, vy] = [box.minY, -vy * WALL];
			}
			if (x < box.minX || x > box.maxX) {
				squash(x < box.minX ? 'left' : 'right', vx);
				[x, vx] = [clampX(x), -vx * WALL];
			}
			if (y >= 0) {
				squash('bottom', vy);
				y = 0;
				if (vy < SETTLE) {
					vy = 0;
					startRoll();
				} else {
					vy = -vy * FLOOR;
					vx *= 0.7;
				}
			}
		} else if (mode === 'roll') {
			// On the ground: rolls smoothly back into the word, a critically damped spring.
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
		if (y < 0) mode = 'fall';
		else startRoll();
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
			<span class="body" bind:this={body}><i></i></span>
		</span>
	</span>
	<span class="word">Bounce</span>
</p>

<style>
	.mark {
		display: flex;
		flex-wrap: wrap;
		column-gap: 0.17em;
		margin: 0;
		font-family: 'Tinos', 'Times New Roman', serif;
		font-size: min(16.4vw, 15rem, 24svh);
		font-weight: 400;
		line-height: 0.9;
		letter-spacing: -0.02em;
		white-space: nowrap;
		user-select: none;
	}
	@media (max-width: 639px) {
		.mark {
			flex-direction: column;
			font-size: min(27vw, 12svh);
			line-height: 0.92;
		}
	}
	/* Flex, so the markup's whitespace never opens a gap between «Zer» and the ball. */
	.word {
		display: flex;
		align-items: baseline;
	}
	/* A round letter of its own: half again the height of the lower-case letters, centred on them,
	   so it dips below the baseline a little like a big «o». */
	.ball {
		display: inline-block;
		width: 0.6em;
		height: 0.6em;
		margin: 0 0.03em -0.09em 0.03em;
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
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
		border: 0.046em solid currentColor;
		border-radius: 50%;
		transform-origin: 50% 100%;
	}
	/* The logo's dot: under a third of the ring, in the theme colour. */
	.body i {
		position: absolute;
		inset: 0;
		width: 0.18em;
		height: 0.18em;
		margin: auto;
		border-radius: 50%;
		background: var(--color-visit);
	}
</style>
