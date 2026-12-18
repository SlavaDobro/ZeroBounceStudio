<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import Header from '#lib/components/Header.svelte';
	import Reel from '#lib/components/Reel.svelte';
	import Cursor from '#lib/components/Cursor.svelte';
	import HeroMark from '#lib/components/HeroMark.svelte';
</script>

<Seo title="Zero Bounce Studio — сайты для компаний" />

<a class="skip" href="#main">Перейти к содержимому</a>
<Header />
<Cursor />

<main id="main">
	<section class="hero wrap">
		<div class="enter"><HeroMark /></div>
		<h1 class="sr-only">Zero Bounce Studio: делаем сайты, с&nbsp;которых не&nbsp;уходят</h1>
	</section>

	<section id="works" class="section" aria-label="Работы">
		<Reel />
	</section>
</main>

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

	/* The name over the reel: both on the first screen, so the name takes the colours of the work
	   in the middle of the reel together with the rest of the page. */
	.hero {
		padding-block: 6rem 0;
	}
	@media (max-width: 639px) {
		.hero {
			padding-top: 4.5rem;
		}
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

	.section {
		padding-block: 5rem;
	}
	@media (min-width: 1024px) {
		.section {
			padding-block: 8rem;
		}
	}
	#works {
		padding-top: 2rem;
	}
</style>
