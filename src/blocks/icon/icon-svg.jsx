/**
 * Renders an icon of a loaded set as an inline SVG.
 */

/**
 * Converts the SVG attributes of a set to React props.
 *
 * @param {Object<string, string>} attributes SVG attributes, such as `stroke-width`.
 * @return {Object<string, string>} Props, such as `strokeWidth`.
 */
function toProps( attributes ) {
	const props = {};
	Object.entries( attributes ).forEach( ( [ name, value ] ) => {
		props[ name.replace( /-([a-z])/g, ( m, c ) => c.toUpperCase() ) ] =
			value;
	} );
	return props;
}

/**
 * Inline SVG of an icon.
 *
 * The fill of the set is repeated as an inline style, which wins over CSS
 * rules such as `.components-button svg { fill: currentColor }`.
 *
 * The body comes from the generated set files, not from user input.
 *
 * @param {Object} props             Component props.
 * @param {Object} props.set         Set data: attributes and icons.
 * @param {string} props.name        Icon name.
 * @param {string} props.size        Width and height.
 * @param {number} props.rotation    Rotation in degrees.
 * @param {number} props.strokeWidth Stroke width, for the icons drawn with strokes.
 * @return {?Element} SVG element, or null if the icon is not in the set.
 */
export default function IconSvg( {
	set,
	name,
	size = '24px',
	rotation,
	strokeWidth,
} ) {
	const body = set.icons[ name ];

	if ( ! body ) {
		return null;
	}

	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			{ ...toProps( set.attributes ) }
			style={ {
				...( set.attributes.fill ? { fill: set.attributes.fill } : {} ),
				...( rotation ? { transform: `rotate(${ rotation }deg)` } : {} ),
			} }
			{ ...( strokeWidth && set.attributes[ 'stroke-width' ]
				? { strokeWidth }
				: {} ) }
			width={ size }
			height={ size }
			aria-hidden="true"
			focusable="false"
			dangerouslySetInnerHTML={ { __html: body } }
		/>
	);
}
