<script lang="ts">
	import { site } from '#lib/config/site.ts';
	import { page } from '$app/state';
	import { link } from '#lib/link.ts';

	const nav = [{ label: 'Работы', href: '/#works' }];
	/** Two versions of the works: the reel on the home page and the drum on /v2/. */
	const v2 = $derived(page.route.id === '/v2');
</script>

<header class="bar">
	<div class="inner">
		<a class="logo" href={link('/')} aria-label="Zero Bounce Studio, на главную">
			<span class="word">Zer<span class="o" aria-hidden="true"><i></i></span> Bounce</span>
			<span class="studio">Studio</span>
		</a>
		{#if !v2}
			<nav class="nav" aria-label="Разделы">
				{#each nav as item (item.href)}
					<a href={link(item.href)}>{item.label}</a>
				{/each}
			</nav>
		{/if}
		<a class="version" href={link(v2 ? '/' : '/v2/')}>{v2 ? '1 версия' : '2 версия'}</a>
		<a class="cta" href={site.telegram} rel="noopener">
			<span class="long">Обсудить проект</span><span class="short">Написать</span>
		</a>
	</div>
</header>

<style>
	.bar {
		position: sticky;
		top: 0;
		z-index: 50;
		background: color-mix(in oklab, var(--color-hall) 86%, transparent);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
	}
	/* /v2/: while a work opens, the header rolls up and away into the drum (Drum.svelte sets
	   html[data-drum]); when the panel is back in the drum, it drops down with a small bounce. */
	@media (prefers-reduced-motion: no-preference) {
		.bar {
			transform-origin: 50% 0;
			transition:
				transform 560ms cubic-bezier(0.34, 1.45, 0.64, 1),
				opacity 240ms ease-out;
		}
		:global(html[data-drum='open']) .bar {
			opacity: 0;
			transform: perspective(700px) rotateX(-88deg);
			transition:
				transform 280ms cubic-bezier(0.32, 0.72, 0, 1),
				opacity 200ms ease-in 80ms;
		}
	}
	.inner {
		display: flex;
		align-items: center;
		gap: 2rem;
		max-width: var(--container-site);
		margin-inline: auto;
		padding: 0.9rem max(1rem, env(safe-area-inset-right)) 0.9rem
			max(1rem, env(safe-area-inset-left));
	}
	@media (min-width: 640px) {
		.inner {
			padding-inline: 2.5rem;
		}
	}
	.logo {
		display: flex;
		align-items: baseline;
		gap: 0.45rem;
		margin-inline-end: auto;
		color: var(--color-screen);
		text-decoration: none;
		white-space: nowrap;
	}
	.word {
		font-size: 1.125rem;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	/* The «o» with the Zero Bounce dot. */
	.o {
		position: relative;
		display: inline-block;
		width: 0.62em;
		height: 0.62em;
		margin-inline: 0.02em;
		border: 0.12em solid currentColor;
		border-radius: 50%;
		vertical-align: -0.02em;
	}
	.o i {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 0.2em;
		height: 0.2em;
		border-radius: 50%;
		background: var(--color-visit);
	}
	.studio {
		font-size: 0.9375rem;
		color: var(--color-dim);
	}
	/* Narrow phones: «Studio» goes under the name so the button fits. */
	@media (max-width: 419px) {
		.inner {
			gap: 0.5rem;
		}
		.logo {
			flex-direction: column;
			align-items: flex-start;
			gap: 0;
			line-height: 1.15;
		}
		.studio {
			font-size: 0.8125rem;
		}
	}
	.nav {
		display: none;
		gap: 1.75rem;
		font-size: var(--text-sm);
	}
	.nav a {
		color: var(--color-dim);
		text-decoration: none;
		transition: color 150ms ease-out;
	}
	@media (hover: hover) {
		.nav a:hover {
			color: var(--color-screen);
		}
	}
	@media (min-width: 900px) {
		.nav {
			display: flex;
		}
	}
	/* Switch between the two versions of the site: quieter than the main button. */
	.version {
		flex-shrink: 0;
		padding: 0.6rem 1rem;
		border: 1px solid var(--color-line);
		border-radius: 999px;
		color: var(--color-screen);
		font-size: var(--text-sm);
		text-decoration: none;
		white-space: nowrap;
		transition:
			border-color 150ms ease-out,
			scale 150ms ease-out;
	}
	.version:active {
		scale: 0.96;
	}
	@media (hover: hover) {
		.version:hover {
			border-color: var(--color-dim);
		}
	}
	.short {
		display: none;
	}
	/* Narrow phones: logo, version switch and the main button on one line. */
	@media (max-width: 419px) {
		.version,
		.cta {
			padding-inline: 0.85rem;
		}
		.long {
			display: none;
		}
		.short {
			display: inline;
		}
	}
	.cta {
		flex-shrink: 0;
		padding: 0.6rem 1.1rem;
		border-radius: 999px;
		background: var(--color-visit-fill);
		color: var(--color-on-visit);
		font-size: var(--text-sm);
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color 150ms ease-out,
			scale 150ms ease-out;
	}
	.cta:active {
		scale: 0.96;
	}
	@media (hover: hover) {
		.cta:hover {
			background: var(--color-visit-hover);
		}
	}
</style>
