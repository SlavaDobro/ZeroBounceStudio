<script lang="ts">
	import { page } from '$app/state';
	import { site } from '#lib/config/site.ts';

	let {
		title,
		description = site.description,
		noindex = false
	}: { title: string; description?: string; noindex?: boolean } = $props();
	const canonical = $derived(site.url ? site.url + page.url.pathname : '');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content={site.locale} />
	<meta property="og:site_name" content={site.name} />
	{#if canonical}
		<link rel="canonical" href={canonical} />
		<meta property="og:url" content={canonical} />
	{/if}
	{#if noindex}<meta name="robots" content="noindex, nofollow" />{/if}
</svelte:head>
