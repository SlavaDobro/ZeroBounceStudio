import transoff from '#lib/assets/logos/transoff.svg';
import neSon from '#lib/assets/logos/ne-son.svg';
import ilabClinic from '#lib/assets/logos/ilab-clinic.png';
import cvetland from '#lib/assets/logos/cvetland.svg';

/**
 * Each work's name as its own site shows it in the header: the logo file, or the name in the
 * site's font. `plate` is that header's background, so the logo keeps its own colours and reads
 * the same over any part of the screenshot.
 */
export type Logo = { plate: string } & (
	{ src: string; ratio: number; height: number } | { text: string; look: 'brobobber' | 'marina' }
);

export const logos: Record<string, Logo> = {
	brobobber: { plate: '#161616', text: 'Brobobber', look: 'brobobber' },
	transoff: { plate: '#0b1a5c', src: transoff, ratio: 3470 / 463, height: 22 },
	novozhilova: { plate: '#d3343b', text: 'Марина Finance', look: 'marina' },
	'ne-son': { plate: '#f9f7ef', src: neSon, ratio: 600 / 147, height: 34 },
	'ilab-clinic': { plate: '#ffffff', src: ilabClinic, ratio: 480 / 107, height: 30 },
	cvetland: { plate: '#f5efe6', src: cvetland, ratio: 206 / 40, height: 30 }
};
