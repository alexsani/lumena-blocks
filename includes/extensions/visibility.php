<?php
/**
 * Responsive visibility: hide any block on desktop, tablet or mobile.
 *
 * The hidden devices are stored in the `lumenaVisibility` attribute:
 * `{ desktop: true, tablet: true, mobile: true }`, only the hidden ones.
 *
 * On the front end the block gets a class per hidden device and stays in the
 * page, hidden with CSS (from screen readers too). The rules go through the
 * style engine: printed once, only on the pages that use them. A block hidden
 * on every device is not rendered.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Media queries of the visibility classes: each device has its own range.
 *
 * @return array<string, string>
 */
function lumena_blocks_visibility_media_queries() {
	return array(
		'desktop' => '@media (min-width: 1025px)',
		'tablet'  => '@media (min-width: 601px) and (max-width: 1024px)',
		'mobile'  => '@media (max-width: 600px)',
	);
}

/**
 * Adds the `lumenaVisibility` attribute to every block.
 *
 * @param array $args Block type arguments.
 * @return array Block type arguments.
 */
function lumena_blocks_visibility_attribute( $args ) {
	$args['attributes']['lumenaVisibility'] = array( 'type' => 'object' );
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_blocks_visibility_attribute' );

/**
 * Hides a block on the devices chosen in its settings.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string Rendered block.
 */
function lumena_blocks_render_visibility( $block_content, $block ) {
	if ( empty( $block['attrs']['lumenaVisibility'] ) || ! is_array( $block['attrs']['lumenaVisibility'] ) || '' === $block_content ) {
		return $block_content;
	}

	$hidden = array_intersect_key(
		array_filter( $block['attrs']['lumenaVisibility'] ),
		lumena_blocks_visibility_media_queries()
	);
	if ( ! $hidden ) {
		return $block_content;
	}
	if ( count( $hidden ) === count( lumena_blocks_visibility_media_queries() ) ) {
		return '';
	}

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	$rules = array();
	foreach ( array_keys( $hidden ) as $device ) {
		$tags->add_class( 'lumena-hide-' . $device );
		$rules[] = array(
			'rules_group'  => lumena_blocks_visibility_media_queries()[ $device ],
			'selector'     => '.lumena-hide-' . $device,
			'declarations' => array( 'display' => 'none !important' ),
		);
	}
	wp_style_engine_get_stylesheet_from_css_rules( $rules, array( 'context' => 'block-supports' ) );

	return $tags->get_updated_html();
}
add_filter( 'render_block', 'lumena_blocks_render_visibility', 10, 2 );
