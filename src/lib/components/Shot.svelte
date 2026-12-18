<!--
	The first screen of a work's site: its screenshot, drawn to fill a window-sized box.
	Phone-width windows get the phone screenshot. The box is always the size of the visitor's
	window (in a card it is scaled down), so the media query below sees the real window and the
	card, the projector and the site agree on which screenshot to show.
	It is a picture of a site: hidden from screen readers (the card's link names the work).
-->
<script lang="ts">
	import type { Work } from '#lib/content/works.ts';

	let { work, eager = false }: { work: Work; eager?: boolean } = $props();
	const s = $derived(work.shot);
</script>

<div class="shot" style:background={s.bg} aria-hidden="true">
	<picture>
		<source media="(max-width: 600px)" srcset={s.mobile} />
		<img
			src={s.desktop}
			srcset="{s.desktopSmall} 720w, {s.desktop} 1440w"
			sizes="100vw"
			alt=""
			loading={eager ? 'eager' : 'lazy'}
			decoding="async"
			fetchpriority={eager ? 'high' : undefined}
			draggable="false"
		/>
	</picture>
</div>

<style>
	.shot {
		position: absolute;
		inset: 0;
		overflow: hidden;
		user-select: none;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		/* Keep the header of the site in view whatever the window's proportions. */
		object-position: top center;
	}
</style>
