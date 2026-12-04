<?php
/**
 * Device visibility: any block can be hidden on desktop, tablet (≤ 1024px)
 * or mobile (≤ 600px).
 *
 * Attribute lumenaVisibility (object): { desktop: bool, tablet: bool,
 * mobile: bool }, true where the block is hidden. The block stays in the page
 * and is hidden with CSS, so it is hidden from screen readers too. A block
 * hidden on every device is not rendered.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Adds the "hidden on" classes to a rendered block and loads their styles.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string
 */
function lumena_visibility_render( $block_content, $block ) {
	if ( '' === $block_content || empty( $block['attrs']['lumenaVisibility'] ) || ! is_array( $block['attrs']['lumenaVisibility'] ) ) {
		return $block_content;
	}
	if ( ! lumena_extensions_supports( isset( $block['blockName'] ) ? $block['blockName'] : '' ) ) {
		return $block_content;
	}

	$classes = array();
	foreach ( array( 'desktop', 'tablet', 'mobile' ) as $device ) {
		if ( ! empty( $block['attrs']['lumenaVisibility'][ $device ] ) ) {
			$classes[] = 'lumena-hide-' . $device;
		}
	}
	if ( ! $classes ) {
		return $block_content;
	}
	// Hidden everywhere: not rendered at all.
	if ( 3 === count( $classes ) ) {
		return '';
	}

	wp_enqueue_style( 'lumena-visibility' );
	return lumena_extensions_add_to_wrapper( $block_content, $classes );
}
add_filter( 'render_block', 'lumena_visibility_render', 10, 2 );
