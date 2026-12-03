<?php
/**
 * Mega Menu: the "Menu" template part area and the Navigation block support.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Adds the "Menu" template part area. Its template parts hold the content
 * of the mega menu panels and are edited in the Site Editor like the header
 * and the footer.
 *
 * @param array $areas Template part areas.
 * @return array
 */
function lumena_mega_menu_template_part_area( $areas ) {
	$areas[] = array(
		'area'        => 'menu',
		'label'       => _x( 'Menu', 'template part area', 'lumena-blocks' ),
		'description' => __( 'Content of a mega menu panel, opened from a Mega Menu item of the Navigation block.', 'lumena-blocks' ),
		'icon'        => 'layout',
		'area_tag'    => 'div',
	);
	return $areas;
}
add_filter( 'default_wp_template_part_areas', 'lumena_mega_menu_template_part_area' );

/**
 * Lets the Navigation block accept the Mega Menu block.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_type Block type name.
 * @return array
 */
function lumena_mega_menu_navigation_allowed_blocks( $args, $block_type ) {
	if ( 'core/navigation' === $block_type && ! empty( $args['allowed_blocks'] ) && is_array( $args['allowed_blocks'] ) ) {
		$args['allowed_blocks'][] = 'lumena/mega-menu';
	}
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_mega_menu_navigation_allowed_blocks', 10, 2 );
