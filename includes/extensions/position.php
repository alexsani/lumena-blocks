<?php
/**
 * Responsive position: position, offsets and z-index of the blocks of
 * Lumena Blocks, per device.
 *
 * The values are stored in the `lumenaPosition` attribute:
 *
 *     { desktop: { position, top, right, bottom, left, zIndex },
 *       tablet: { ... }, mobile: { ... } }
 *
 * Only the values that are set are stored. Mobile inherits from tablet and
 * tablet from desktop.
 *
 * On the front end the block gets a class named after its values, and the
 * rules are added as an inline style with no file to load: printed once per
 * set of values, only on the pages that use it. Tablet and mobile rules win
 * with a higher specificity, whatever their order.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Positions that can be set.
 *
 * @return string[]
 */
function lumena_blocks_positions() {
	return array( 'static', 'relative', 'absolute', 'fixed', 'sticky' );
}

/**
 * Adds the `lumenaPosition` attribute to the blocks of Lumena Blocks.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_name Block name.
 * @return array Block type arguments.
 */
function lumena_blocks_position_attribute( $args, $block_name ) {
	if ( ! lumena_blocks_is_own_block( $block_name ) ) {
		return $args;
	}
	$args['attributes']['lumenaPosition'] = array( 'type' => 'object' );
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_blocks_position_attribute', 10, 2 );

/**
 * CSS declarations of the position values of a device.
 *
 * @param mixed $values Values of the device.
 * @return string Declarations, or an empty string if no value is valid.
 */
function lumena_blocks_position_declarations( $values ) {
	if ( ! is_array( $values ) ) {
		return '';
	}

	$css = '';
	if ( isset( $values['position'] ) && in_array( $values['position'], lumena_blocks_positions(), true ) ) {
		$css .= 'position:' . $values['position'] . ';';
	}
	foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
		if ( isset( $values[ $side ] ) && lumena_blocks_is_safe_css_value( $values[ $side ] ) ) {
			$css .= $side . ':' . $values[ $side ] . ';';
		}
	}
	if ( isset( $values['zIndex'] ) && is_numeric( $values['zIndex'] ) ) {
		$css .= 'z-index:' . max( -9999, min( 9999, (int) $values['zIndex'] ) ) . ';';
	}
	return $css;
}

/**
 * Adds the position of a block on the front end.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string Rendered block.
 */
function lumena_blocks_render_position( $block_content, $block ) {
	if ( ! lumena_blocks_is_own_block( $block['blockName'] ?? '' ) || empty( $block['attrs']['lumenaPosition'] ) || ! is_array( $block['attrs']['lumenaPosition'] ) || '' === $block_content ) {
		return $block_content;
	}

	$devices = array(
		'desktop' => '',
		'tablet'  => '@media (max-width: 1024px)',
		'mobile'  => '@media (max-width: 600px)',
	);

	$rules = array();
	foreach ( $devices as $device => $media ) {
		$declarations = lumena_blocks_position_declarations( $block['attrs']['lumenaPosition'][ $device ] ?? null );
		if ( '' !== $declarations ) {
			$rules[ $device ] = $declarations;
		}
	}
	if ( ! $rules ) {
		return $block_content;
	}

	$class = 'lumena-position-' . substr( md5( wp_json_encode( $rules ) ), 0, 8 );
	$css   = '';
	$level = array(
		'desktop' => 1,
		'tablet'  => 2,
		'mobile'  => 3,
	);
	foreach ( $rules as $device => $declarations ) {
		$rule = str_repeat( '.' . $class, $level[ $device ] ) . '{' . $declarations . '}';
		$css .= '' === $devices[ $device ] ? $rule : $devices[ $device ] . '{' . $rule . '}';
	}
	lumena_blocks_add_inline_rule( $class, $css );

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}
	$tags->add_class( $class );
	return $tags->get_updated_html();
}
add_filter( 'render_block', 'lumena_blocks_render_position', 10, 2 );
