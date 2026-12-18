<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import Header from '#lib/components/Header.svelte';
	import Reel from '#lib/components/Reel.svelte';
	import Cursor from '#lib/components/Cursor.svelte';
	import HeroMark from '#lib/components/HeroMark.svelte';
	import { site } from '#lib/config/site.ts';
</script>

<Seo title="Zero Bounce Studio — сайты для компаний" />

<a class="skip" href="#main">Перейти к содержимому</a>
<Header />
<Cursor />

<main id="main">
	<section class="hero wrap">
		<div class="enter"><HeroMark /></div>
		<div class="hero-row">
			<h1 class="hero-title enter">Делаем сайты, с&nbsp;которых не&nbsp;уходят</h1>
			<div class="hero-side">
				<p class="hero-lead enter">
					Zero Bounce Studio проектирует и запускает сайты для компаний. Сначала структура и тексты,
					потом дизайн сразу для компьютера и телефона, затем демо на тестовом адресе и запуск.
				</p>
				<div class="hero-actions enter">
					<a class="btn primary" href={site.telegram} rel="noopener">Обсудить проект</a>
					<a class="btn" href="#works">Смотреть работы</a>
				</div>
			</div>
		</div>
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

	.hero {
		display: grid;
		align-content: end;
		gap: 2.5rem;
		min-height: min(92svh, 60rem);
		padding-block: 6rem 2rem;
	}
	@media (max-width: 639px) {
		.hero {
			gap: 2rem;
			padding-top: 4.5rem;
		}
	}
	.hero-row {
		display: grid;
		gap: 1.5rem;
		padding-top: 2rem;
		border-top: 1px solid var(--color-line);
	}
	@media (min-width: 900px) {
		.hero-row {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 3rem;
			align-items: start;
		}
	}
	.hero-title {
		max-width: 16ch;
		margin: 0;
		font-size: clamp(1.75rem, 3.4vw, 2.75rem);
		font-weight: 400;
		line-height: 1.12;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.hero-side {
		display: grid;
		gap: 1.5rem;
	}
	.hero-lead {
		max-width: 38rem;
		margin: 0;
		color: var(--color-dim);
		font-size: var(--text-lg);
		line-height: var(--text-lg--line-height);
	}
	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	/* One orchestrated entrance: title, lead, actions, 100ms apart. */
	@media (prefers-reduced-motion: no-preference) {
		:global(html.js) .enter {
			animation: enter 300ms ease-out both;
		}
		:global(html.js) .hero-title {
			animation-duration: 450ms;
		}
		:global(html.js) .hero-lead {
			animation-delay: 100ms;
		}
		:global(html.js) .hero-actions {
			animation-delay: 200ms;
		}
	}
	@keyframes enter {
		from {
			opacity: 0;
			filter: blur(4px);
			translate: 0 12px;
		}
	}

	.btn {
		display: inline-flex;
		align-items: center;
		min-height: 3rem;
		padding: 0.75rem 1.4rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		color: var(--color-screen);
		font-size: var(--text-base);
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color 150ms ease-out,
			border-color 150ms ease-out,
			scale 150ms ease-out;
	}
	.btn:active {
		scale: 0.96;
	}
	.btn.primary {
		border-color: transparent;
		background: var(--color-visit-fill);
		color: var(--color-on-visit);
	}
	@media (hover: hover) {
		.btn:hover {
			border-color: var(--color-dim);
		}
		.btn.primary:hover {
			background: var(--color-visit-hover);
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
