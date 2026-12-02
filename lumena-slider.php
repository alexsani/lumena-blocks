<?php
/**
 * Plugin Name:       Lumena Slider
 * Description:       Gutenberg block to build sliders where every slide is a "page" that can contain any other block.
 * Version:           2.0.1
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       lumena-slider
 *
 * @package LumenaSlider
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'LUMENA_SLIDER_VERSION', '2.0.1' );

/**
 * Registers the Slider and Slide blocks.
 */
function lumena_slider_register_blocks() {
	// Shared editor helpers (responsive fields), a dependency of both editor scripts.
	$asset = include __DIR__ . '/blocks/shared/responsive.asset.php';
	wp_register_script(
		'lumena-slider-editor-shared',
		plugins_url( 'blocks/shared/responsive.js', __FILE__ ),
		$asset['dependencies'],
		$asset['version'],
		false
	);

	register_block_type( __DIR__ . '/blocks/slider' );
	register_block_type( __DIR__ . '/blocks/slide' );
}
add_action( 'init', 'lumena_slider_register_blocks' );

/**
 * Loads the slider stylesheet in the editor sidebar too, so the transition
 * preview in the block settings uses the same styles as the frontend.
 */
function lumena_slider_editor_assets() {
	wp_enqueue_style( 'lumena-slider-style' );
}
add_action( 'enqueue_block_editor_assets', 'lumena_slider_editor_assets' );
