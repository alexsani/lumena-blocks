<?php
/**
 * Plugin Name:       Lumena Blocks
 * Description:       Blocks for the Lumena theme and any block theme: a slider and carousel where every slide can hold any block, a mega menu for the Navigation block, and entrance animations, device visibility and tablet and mobile values for every block.
 * Version:           3.2.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       lumena-blocks
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'LUMENA_BLOCKS_VERSION', '3.2.0' );

require_once __DIR__ . '/inc/slider.php';
require_once __DIR__ . '/inc/mega-menu.php';
require_once __DIR__ . '/inc/extensions.php';
require_once __DIR__ . '/inc/animation.php';
require_once __DIR__ . '/inc/visibility.php';
require_once __DIR__ . '/inc/responsive.php';

/**
 * Registers the blocks: Slider, Slide and Mega Menu.
 */
function lumena_blocks_register() {
	// Shared editor helpers (responsive fields), a dependency of the slider editor scripts.
	$asset = include __DIR__ . '/blocks/shared/responsive.asset.php';
	wp_register_script(
		'lumena-blocks-editor-shared',
		plugins_url( 'blocks/shared/responsive.js', __FILE__ ),
		$asset['dependencies'],
		$asset['version'],
		false
	);

	register_block_type( __DIR__ . '/blocks/slider' );
	register_block_type( __DIR__ . '/blocks/slide' );
	register_block_type( __DIR__ . '/blocks/mega-menu' );
}
add_action( 'init', 'lumena_blocks_register' );
