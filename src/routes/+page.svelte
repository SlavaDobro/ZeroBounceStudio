<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import Header from '#lib/components/Header.svelte';
	import Reel from '#lib/components/Reel.svelte';
	import Cursor from '#lib/components/Cursor.svelte';
	import HeroMark from '#lib/components/HeroMark.svelte';

	/** The whole page is one screen: the name, the reel and its caption share the window's height
	 * with one spacing step between them (a little over 3% of the height, 16–40 px). */
	let screenH = $state(0);
	let mainH = $state(0);
	let heroH = $state(0);
	const gap = $derived(Math.round(Math.min(40, Math.max(16, screenH * 0.035))));
	/** Height left for the reel and its caption under the name. */
	const room = $derived(mainH && heroH ? mainH - heroH - gap : Infinity);
</script>

<Seo title="Zero Bounce Studio — сайты для компаний" />

<div class="screen" bind:clientHeight={screenH} style:--gap="{gap}px">
	<a class="skip" href="#main">Перейти к содержимому</a>
	<Header />
	<Cursor />

	<main id="main" bind:clientHeight={mainH}>
		<section class="hero wrap" bind:clientHeight={heroH}>
			<div class="enter"><HeroMark /></div>
			<h1 class="sr-only">Zero Bounce Studio: делаем сайты, с&nbsp;которых не&nbsp;уходят</h1>
		</section>

		<section id="works" aria-label="Работы">
			<Reel {room} {gap} />
		</section>
	</main>
</div>

<style>
	.skip {
		position: absolute;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 60;
		padding: 0.6rem 1rem;
		border-radius: 999px;
		background: var(--color-screen);
		color: var(--color-hall);
		font-weight: 500;
		translate: 0 -200%;
	}
	.skip:focus-visible {
		translate: none;
	}
	.wrap {
		max-width: var(--container-site);
		margin-inline: auto;
		padding-inline: max(1rem, env(safe-area-inset-left));
	}
	@media (min-width: 640px) {
		.wrap {
			padding-inline: 2.5rem;
		}
	}

	/* One screen, nothing to scroll: header, the name, then the reel takes the rest. */
	.screen {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		height: 100svh;
		height: 100dvh;
		overflow: hidden;
	}
	/* The name, the reel and its caption one spacing step apart; when the reel is narrower than the
	   height allows (phones), the block sits in the middle and the spare height goes above and below. */
	main {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 0;
	}
	.hero {
		padding-top: var(--gap);
	}
	#works {
		padding-bottom: var(--gap);
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* One entrance: the name rises in, then the ball drops into place. */
	@media (prefers-reduced-motion: no-preference) {
		:global(html.js) .enter {
			animation: enter 300ms ease-out both;
		}
	}
	@keyframes enter {
		from {
			opacity: 0;
			filter: blur(4px);
			translate: 0 12px;
		}
	}
</style>
