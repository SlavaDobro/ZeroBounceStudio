<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import Header from '#lib/components/Header.svelte';
	import Cursor from '#lib/components/Cursor.svelte';
	import Drum from '#lib/components/Drum.svelte';
</script>

<Seo
	title="Работы — Zero Bounce Studio"
	description="Сайты, которые сделала Zero Bounce Studio: Brobobber, Трансофф, Марина Finance, Не сон, ИмиджЛаб и Cvetland."
/>

<div class="screen">
	<a class="skip" href="#main">Перейти к содержимому</a>
	<Header />
	<Cursor />
	<main id="main">
		<h1 class="sr-only">Работы Zero Bounce Studio</h1>
		<Drum />
	</main>
</div>

<style>
	/* The drum fills the window under the header: one screen, nothing to scroll. */
	.screen {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		height: 100svh;
		height: 100dvh;
		overflow: hidden;
	}
	main {
		min-height: 0;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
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
</style>
