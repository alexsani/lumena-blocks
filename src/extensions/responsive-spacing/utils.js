/**
 * Responsive spacing: helpers shared by the controls and the editor styles.
 */

import { isSafeCssValue } from '../../shared/css-value';

export const DEVICE_KEYS = [ 'tablet', 'mobile' ];
export const PROPERTIES = [ 'padding', 'margin' ];
export const SIDES = [ 'top', 'right', 'bottom', 'left' ];

/**
 * Whether a block type supports a spacing property.
 *
 * @param {Object} supports Block supports.
 * @param {string} property `padding` or `margin`.
 * @return {boolean} Whether it is supported.
 */
export function supportsProperty( supports, property ) {
	return !! supports?.spacing?.[ property ];
}

/**
 * Sides of a spacing property allowed by the block supports.
 *
 * @param {Object} supports Block supports.
 * @param {string} property `padding` or `margin`.
 * @return {?string[]} Sides, or undefined for all of them.
 */
export function supportedSides( supports, property ) {
	const support = supports?.spacing?.[ property ];
	return Array.isArray( support ) ? support : undefined;
}

/**
 * Converts a spacing value to CSS: presets become custom properties.
 *
 * @param {string} value Spacing value, such as `20px` or `var:preset|spacing|40`.
 * @return {string} CSS value, or an empty string if not valid.
 */
export function toCss( value ) {
	const string = String( value ?? '' );
	const preset = /^var:preset\|spacing\|([a-z0-9-]+)$/.exec( string );
	if ( preset ) {
		return `var(--wp--preset--spacing--${ preset[ 1 ] })`;
	}
	return isSafeCssValue( string ) ? string : '';
}

/**
 * Removes the empty sides, properties and devices.
 *
 * @param {Object} spacing Responsive spacing.
 * @return {?Object} Cleaned spacing, or undefined if empty.
 */
export function clean( spacing ) {
	const result = {};
	DEVICE_KEYS.forEach( ( device ) => {
		PROPERTIES.forEach( ( property ) => {
			SIDES.forEach( ( side ) => {
				const value = spacing?.[ device ]?.[ property ]?.[ side ];
				if ( value || 0 === value ) {
					result[ device ] ??= {};
					result[ device ][ property ] ??= {};
					result[ device ][ property ][ side ] = value;
				}
			} );
		} );
	} );
	return Object.keys( result ).length ? result : undefined;
}

/**
 * CSS declarations of a device.
 *
 * @param {Object} values Values of the device: padding and margin.
 * @return {string} Declarations.
 */
export function declarations( values ) {
	let css = '';
	PROPERTIES.forEach( ( property ) => {
		SIDES.forEach( ( side ) => {
			const value = toCss( values?.[ property ]?.[ side ] );
			if ( value ) {
				css += `${ property }-${ side }:${ value } !important;`;
			}
		} );
	} );
	return css;
}
