/**
 * Sanitizes custom SVG markup in the editor, with the same allowlist used on
 * the server by includes/pro/custom-svg.php.
 */

import { isSafeCssValue } from '../../../shared/css-value';

/**
 * Attributes allowed on the root <svg> element.
 */
const ROOT_ATTRIBUTES = [
	'viewbox',
	'fill',
	'stroke',
	'stroke-width',
	'stroke-linecap',
	'stroke-linejoin',
	'fill-rule',
	'clip-rule',
];

/**
 * Attributes allowed on every element.
 */
const COMMON_ATTRIBUTES = [
	'id',
	'class',
	'fill',
	'fill-opacity',
	'fill-rule',
	'stroke',
	'stroke-width',
	'stroke-linecap',
	'stroke-linejoin',
	'stroke-miterlimit',
	'stroke-dasharray',
	'stroke-dashoffset',
	'stroke-opacity',
	'opacity',
	'transform',
	'clip-path',
	'clip-rule',
	'mask',
];

/**
 * Allowed elements and their own attributes (lowercase).
 */
const ELEMENTS = {
	g: [],
	defs: [],
	path: [ 'd', 'pathlength' ],
	circle: [ 'cx', 'cy', 'r' ],
	ellipse: [ 'cx', 'cy', 'rx', 'ry' ],
	rect: [ 'x', 'y', 'width', 'height', 'rx', 'ry' ],
	line: [ 'x1', 'y1', 'x2', 'y2' ],
	polyline: [ 'points' ],
	polygon: [ 'points' ],
	lineargradient: [
		'x1',
		'y1',
		'x2',
		'y2',
		'gradientunits',
		'gradienttransform',
		'spreadmethod',
	],
	radialgradient: [
		'cx',
		'cy',
		'r',
		'fx',
		'fy',
		'gradientunits',
		'gradienttransform',
		'spreadmethod',
	],
	stop: [ 'offset', 'stop-color', 'stop-opacity' ],
	clippath: [ 'clippathunits' ],
	mask: [ 'maskunits', 'x', 'y', 'width', 'height' ],
};

/**
 * Removes the attributes of an element that are not in a list.
 *
 * @param {Element}  element Element.
 * @param {string[]} allowed Allowed attribute names, lowercase.
 */
function filterAttributes( element, allowed ) {
	[ ...element.attributes ].forEach( ( { name } ) => {
		if ( ! allowed.includes( name.toLowerCase() ) ) {
			element.removeAttribute( name );
		}
	} );
}

/**
 * Removes the descendants of an element that are not allowed, text included:
 * icons hold shapes only.
 *
 * @param {Element} element Element.
 */
function filterChildren( element ) {
	[ ...element.childNodes ].forEach( ( node ) => {
		const name = node.nodeName.toLowerCase();
		if ( node.nodeType !== node.ELEMENT_NODE || ! ELEMENTS[ name ] ) {
			node.remove();
			return;
		}
		filterAttributes( node, [ ...COMMON_ATTRIBUTES, ...ELEMENTS[ name ] ] );
		filterChildren( node );
	} );
}

/**
 * Sanitizes SVG markup.
 *
 * The size of the icon comes from the block, so width and height are
 * replaced by a viewBox when the SVG has none.
 *
 * @param {string} markup SVG markup.
 * @return {string} Sanitized markup, or an empty string if it is not a valid SVG.
 */
export default function sanitizeSvg( markup ) {
	const doc = new window.DOMParser().parseFromString(
		markup,
		'image/svg+xml'
	);
	const root = doc.documentElement;

	if (
		'svg' !== root.nodeName.toLowerCase() ||
		doc.getElementsByTagName( 'parsererror' ).length
	) {
		return '';
	}

	const width = parseFloat( root.getAttribute( 'width' ) );
	const height = parseFloat( root.getAttribute( 'height' ) );
	if ( ! root.hasAttribute( 'viewBox' ) && width && height ) {
		root.setAttribute( 'viewBox', `0 0 ${ width } ${ height }` );
	}

	filterAttributes( root, ROOT_ATTRIBUTES );
	// Root values are printed as attributes and, for the fill, as a style.
	[ ...root.attributes ].forEach( ( { name, value } ) => {
		if ( ! isSafeCssValue( value ) ) {
			root.removeAttribute( name );
		}
	} );
	filterChildren( root );

	if ( ! root.children.length ) {
		return '';
	}

	return new window.XMLSerializer()
		.serializeToString( root )
		.replace( />\s+</g, '><' );
}
