/**
 * Block icons of Lumena Blocks.
 *
 * Every block has its own icon, drawn on a 24px grid with solid shapes (the
 * editor fills block icons with the current color), in the Lumena color. The
 * block category shows the plugin logo (assets/icon.svg), shared by free and
 * Pro blocks.
 */

import { updateCategory } from '@wordpress/blocks';
import { Path, Rect, SVG } from '@wordpress/primitives';

/**
 * Lumena color: the blue of the plugin logo, with a contrast of about 5:1 on
 * white, above the 3:1 required for icons.
 */
export const LUMENA_COLOR = '#1C6BD8';

/**
 * Plugin logo at 24px: the white L of two blocks on the blue square, without
 * the gradient of assets/icon.svg.
 */
const logo = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Rect width="24" height="24" rx="5.25" fill={ LUMENA_COLOR } />
		<Rect x="4.9" y="4.7" width="4.9" height="14.1" fill="#fff" />
		<Rect x="10.7" y="14.1" width="8.6" height="4.7" fill="#fff" />
	</SVG>
);

/**
 * Icon block: four outlined shapes, two rounded squares above a triangle and
 * a circle. Outlines are drawn as even-odd fills, since the editor fills
 * block icons.
 */
const icon = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M5.5 3.5h4A1.5 1.5 0 0 1 11 5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 4 9V5a1.5 1.5 0 0 1 1.5-1.5zM5.5 5v4h4V5zM14.5 3.5h4A1.5 1.5 0 0 1 20 5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 13 9V5a1.5 1.5 0 0 1 1.5-1.5zM14.5 5v4h4V5z"
		/>
		<Path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M7.5 13.5l4 7h-8zM7.5 16.5L6.1 19h2.8z"
		/>
		<Path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M16.5 13.5a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7zM16.5 15a2 2 0 1 0 0 4a2 2 0 1 0 0-4z"
		/>
	</SVG>
);

/**
 * Returns a block icon in the Lumena color.
 *
 * @param {Element} src SVG element.
 * @return {{src: Element, foreground: string}} Block icon.
 */
const withColor = ( src ) => ( { src, foreground: LUMENA_COLOR } );

export const blockIcons = {
	icon: withColor( icon ),
};

// The category is registered on the server; its icon is set here.
updateCategory( 'lumena', { icon: logo } );
