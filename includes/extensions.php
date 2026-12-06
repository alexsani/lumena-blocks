<?php
/**
 * Block extensions: features added to every block that supports them, core
 * blocks included. Each one has a PHP file in includes/extensions/ and its
 * editor code in src/extensions/, compiled to a single script.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/extensions/responsive-spacing.php';
require_once __DIR__ . '/extensions/visibility.php';

/**
 * Loads the editor script of the block extensions.
 */
function lumena_blocks_extensions_editor_assets() {
	$asset_file = LUMENA_BLOCKS_DIR . 'build/extensions/index.asset.php';
	if ( ! file_exists( $asset_file ) ) {
		return;
	}
	$asset = include $asset_file;
	wp_enqueue_script(
		'lumena-blocks-extensions',
		LUMENA_BLOCKS_URL . 'build/extensions/index.js',
		$asset['dependencies'],
		$asset['version'],
		// In the head, so the extensions are ready before the blocks are registered.
		false
	);
	wp_set_script_translations( 'lumena-blocks-extensions', 'lumena-blocks' );
}
add_action( 'enqueue_block_editor_assets', 'lumena_blocks_extensions_editor_assets' );
