<!--
	Version 2 of the works: the works' sites, as a phone shows their first screen, on the inside of a
	drum, one panel per work, with its name and trade under it.
	The panels stand side by side on a flat band; a strip `d` px from the middle of the window turns
	by d/R towards the middle and comes d²/2R closer (R(1 − cos θ)), so the band reads as the
	inside of a cylinder of radius R, seen through a short perspective: the strips at the edges
	swell and swing in.
	The band drifts left on its own; the wheel spins it either way, a drag pulls it, a fling keeps
	going. A click on a strip opens that work's site. Focus or hover on a name in the list below turns
	the drum to that work. Reduced motion: no drift, no momentum; dragging and the wheel still move it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { works } from '#lib/content/works.ts';

	type Strip = { src: string; work: number };
	/** One panel per work: the first screen of its site on a phone. */
	const strips: Strip[] = works.map((w, work) => ({ src: w.shot.mobile, work }));
	const S = strips.length;

	const DRIFT = -28; // px/s, the band's own slow turn to the left
	const RATIO = 390 / 844; // panel width / height: a phone's first screen
	const GAP = 0.06; // space between panels, share of a panel's width

	let stage = $state<HTMLElement>();
	let W = $state(0);
	let H = $state(0);
	const ph = $derived(Math.min(H * 0.78, W * 1.35));
	const pw = $derived(ph * RATIO);
	const step = $derived(pw * (1 + GAP));
	/** The drum's radius and the eye's distance, both from the window's width (as measured on the reference). */
	const R = $derived(Math.max(W * 2, 1100));
	const P = $derived(Math.max(W * 0.52, 560));
	/** Enough copies of the strips to go round the window with room to spare. */
	const copies = $derived(step ? Math.max(1, Math.ceil((W * 1.4 + step * 4) / (S * step))) : 1);
	const slots = $derived(Array.from({ length: S * copies }, (_, k) => k));

	const panels: HTMLElement[] = $state([]);
	let current = $state(0);
	let playing = $state(true);
	let motionOk = $state(true);
	let dragging = $state(false);
	let leaving = $state(false);

	// Motion state: plain variables, written every frame without re-rendering.
	let offset = 0;
	let vi = 0; // fling and wheel velocity, px/s
	let auto = 1; // share of the drift: eases to 0 while a name is hovered or focused
	let hold = false;
	let seek: number | null = null;

	const mod = (a: number, n: number) => ((a % n) + n) % n;
	/** Distance of slot `k`'s middle from the middle of the window, on the flat band. */
	const slotD = (k: number) => {
		const L = S * copies * step;
		return mod(k * step + offset + L / 2, L) - L / 2;
	};

	function render() {
		let best = Infinity;
		let mid = 0;
		for (const k of slots) {
			const el = panels[k];
			if (!el) continue;
			const d = slotD(k);
			const t = d / R;
			const z = R * (1 - Math.cos(t));
			// Seen through the perspective, the strip grows by P / (P − z): past the window's edge, skip it.
			const grow = P / Math.max(P - z, 1);
			const off = z > P * 0.9 || Math.abs(d) * grow - pw * grow > W / 2 + 40;
			if (off) {
				if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
				continue;
			}
			if (el.style.visibility) el.style.visibility = '';
			el.style.transform = `translate3d(${d}px, 0, ${z}px) rotateY(${-t}rad)`;
			if (Math.abs(d) < best) [best, mid] = [Math.abs(d), k % S];
		}
		if (strips[mid].work !== current) current = strips[mid].work;
	}

	function frame(dt: number) {
		const target = playing && motionOk && !hold && seek === null ? 1 : 0;
		auto += (target - auto) * (1 - Math.exp(-dt * 3));
		if (!dragging) {
			if (seek !== null) {
				const d = seek - offset;
				offset += motionOk ? d * (1 - Math.exp(-dt * 6)) : d;
				if (Math.abs(seek - offset) < 0.5) [offset, seek] = [seek, null];
			}
			offset += (DRIFT * auto + vi) * dt;
			vi *= Math.exp(-dt * 2.4);
			if (Math.abs(vi) < 2) vi = 0;
		}
		render();
	}

	let raf = 0;
	let last = 0;
	function loop(t: number) {
		const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
		last = t;
		frame(dt);
		const still = auto < 0.001 && vi === 0 && seek === null && !dragging;
		raf = still ? 0 : requestAnimationFrame(loop);
		if (!raf) last = 0;
	}
	function start() {
		if (!raf) raf = requestAnimationFrame(loop);
	}

	/** Bring the nearest strip of work `w` to the middle. */
	function turnTo(w: number) {
		let best = Infinity;
		let to = offset;
		for (const k of slots) {
			if (strips[k % S].work !== w) continue;
			const d = slotD(k);
			if (Math.abs(d) < best) [best, to] = [Math.abs(d), offset - d];
		}
		vi = 0;
		seek = to;
		start();
	}

	// --- Wheel, drag and fling ------------------------------------------------------------------
	function onWheel(e: WheelEvent) {
		if (e.ctrlKey) return; // pinch zoom stays the browser's
		e.preventDefault();
		const px = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? W : 1;
		const delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * px;
		seek = null;
		if (motionOk) vi = Math.max(-5000, Math.min(5000, vi - delta * 7));
		else offset -= delta;
		start();
	}

	let down = false;
	let moved = false;
	let startX = 0;
	let lastX = 0;
	let samples: { t: number; x: number }[] = [];

	function onDown(e: PointerEvent) {
		if (e.button !== 0 || leaving) return;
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
			stage?.setPointerCapture(e.pointerId);
			lastX = e.clientX;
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
		// The drum leaves the hand at the speed it was moving (no fling with reduced motion).
		vi = motionOk && dt > 0 ? Math.max(-4500, Math.min(4500, (e.clientX - a.x) / dt)) : 0;
		start();
	}

	/** A click on a strip opens its work's site; the end of a drag is not a click. */
	function open(k: number) {
		if (moved) return void (moved = false);
		const w = works[strips[k % S].work];
		leaving = true;
		setTimeout(() => location.assign(w.url), motionOk ? 220 : 0);
	}

	onMount(() => {
		if (!stage) return;
		const node = stage;
		const rm = matchMedia('(prefers-reduced-motion: reduce)');
		const setMotion = () => {
			motionOk = !rm.matches;
			start();
		};
		setMotion();
		rm.addEventListener('change', setMotion);
		const size = () => {
			W = node.clientWidth;
			H = node.clientHeight;
			requestAnimationFrame(() => render());
		};
		const ro = new ResizeObserver(size);
		ro.observe(node);
		// Wheel must be non-passive to keep the page from scrolling under the drum.
		node.addEventListener('wheel', onWheel, { passive: false });
		// «Назад» from a work's site brings the page back from the cache with the fade still on.
		const back = (e: PageTransitionEvent) => {
			if (e.persisted) leaving = false;
		};
		addEventListener('pageshow', back);
		start();
		return () => {
			ro.disconnect();
			node.removeEventListener('wheel', onWheel);
			rm.removeEventListener('change', setMotion);
			removeEventListener('pageshow', back);
			cancelAnimationFrame(raf);
		};
	});
</script>

<div class="drum" class:leaving>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="stage reel"
		class:dragging
		bind:this={stage}
		style:--pw="{pw}px"
		style:--ph="{ph}px"
		style:--persp="{P}px"
		onpointerdown={onDown}
		onpointermove={onMove}
		onpointerup={onUp}
		onpointercancel={onUp}
		aria-hidden="true"
	>
		{#each slots as k (k)}
			{@const s = strips[k % S]}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<div class="panel" bind:this={panels[k]} onclick={() => open(k)}>
				<div class="shot">
					<img src={s.src} alt="" draggable="false" decoding="async" />
				</div>
				<p class="cap">
					<span class="cap-name">{works[s.work].name}</span>
					<span>{works[s.work].kind}</span>
				</p>
			</div>
		{/each}
	</div>

	<div class="bar">
		<ul class="index" aria-label="Работы">
			{#each works as w, i (w.slug)}
				<li>
					<a
						href={w.url}
						class:on={i === current}
						aria-current={i === current ? 'true' : undefined}
						onfocus={() => ((hold = true), turnTo(i))}
						onblur={() => ((hold = false), start())}
						onpointerenter={() => ((hold = true), turnTo(i))}
						onpointerleave={() => ((hold = false), start())}
					>
						{w.name}
					</a>
				</li>
			{/each}
		</ul>
		{#if motionOk}
			<button type="button" class="pause" onclick={() => ((playing = !playing), start())}>
				{playing ? 'Остановить ленту' : 'Запустить ленту'}
			</button>
		{/if}
	</div>
</div>

<style>
	.drum {
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: 100%;
	}
	@media (prefers-reduced-motion: no-preference) {
		.drum {
			transition: opacity 220ms ease-out;
		}
	}
	.drum.leaving {
		opacity: 0;
	}

	.stage {
		position: relative;
		overflow: hidden;
		perspective: var(--persp);
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
		cursor: grab;
	}
	.stage.dragging {
		cursor: grabbing;
	}
	.panel {
		position: absolute;
		top: 47%;
		left: 50%;
		width: var(--pw);
		margin: calc(var(--ph) / -2) 0 0 calc(var(--pw) / -2);
		transform-style: preserve-3d;
		backface-visibility: hidden;
		cursor: pointer;
	}
	.shot {
		height: var(--ph);
		overflow: hidden;
		background: var(--color-seat);
	}
	.shot img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: top;
		-webkit-user-drag: none;
	}
	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.shot img {
			transition: scale 300ms ease-out;
		}
		.stage:not(.dragging) .panel:hover img {
			scale: 1.05;
		}
	}
	.cap {
		display: grid;
		gap: 0.15rem;
		margin: 0;
		padding-top: 0.75rem;
		font-size: var(--text-xs);
		line-height: 1.3;
		color: var(--color-dim);
	}
	.cap span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.cap-name {
		color: var(--color-screen);
		font-size: var(--text-sm);
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 1.5rem;
		width: 100%;
		max-width: var(--container-site);
		margin-inline: auto;
		padding: 0.5rem max(1rem, env(safe-area-inset-right)) max(0.75rem, env(safe-area-inset-bottom))
			max(1rem, env(safe-area-inset-left));
	}
	@media (min-width: 640px) {
		.bar {
			padding-inline: 2.5rem;
		}
	}
	@media (max-width: 639px) {
		.index {
			column-gap: 0.9rem;
			font-size: var(--text-xs);
		}
		.pause {
			font-size: var(--text-xs);
		}
	}
	.index {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--text-sm);
	}
	.index a {
		display: inline-block;
		padding-block: 0.6rem;
		color: var(--color-dim);
		text-decoration: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.index a {
			transition: color 150ms ease-out;
		}
	}
	.index a.on {
		color: var(--color-screen);
	}
	@media (hover: hover) and (pointer: fine) {
		.index a:hover {
			color: var(--color-screen);
		}
	}
	.pause {
		padding: 0.6rem 0;
		border: 0;
		background: none;
		color: var(--color-dim);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}
	@media (hover: hover) and (pointer: fine) {
		.pause:hover {
			color: var(--color-screen);
		}
	}
</style>
