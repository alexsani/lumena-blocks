<?php
/**
 * Shadow: a custom shadow with its color for the blocks of Lumena Blocks.
 *
 * The values are stored in the `lumenaShadow` attribute:
 *
 *     { type: 'box' | 'drop', x, y, blur, spread, color, inset }
 *
 * `box` is the shadow of the box of the block (`box-shadow`); `drop` is the
 * shadow of what the block draws (`filter: drop-shadow()`), such as the
 * shape of an icon, which has no spread and no inset.
 *
 * On the front end the block gets a class named after its values, and the
 * rule is added as an inline style with no file to load: printed once per
 * set of values, only on the pages that use it.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Adds the `lumenaShadow` attribute to the blocks of Lumena Blocks.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_name Block name.
 * @return array Block type arguments.
 */
function lumena_blocks_shadow_attribute( $args, $block_name ) {
	if ( ! lumena_blocks_is_own_block( $block_name ) ) {
		return $args;
	}
	$args['attributes']['lumenaShadow'] = array( 'type' => 'object' );
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_blocks_shadow_attribute', 10, 2 );

/**
 * Validates a length of the shadow: a number, negative included, with a
 * unit, or 0.
 *
 * @param mixed $value Length, such as `4px`.
 * @return string Length, `0` when empty or not valid.
 */
function lumena_blocks_shadow_length( $value ) {
	return is_string( $value ) && preg_match( '/^-?\d+(\.\d+)?(px|em|rem)$/', $value ) ? $value : '0';
}

/**
 * CSS declaration of a shadow.
 *
 * @param mixed $shadow Shadow values.
 * @return string Declaration, or an empty string if there is no shadow.
 */
function lumena_blocks_shadow_declaration( $shadow ) {
	if ( ! is_array( $shadow ) || ! in_array( $shadow['type'] ?? '', array( 'box', 'drop' ), true ) ) {
		return '';
	}

	$color = isset( $shadow['color'] ) && lumena_blocks_is_safe_css_value( $shadow['color'] ) ? $shadow['color'] : 'rgba(0,0,0,0.25)';
	$x     = lumena_blocks_shadow_length( $shadow['x'] ?? '' );
	$y     = lumena_blocks_shadow_length( $shadow['y'] ?? '' );
	$blur  = lumena_blocks_shadow_length( $shadow['blur'] ?? '' );

	if ( 'drop' === $shadow['type'] ) {
		return 'filter:drop-shadow(' . $x . ' ' . $y . ' ' . $blur . ' ' . $color . ');';
	}

	$spread = lumena_blocks_shadow_length( $shadow['spread'] ?? '' );
	$inset  = ! empty( $shadow['inset'] ) ? 'inset ' : '';
	return 'box-shadow:' . $inset . $x . ' ' . $y . ' ' . $blur . ' ' . $spread . ' ' . $color . ';';
}

/**
 * Adds the shadow of a block on the front end.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string Rendered block.
 */
function lumena_blocks_render_shadow( $block_content, $block ) {
	if ( ! lumena_blocks_is_own_block( $block['blockName'] ?? '' ) || empty( $block['attrs']['lumenaShadow'] ) || '' === $block_content ) {
		return $block_content;
	}

	$declaration = lumena_blocks_shadow_declaration( $block['attrs']['lumenaShadow'] );
	if ( '' === $declaration ) {
		return $block_content;
	}

	$class = 'lumena-shadow-' . substr( md5( $declaration ), 0, 8 );
	lumena_blocks_add_inline_rule( $class, '.' . $class . '{' . $declaration . '}' );

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}
	$tags->add_class( $class );
	return $tags->get_updated_html();
}
add_filter( 'render_block', 'lumena_blocks_render_shadow', 10, 2 );
