<?php
/**
 * Responsive spacing: tablet and mobile padding and margin for the blocks of
 * Lumena Blocks that support them.
 *
 * The desktop values are the ones of the core Dimensions panel. The tablet
 * and mobile values are stored in the `lumenaSpacing` attribute:
 *
 *     { tablet: { padding: { top, right, bottom, left }, margin: { ... } },
 *       mobile: { ... } }
 *
 * Only the sides that are set are stored, and they accept the same values as
 * the core controls, spacing presets included (`var:preset|spacing|40`).
 * Mobile inherits from tablet and tablet from desktop.
 *
 * On the front end the block gets a class named after its values, and the
 * CSS goes through the style engine: printed once per set of values, only on
 * the pages that use it, with no stylesheet to load. `!important` wins over
 * the inline styles of the core supports.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Media queries of the devices.
 *
 * @return array<string, string>
 */
function lumena_blocks_device_media_queries() {
	return array(
		'tablet' => '@media (max-width: 1024px)',
		'mobile' => '@media (max-width: 600px)',
	);
}

/**
 * Whether a block type supports padding or margin.
 *
 * @param array $supports Block supports.
 * @return bool
 */
function lumena_blocks_supports_spacing( $supports ) {
	return ! empty( $supports['spacing']['padding'] ) || ! empty( $supports['spacing']['margin'] );
}

/**
 * Adds the `lumenaSpacing` attribute to the blocks that support padding or
 * margin.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_name Block name.
 * @return array Block type arguments.
 */
function lumena_blocks_responsive_spacing_attribute( $args, $block_name ) {
	if ( ! lumena_blocks_is_own_block( $block_name ) ) {
		return $args;
	}
	if ( isset( $args['supports'] ) && lumena_blocks_supports_spacing( $args['supports'] ) ) {
		$args['attributes']['lumenaSpacing'] = array( 'type' => 'object' );
	}
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_blocks_responsive_spacing_attribute', 10, 2 );

/**
 * Converts a spacing value to CSS: presets become custom properties.
 *
 * @param mixed $value Spacing value, such as `20px` or `var:preset|spacing|40`.
 * @return string CSS value, or an empty string if not valid.
 */
function lumena_blocks_spacing_value( $value ) {
	if ( ! is_string( $value ) || '' === $value ) {
		return '';
	}
	if ( preg_match( '/^var:preset\|spacing\|([a-z0-9-]+)$/', $value, $match ) ) {
		return 'var(--wp--preset--spacing--' . $match[1] . ')';
	}
	return lumena_blocks_is_safe_css_value( $value ) ? $value : '';
}

/**
 * Adds the responsive spacing of a block on the front end.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string Rendered block.
 */
function lumena_blocks_render_responsive_spacing( $block_content, $block ) {
	if ( ! lumena_blocks_is_own_block( $block['blockName'] ?? '' ) || empty( $block['attrs']['lumenaSpacing'] ) || ! is_array( $block['attrs']['lumenaSpacing'] ) || '' === $block_content ) {
		return $block_content;
	}

	$spacing   = $block['attrs']['lumenaSpacing'];
	$class     = 'lumena-spacing-' . substr( md5( wp_json_encode( $spacing ) ), 0, 8 );
	$selector  = '.' . $class . '.' . $class;
	$rules     = array();
	$has_rules = false;

	foreach ( lumena_blocks_device_media_queries() as $device => $media ) {
		$declarations = array();
		foreach ( array( 'padding', 'margin' ) as $property ) {
			if ( empty( $spacing[ $device ][ $property ] ) || ! is_array( $spacing[ $device ][ $property ] ) ) {
				continue;
			}
			foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
				$value = lumena_blocks_spacing_value( $spacing[ $device ][ $property ][ $side ] ?? '' );
				if ( '' !== $value ) {
					$declarations[ $property . '-' . $side ] = $value . ' !important';
				}
			}
		}
		if ( $declarations ) {
			$rules[]   = array(
				'rules_group'  => $media,
				'selector'     => $selector,
				'declarations' => $declarations,
			);
			$has_rules = true;
		}
	}

	if ( ! $has_rules ) {
		return $block_content;
	}

	wp_style_engine_get_stylesheet_from_css_rules( $rules, array( 'context' => 'block-supports' ) );

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( $tags->next_tag() ) {
		$tags->add_class( $class );
	}
	return $tags->get_updated_html();
}
add_filter( 'render_block', 'lumena_blocks_render_responsive_spacing', 10, 2 );
