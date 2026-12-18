/**
 * Works shown in the portfolio, in page order.
 *
 * Each work has a «shot»: screenshots of the first screen of its site, desktop (1440×900) and
 * phone (390×844). Shot.svelte draws the shot at the size of the visitor's window; the card shows
 * it scaled down, and on click the projector grows it to the whole window before the browser opens
 * the site. Because the shot is the site's real first screen, the hand-off is nearly seamless.
 *
 * New work: `node art/shoot.mjs <slug> <url>`, `python art/convert.py <slug>`, a device mockup with a
 * green screen in art/mockups/<slug>-1.png, `python art/compose.py <slug>`, then add it here.
 */
import brobobberDesktop from '#lib/assets/works/brobobber-desktop.webp';
import brobobberDesktop720 from '#lib/assets/works/brobobber-desktop-720.webp';
import brobobberMobile from '#lib/assets/works/brobobber-mobile.webp';
import transoffDesktop from '#lib/assets/works/transoff-desktop.webp';
import transoffDesktop720 from '#lib/assets/works/transoff-desktop-720.webp';
import transoffMobile from '#lib/assets/works/transoff-mobile.webp';
import novozhilovaDesktop from '#lib/assets/works/novozhilova-desktop.webp';
import novozhilovaDesktop720 from '#lib/assets/works/novozhilova-desktop-720.webp';
import novozhilovaMobile from '#lib/assets/works/novozhilova-mobile.webp';
import nesonDesktop from '#lib/assets/works/ne-son-desktop.webp';
import nesonDesktop720 from '#lib/assets/works/ne-son-desktop-720.webp';
import nesonMobile from '#lib/assets/works/ne-son-mobile.webp';
import brobobberReel from '#lib/assets/works/brobobber-reel.webp';
import brobobberReel800 from '#lib/assets/works/brobobber-reel-800.webp';
import transoffReel from '#lib/assets/works/transoff-reel.webp';
import transoffReel800 from '#lib/assets/works/transoff-reel-800.webp';
import novozhilovaReel from '#lib/assets/works/novozhilova-reel.webp';
import novozhilovaReel800 from '#lib/assets/works/novozhilova-reel-800.webp';
import nesonReel from '#lib/assets/works/ne-son-reel.webp';
import nesonReel800 from '#lib/assets/works/ne-son-reel-800.webp';
import ilabDesktop from '#lib/assets/works/ilab-clinic-desktop.webp';
import ilabDesktop720 from '#lib/assets/works/ilab-clinic-desktop-720.webp';
import ilabMobile from '#lib/assets/works/ilab-clinic-mobile.webp';
import ilabReel from '#lib/assets/works/ilab-clinic-reel.webp';
import ilabReel800 from '#lib/assets/works/ilab-clinic-reel-800.webp';
import cvetlandDesktop from '#lib/assets/works/cvetland-desktop.webp';
import cvetlandDesktop720 from '#lib/assets/works/cvetland-desktop-720.webp';
import cvetlandMobile from '#lib/assets/works/cvetland-mobile.webp';
import cvetlandReel from '#lib/assets/works/cvetland-reel.webp';
import cvetlandReel800 from '#lib/assets/works/cvetland-reel-800.webp';
import reelScreens from '#lib/assets/works/reel.json';
import type { Theme } from '#lib/theme.ts';

export type Work = {
	slug: string;
	/** Brand name as on the site. */
	name: string;
	/** What the company does, in a few words. */
	kind: string;
	year: number;
	/** The work's site: GitHub Pages now, <name>.zerobounce.ru later. */
	url: string;
	shot: {
		/** 1440×900 screenshot and its 720px copy. */
		desktop: string;
		desktopSmall: string;
		/** 390×844 screenshot at 2x. */
		mobile: string;
		/** Color at the top of the site: shown while the screenshot loads. */
		bg: string;
	};
	/** Light the screen throws into the hall while this work is on it. */
	glow: string;
	/** The site's own palette: the page takes it while this work is in the middle of the reel. */
	theme: Theme;
	/** Panel in the reel: a device showing the site (art/compose.py) and where its screen is. */
	reel: {
		image: string;
		imageSmall: string;
		screen: { x: number; y: number; w: number; h: number };
	};
};

export const works: Work[] = [
	{
		slug: 'brobobber',
		name: 'Brobobber',
		kind: 'Кастом-ателье мотоциклов',
		year: 2026,
		url: 'https://slavadobro.github.io/brobobber/',
		shot: {
			desktop: brobobberDesktop,
			desktopSmall: brobobberDesktop720,
			mobile: brobobberMobile,
			bg: '#161616'
		},
		glow: '#d0452c',
		theme: {
			hall: '#141414',
			seat: '#1f1e1d',
			line: '#45403b',
			screen: '#f2efe9',
			dim: '#aaa39a',
			visit: '#e2593d',
			visitFill: '#c9402a',
			visitHover: '#b5361f',
			onVisit: '#ffffff'
		},
		reel: { image: brobobberReel, imageSmall: brobobberReel800, screen: reelScreens['brobobber'] }
	},
	{
		slug: 'transoff',
		name: 'Трансофф',
		kind: 'Грузоперевозки для бизнеса',
		year: 2026,
		url: 'https://slavadobro.github.io/transoff/',
		shot: {
			desktop: transoffDesktop,
			desktopSmall: transoffDesktop720,
			mobile: transoffMobile,
			bg: '#0b1a5c'
		},
		glow: '#2f55e0',
		theme: {
			hall: '#0b1a5c',
			seat: '#132474',
			line: '#3a4fae',
			screen: '#ffffff',
			dim: '#bcc6f2',
			visit: '#ffffff',
			visitFill: '#ffffff',
			visitHover: '#e2e7ff',
			onVisit: '#0b1a5c'
		},
		reel: { image: transoffReel, imageSmall: transoffReel800, screen: reelScreens['transoff'] }
	},
	{
		slug: 'novozhilova',
		name: 'Марина Finance',
		kind: 'Управленческий учёт в 1С',
		year: 2026,
		url: 'https://slavadobro.github.io/Novozhilova/',
		shot: {
			desktop: novozhilovaDesktop,
			desktopSmall: novozhilovaDesktop720,
			mobile: novozhilovaMobile,
			bg: '#d3343b'
		},
		glow: '#e0343c',
		theme: {
			hall: '#c9252e',
			seat: '#b71f27',
			line: '#f0989c',
			screen: '#ffffff',
			dim: '#ffeeee',
			visit: '#ffffff',
			visitFill: '#ffffff',
			visitHover: '#ffe2e3',
			onVisit: '#a81c24'
		},
		reel: {
			image: novozhilovaReel,
			imageSmall: novozhilovaReel800,
			screen: reelScreens['novozhilova']
		}
	},
	{
		slug: 'ne-son',
		name: 'Не сон',
		kind: 'Галерея декоративно-прикладного искусства',
		year: 2026,
		url: 'https://slavadobro.github.io/ne-son/',
		shot: {
			desktop: nesonDesktop,
			desktopSmall: nesonDesktop720,
			mobile: nesonMobile,
			bg: '#f8f6ee'
		},
		glow: '#e8dfc8',
		theme: {
			hall: '#f8f6ee',
			seat: '#efeadf',
			line: '#b8ab9c',
			screen: '#2b1416',
			dim: '#6b5b56',
			visit: '#2b1416',
			visitFill: '#2b1416',
			visitHover: '#4a2a2d',
			onVisit: '#f8f6ee',
			light: true
		},
		reel: { image: nesonReel, imageSmall: nesonReel800, screen: reelScreens['ne-son'] }
	},
	{
		slug: 'ilab-clinic',
		name: 'ИмиджЛаб',
		kind: 'Медицинский центр в Нижнем Новгороде',
		year: 2026,
		url: 'https://slavadobro.github.io/ilab-clinic/',
		shot: {
			desktop: ilabDesktop,
			desktopSmall: ilabDesktop720,
			mobile: ilabMobile,
			bg: '#fafafb'
		},
		glow: '#c9d6ff',
		theme: {
			hall: '#f1f3f9',
			seat: '#ffffff',
			line: '#c9d0e2',
			screen: '#141b38',
			dim: '#5b6378',
			visit: '#1d48f0',
			visitFill: '#1d48f0',
			visitHover: '#1539c9',
			onVisit: '#ffffff',
			light: true
		},
		reel: { image: ilabReel, imageSmall: ilabReel800, screen: reelScreens['ilab-clinic'] }
	},
	{
		slug: 'cvetland',
		name: 'Cvetland',
		kind: 'Доставка цветов в Астане',
		year: 2026,
		url: 'https://slavadobro.github.io/cvetland/',
		shot: {
			desktop: cvetlandDesktop,
			desktopSmall: cvetlandDesktop720,
			mobile: cvetlandMobile,
			bg: '#3f1f27'
		},
		glow: '#e8b9c0',
		theme: {
			hall: '#f5efe6',
			seat: '#fbf8f3',
			line: '#d6c6b4',
			screen: '#241418',
			dim: '#5c4a4d',
			visit: '#6b1a2b',
			visitFill: '#6b1a2b',
			visitHover: '#2e0b14',
			onVisit: '#fbf8f3',
			light: true
		},
		reel: { image: cvetlandReel, imageSmall: cvetlandReel800, screen: reelScreens['cvetland'] }
	}
];
