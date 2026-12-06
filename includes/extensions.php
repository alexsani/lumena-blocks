<?php
/**
 * Block extensions: features added to the blocks of Lumena Blocks that
 * support them. Core blocks and the blocks of other plugins are never
 * changed (lumena_blocks_is_own_block()). Each one has a PHP file in includes/extensions/ and its
 * editor code in src/extensions/, compiled to a single script.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/extensions/position.php';
require_once __DIR__ . '/extensions/responsive-spacing.php';
require_once __DIR__ . '/extensions/responsive-text-align.php';
require_once __DIR__ . '/extensions/shadow.php';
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
