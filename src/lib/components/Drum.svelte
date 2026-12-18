<!--
	Version 2 of the works, after kargo-studio.com/works: tall panels on the inside of a drum, each
	the middle of a work's first screen on a computer (its desktop screenshot, cover, top centre),
	one panel per work, with its name and trade under it.
	The panels stand side by side on a flat band; a panel `d` px from the middle of the window turns
	by d/R towards the middle and comes R(1 − cos(d/R)) closer, so the band reads as the inside of a
	cylinder of radius R seen through a short perspective: the panels at the edges swell and swing in.
	The band drifts left on its own; the wheel spins it either way, a drag pulls it, a fling keeps
	going. Focus or hover on a name in the list below turns the drum to that work.
	Click on a panel, wherever it is: it straightens out where it stands while the others fade, then
	the projector grows it to the whole window, showing the rest of that first screen, and the browser
	opens the site. «Назад» shrinks the window back into the same panel, which bends back into the drum.
	Reduced motion: no drift, no momentum, no bending; dragging and the wheel still move it, the
	projector cross-fades.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { logos } from '#lib/content/logos.ts';
	import '@fontsource-variable/saira/standard.css';
	import '@fontsource/yeseva-one/latin-400.css';
	import '@fontsource/yeseva-one/cyrillic-400.css';
	import { works } from '#lib/content/works.ts';
	import { trackViewport } from '#lib/viewport.svelte.ts';
	import Projector from './Projector.svelte';

	type Panel = { src: string; work: number };
	/** One panel per work: its first screen on a computer. */
	const strips: Panel[] = works.map((w, work) => ({ src: w.shot.desktop, work }));
	const S = strips.length;

	const DRIFT = -28; // px/s, the band's own slow turn to the left
	const RATIO = 0.26; // panel width / height, close to the reference's 180×775
	const GAP = 0.055; // space between panels, share of a panel's width
	const FLAT = 0.26; // s, the clicked panel straightening out before it grows
	const KEY = 'zbs:v2'; // where the drum stood when a site was opened, for «Назад»

	let stage = $state<HTMLElement>();
	let W = $state(0);
	let H = $state(0);
	/** The stage starts at the header's lower edge (`top`, measured). Panels fill the height
	 * between it (with a little AIR) and the list of works (its measured height and a little room
	 * for the swollen edge panels), centred in that space. The captions sit on the panels. */
	const AIR = 16;
	const CAPTION = 20;
	let top = $state(74);
	let barH = $state(56);
	const ph = $derived(Math.max(220, Math.min(H - AIR - barH - CAPTION, W * 1.8)));
	/** The rail on the header's lower edge: one tick per panel, the logo's ball rolling on it. */
	const TICK = 44;
	let rail = $state<HTMLElement>();
	let railBall = $state<HTMLElement>();
	let railR = 9;
	const pw = $derived(ph * RATIO);
	const step = $derived(pw * (1 + GAP));
	/** The drum's radius and the eye's distance, from the window's width (as on the reference). */
	const R = $derived(Math.max(W * 2, 1100));
	const P = $derived(Math.max(W * 0.52, 560));
	/** Enough copies of the panels to go round the window with room to spare. */
	const copies = $derived(step ? Math.max(1, Math.ceil((W * 1.4 + step * 4) / (S * step))) : 1);
	const slots = $derived(Array.from({ length: S * copies }, (_, k) => k));

	const panels: HTMLElement[] = $state([]);
	let projector = $state<ReturnType<typeof Projector>>();
	let current = $state(0);
	let playing = $state(true);
	let motionOk = $state(true);
	let dragging = $state(false);
	/** The panel being opened (or landed back into), and how straight it is: 0 bent, 1 flat. */
	let opened = $state<number | null>(null);

	// Motion state: plain variables, written every frame without re-rendering.
	let offset = 0;
	let vi = 0; // fling and wheel velocity, px/s
	let auto = 1; // share of the drift: eases to 0 while a name is hovered or focused
	let hold = false;
	let seek: number | null = null;
	let flat = 0;
	let flatTo = 0;

	const mod = (a: number, n: number) => ((a % n) + n) % n;
	/** Distance of slot `k`'s middle from the middle of the window, on the flat band. */
	const slotD = (k: number) => {
		const L = S * copies * step;
		return mod(k * step + offset + L / 2, L) - L / 2;
	};
	const ease = (x: number) => 1 - Math.pow(1 - x, 3);

	function render() {
		let best = Infinity;
		let mid = 0;
		for (const k of slots) {
			const el = panels[k];
			if (!el) continue;
			const d = slotD(k);
			const bend = k === opened ? 1 - ease(flat) : 1;
			const t = (d / R) * bend;
			const z = R * (1 - Math.cos(d / R)) * bend;
			// Seen through the perspective, the panel grows by P / (P − z): past the window's edge, skip it.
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
		// The rail runs with the drum, a tick per panel; the ball stays over the middle and rolls.
		const rx = (offset * TICK) / step;
		if (rail) rail.style.backgroundPosition = `0 100%, ${rx}px 100%`;
		if (railBall) railBall.style.rotate = `${rx / railR}rad`;
	}

	function frame(dt: number) {
		const target = playing && motionOk && !hold && seek === null && opened === null ? 1 : 0;
		auto += (target - auto) * (1 - Math.exp(-dt * 3));
		if (!dragging && opened === null) {
			if (seek !== null) {
				const d = seek - offset;
				offset += motionOk ? d * (1 - Math.exp(-dt * 6)) : d;
				if (Math.abs(seek - offset) < 0.5) [offset, seek] = [seek, null];
			}
			offset += (DRIFT * auto + vi) * dt;
			vi *= Math.exp(-dt * 2.4);
			if (Math.abs(vi) < 2) vi = 0;
		}
		if (flat !== flatTo) {
			const k = motionOk ? dt / FLAT : 1;
			flat = flatTo > flat ? Math.min(flatTo, flat + k) : Math.max(flatTo, flat - k);
			if (flat === flatTo) settled?.();
		}
		render();
	}

	let raf = 0;
	let last = 0;
	function loop(t: number) {
		const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60;
		last = t;
		frame(dt);
		const still = auto < 0.001 && vi === 0 && seek === null && !dragging && flat === flatTo;
		raf = still ? 0 : requestAnimationFrame(loop);
		if (!raf) last = 0;
	}
	function start() {
		if (!raf) raf = requestAnimationFrame(loop);
	}

	/** Bend the opened panel to `to` (1 flat, 0 back into the drum); resolves when it is there. */
	let settled: (() => void) | null = null;
	function bendTo(to: number) {
		flatTo = to;
		return new Promise<void>((r) => {
			settled = () => ((settled = null), r());
			if (flat === flatTo) settled();
			else start();
		});
	}

	/** Bring the nearest panel of work `w` to the middle. */
	function turnTo(w: number) {
		if (opened !== null) return;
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
		if (opened !== null) return;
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
		if (e.button !== 0 || opened !== null) return;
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

	// --- Open a work, and come back --------------------------------------------------------------
	const shotOf = (k: number) => panels[k]?.querySelector<HTMLElement>('.shot') ?? undefined;

	/** A click on a panel opens its work's site from where the panel stands; a drag is not a click. */
	async function open(k: number) {
		if (moved) return void (moved = false);
		if (opened !== null || !projector) return;
		const w = works[strips[k % S].work];
		vi = 0;
		seek = null;
		opened = k;
		// The header rolls up into the drum while the panel straightens out (Header.svelte).
		document.documentElement.dataset.drum = 'open';
		sessionStorage.setItem(KEY, JSON.stringify({ offset, k }));
		await bendTo(1);
		const shot = shotOf(k);
		if (shot) projector.launch(w, shot, w.url);
		else location.assign(w.url);
	}

	/** Back from a site: the window shrinks into the panel it was opened from, which bends back. */
	async function landOn(slug: string | null) {
		const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as {
			offset: number;
			k: number;
		} | null;
		const i = works.findIndex((w) => w.slug === slug);
		if (i < 0 || !saved || !projector) {
			projector?.close();
			opened = null;
			flat = flatTo = 0;
			delete document.documentElement.dataset.drum;
			return;
		}
		document.documentElement.dataset.drum = 'open';
		offset = saved.offset;
		opened = saved.k;
		flat = flatTo = 1;
		vi = 0;
		seek = null;
		render();
		await projector.land(works[i], () => {
			render();
			return shotOf(saved.k);
		});
		await bendTo(0);
		opened = null;
		// …and once the panel is back in the drum, the header drops back down.
		delete document.documentElement.dataset.drum;
		sessionStorage.removeItem(KEY);
		start();
	}

	function reveal() {
		document.documentElement.classList.remove('returning');
	}

	onMount(() => {
		if (!stage) return;
		trackViewport();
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
		// The header's height: the stage starts under it, the rail runs along its lower edge.
		const header = document.querySelector<HTMLElement>('header.bar');
		const hro = new ResizeObserver(() => {
			if (header) top = header.offsetHeight;
			if (railBall) railR = railBall.offsetWidth / 2 || 9;
		});
		if (header) hro.observe(header);
		// Wheel must be non-passive to keep the page from scrolling under the drum.
		node.addEventListener('wheel', onWheel, { passive: false });

		// «Назад» from a work's site: the page comes from the browser cache with the projector open…
		const onShow = (e: PageTransitionEvent) => {
			if (e.persisted && projector?.isOpen()) landOn(projector.launchedSlug());
		};
		addEventListener('pageshow', onShow);
		// …or is loaded again: app.html already hid the page, the projector takes over from here.
		const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
		const slug = projector?.launchedSlug() ?? null;
		if (slug && nav?.type === 'back_forward') {
			// Wait for the panels to be sized before shrinking into one.
			new Promise((r) => setTimeout(r, 80)).then(() => landOn(slug)).finally(reveal);
			setTimeout(reveal, 1500);
		} else {
			sessionStorage.removeItem('zbs:launched');
			sessionStorage.removeItem(KEY);
			reveal();
		}

		start();
		return () => {
			ro.disconnect();
			hro.disconnect();
			delete document.documentElement.dataset.drum;
			node.removeEventListener('wheel', onWheel);
			rm.removeEventListener('change', setMotion);
			removeEventListener('pageshow', onShow);
			cancelAnimationFrame(raf);
		};
	});
</script>

<Projector bind:this={projector} onshown={reveal} />

<div class="drum" class:opening={opened !== null} style:--top="{top}px">
	<div class="rail" aria-hidden="true">
		<span class="rail-line" bind:this={rail}></span>
		<span class="rail-ball" bind:this={railBall}><i></i></span>
	</div>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="stage reel"
		class:dragging
		bind:this={stage}
		style:--pw="{pw}px"
		style:--ph="{ph}px"
		style:--cy="{AIR + ph / 2}px"
		style:--persp="{P}px"
		onpointerdown={onDown}
		onpointermove={onMove}
		onpointerup={onUp}
		onpointercancel={onUp}
		aria-hidden="true"
	>
		{#each slots as k (k)}
			{@const s = strips[k % S]}
			{@const logo = logos[works[s.work].slug]}
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<div class="panel" class:open={k === opened} bind:this={panels[k]} onclick={() => open(k)}>
				<div class="shot">
					<img src={s.src} alt="" draggable="false" decoding="async" />
				</div>
				<p class="cap">
					<span class="plate" style:background={logo.plate}>
						{#if 'src' in logo}
							<img
								class="logo"
								src={logo.src}
								alt=""
								draggable="false"
								style:--lh="{logo.height}px"
								style:--ratio={logo.ratio}
							/>
						{:else}
							<span class="word {logo.look}">{logo.text}</span>
						{/if}
					</span>
				</p>
			</div>
		{/each}
	</div>

	<div class="bar" bind:clientHeight={barH}>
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
	/* The drum fills the window; the list of works sits on its lower edge. It is over the header's
	   layer (it holds the rail on the header's edge) but lets clicks through except where it draws. */
	.drum {
		position: fixed;
		inset: 0;
		z-index: 51;
		pointer-events: none;
	}
	.stage,
	.bar {
		pointer-events: auto;
	}
	/* The stage starts at the header's lower edge: the panels never slide under it. */
	.stage {
		position: absolute;
		inset: var(--top) 0 0;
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
	/* The header's lower edge as the drum's rail: a hairline with a tick per panel that runs with
	   the drum, fading out at the sides, and the logo's ball rolling on it over the middle. */
	.rail {
		position: absolute;
		inset-inline: 0;
		top: calc(var(--top) - 6px);
		z-index: 2;
		height: 6px;
	}
	/* The line and ticks fade out at the sides (the mask would clip the ball, so it is apart). */
	.rail-line {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(var(--color-line), var(--color-line)) 0 100% / 100% 1px no-repeat,
			repeating-linear-gradient(to right, var(--color-line) 0 1px, transparent 1px 44px) 0 100% /
				100% 5px repeat-x;
		mask-image: linear-gradient(to right, transparent, #000 12%, #000 88%, transparent);
	}
	.rail-ball {
		position: absolute;
		left: 50%;
		bottom: 1px;
		width: 18px;
		height: 18px;
		margin-left: -9px;
		border: 2px solid var(--color-screen);
		border-radius: 50%;
		background: var(--color-hall);
	}
	/* The dot sits off the centre so the rolling shows. */
	.rail-ball i {
		position: absolute;
		top: 2px;
		left: 50%;
		width: 5px;
		height: 5px;
		margin-left: -2.5px;
		border-radius: 50%;
		background: var(--color-visit);
	}
	@media (max-width: 639px) {
		.rail-ball {
			width: 14px;
			height: 14px;
			margin-left: -7px;
		}
		.rail-ball i {
			top: 1.5px;
			width: 4px;
			height: 4px;
			margin-left: -2px;
		}
	}
	.panel {
		position: absolute;
		top: var(--cy);
		left: 50%;
		width: var(--pw);
		margin: calc(var(--ph) / -2) 0 0 calc(var(--pw) / -2);
		backface-visibility: hidden;
		/* The caption's blend reads only the panel's own picture. */
		isolation: isolate;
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
		/* The same crop as the projector's first frame: the opening grows out of it seamlessly. */
		object-position: top center;
		-webkit-user-drag: none;
	}
	/* While a panel opens, the rest of the drum steps back. */
	.panel {
		transition: opacity 260ms ease-out;
	}
	.opening .panel:not(.open) {
		opacity: 0.2;
	}
	.opening .cap {
		opacity: 0;
	}
	@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
		.shot img {
			transition: scale 300ms ease-out;
		}
		.drum:not(.opening) .stage:not(.dragging) .panel:hover img {
			scale: 1.05;
		}
	}
	/* The name across the middle of its panel as the work's own site shows it: its logo, or the
	   name in its font, on a plate of that site's header colour, so it reads over any screenshot. */
	.cap {
		position: absolute;
		inset: 50% 0 auto;
		translate: 0 -50%;
		display: flex;
		justify-content: center;
		margin: 0;
		pointer-events: none;
		transition: opacity 260ms ease-out;
	}
	.plate {
		display: flex;
		align-items: center;
		justify-content: center;
		max-width: calc(var(--pw) - 1rem);
		padding: 0.7rem 0.9rem;
		border-radius: 0.5rem;
		/* A faint light rim keeps a dark plate apart from a dark screenshot. */
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.14),
			0 1px 2px rgb(0 0 0 / 0.3),
			0 10px 28px rgb(0 0 0 / 0.35);
	}
	.logo {
		display: block;
		width: min(calc(var(--lh) * var(--ratio)), calc(var(--pw) - 2.8rem));
		height: auto;
		-webkit-user-drag: none;
	}
	.word {
		display: block;
		text-align: center;
		text-wrap: balance;
		line-height: 1.05;
	}
	/* Brobobber's header: Saira, extra bold and wide, in capitals. */
	.brobobber {
		font-family: 'Saira Variable', sans-serif;
		font-weight: 800;
		font-stretch: 118%;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		font-size: min(1.3rem, calc(var(--pw) / 8.5));
		color: #ebebea;
	}
	/* Марина Finance: Yeseva One, white on the site's red. */
	.marina {
		font-family: 'Yeseva One', Georgia, serif;
		font-size: min(1.5rem, calc(var(--pw) / 7));
		color: #fff;
	}
	@media (max-width: 639px) {
		.plate {
			max-width: calc(var(--pw) - 0.5rem);
			padding: 0.45rem 0.5rem;
			border-radius: 0.375rem;
		}
		.logo {
			width: min(calc(var(--lh) * var(--ratio) * 0.7), calc(var(--pw) - 1.5rem));
		}
	}

	/* The list of works over the drum's lower edge: a fade keeps it readable over the captions of
	   the swollen edge panels. Full width, text on the site's container edges. */
	.bar {
		position: absolute;
		inset: auto 0 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 1.5rem;
		padding: 1.5rem max(1rem, env(safe-area-inset-right)) max(0.75rem, env(safe-area-inset-bottom))
			max(1rem, env(safe-area-inset-left));
		background: linear-gradient(to top, var(--color-hall) 60%, transparent);
	}
	@media (min-width: 640px) {
		.bar {
			padding-inline: max(2.5rem, calc((100% - var(--container-site)) / 2 + 2.5rem));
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
