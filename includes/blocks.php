<?php
/**
 * Block registration.
 *
 * Every block lives in its own folder under src/blocks/ and is compiled to
 * build/blocks/ by @wordpress/scripts, which also writes
 * build/blocks/blocks-manifest.php: the metadata of all the blocks in a
 * single PHP array, read once per request.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the free blocks from their manifest.
 *
 * @see https://make.wordpress.org/core/2025/03/13/more-efficient-block-type-registration-in-6-8/
 */
function lumena_blocks_register_blocks() {
	$manifest = LUMENA_BLOCKS_DIR . 'build/blocks/blocks-manifest.php';
	if ( ! file_exists( $manifest ) ) {
		return;
	}
	wp_register_block_types_from_metadata_collection( LUMENA_BLOCKS_DIR . 'build/blocks', $manifest );
}
add_action( 'init', 'lumena_blocks_register_blocks' );

/**
 * Adds the Lumena category to the block inserter, shared by the free and
 * the Pro blocks.
 *
 * @param array[] $categories Block categories.
 * @return array[] Block categories with Lumena first.
 */
function lumena_blocks_register_category( $categories ) {
	array_unshift(
		$categories,
		array(
			'slug'  => 'lumena',
			'title' => __( 'Lumena', 'lumena-blocks' ),
			'icon'  => null,
		)
	);
	return $categories;
}
add_filter( 'block_categories_all', 'lumena_blocks_register_category' );
