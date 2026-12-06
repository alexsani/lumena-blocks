/**
 * Block icons of Lumena Blocks.
 *
 * Every block has its own icon, drawn on a 24px grid with solid shapes (the
 * editor fills block icons with the current color), in the Lumena color. The
 * block category shows the plugin logo (assets/icon.svg), shared by free and
 * Pro blocks.
 */

import { updateCategory } from '@wordpress/blocks';
import { Circle, Path, Rect, SVG } from '@wordpress/primitives';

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
 * Icon block: a four-point sparkle with a small one beside it.
 */
const icon = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path d="M10 3.5l1.9 5.6 5.6 1.9-5.6 1.9L10 18.5l-1.9-5.6L2.5 11l5.6-1.9z" />
		<Path d="M18 14.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" />
	</SVG>
);

/**
 * Slider block: a slide with arrows and dots.
 */
const slider = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 1.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5h14a.5.5 0 0 0 .5-.5V6a.5.5 0 0 0-.5-.5z"
		/>
		<Path d="M9 8l-2.5 2.5L9 13zM15 8l2.5 2.5L15 13z" />
		<Circle cx="8.5" cy="20" r="1" />
		<Circle cx="12" cy="20" r="1.25" />
		<Circle cx="15.5" cy="20" r="1" />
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
	slider: withColor( slider ),
};

// The category is registered on the server; its icon is set here.
updateCategory( 'lumena', { icon: logo } );
