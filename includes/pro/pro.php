<?php
/**
 * Pro features: loaded only by the Pro version with a valid license or trial.
 *
 * This folder is listed in the `@fs_premium_only` header, so the free
 * version does not contain it. The Pro features are:
 *
 * - Pro blocks: one folder per block under src/pro/blocks/, compiled to
 *   build/pro/blocks/ with their own manifest.
 * - Pro attributes of free blocks: declared in lumena_blocks_pro_attributes()
 *   and added to the block metadata on the server. The editor receives the
 *   server-side definitions, so the attributes exist on both sides without
 *   touching the free block.json.
 * - Pro editor controls: src/pro/extensions/, compiled to build/pro/extensions/.
 * - Icon block: Pro icon sets, generated in build/pro/icons/, and custom
 *   icons from SVG files of the Media Library (custom-svg.php,
 *   svg-upload.php).
 * - Pro output: the filters exposed by the render.php of each free block,
 *   such as `lumena_blocks_icon`.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/custom-svg.php';
require_once __DIR__ . '/svg-upload.php';

/**
 * Registers the Pro blocks from their manifest.
 */
function lumena_blocks_pro_register_blocks() {
	$manifest = LUMENA_BLOCKS_DIR . 'build/pro/blocks/blocks-manifest.php';
	if ( ! file_exists( $manifest ) ) {
		return;
	}
	wp_register_block_types_from_metadata_collection( LUMENA_BLOCKS_DIR . 'build/pro/blocks', $manifest );
}
add_action( 'init', 'lumena_blocks_pro_register_blocks' );

/**
 * Adds the Pro icon sets of the Icon block.
 *
 * @param array $sets Icon sets by slug.
 * @return array Icon sets by slug.
 */
function lumena_blocks_pro_icon_sets( $sets ) {
	$pro = array(
		'tabler-outline'   => 'Tabler · Outline',
		'tabler-filled'    => 'Tabler · Filled',
		'phosphor-regular' => 'Phosphor · Regular',
		'phosphor-thin'    => 'Phosphor · Thin',
		'phosphor-light'   => 'Phosphor · Light',
		'phosphor-bold'    => 'Phosphor · Bold',
		'phosphor-fill'    => 'Phosphor · Fill',
		'phosphor-duotone' => 'Phosphor · Duotone',
	);
	foreach ( $pro as $slug => $label ) {
		$sets[ $slug ] = array(
			'label' => $label,
			'path'  => LUMENA_BLOCKS_DIR . 'build/pro/icons/' . $slug,
			'url'   => LUMENA_BLOCKS_URL . 'build/pro/icons/' . $slug,
			'pro'   => true,
		);
	}
	return $sets;
}
add_filter( 'lumena_blocks_icon_sets', 'lumena_blocks_pro_icon_sets' );

/**
 * Pro attributes of the free blocks, by block name.
 *
 * Names start with `pro` (for example `proAutoplay`) so they never clash
 * with free attributes. Without the Pro version they stay in the block
 * comment and are ignored.
 *
 * @return array<string, array<string, array>> Attribute schemas by block name.
 */
function lumena_blocks_pro_attributes() {
	return array(
		'lumena/icon' => array(
			'proMediaId' => array(
				'type' => 'integer',
			),
			// Pasted markup of the blocks made before the Media Library was supported.
			'proSvg'     => array(
				'type'    => 'string',
				'default' => '',
			),
		),
	);
}

/**
 * Adds the Pro attributes to the metadata of the free blocks.
 *
 * @param array $metadata Block metadata read from block.json or the manifest.
 * @return array Block metadata.
 */
function lumena_blocks_pro_add_attributes( $metadata ) {
	$attributes = lumena_blocks_pro_attributes();
	if ( empty( $metadata['name'] ) || empty( $attributes[ $metadata['name'] ] ) ) {
		return $metadata;
	}
	$metadata['attributes'] = array_merge(
		isset( $metadata['attributes'] ) ? $metadata['attributes'] : array(),
		$attributes[ $metadata['name'] ]
	);
	return $metadata;
}
add_filter( 'block_type_metadata', 'lumena_blocks_pro_add_attributes' );

/**
 * Loads the Pro editor controls of the free blocks.
 */
function lumena_blocks_pro_editor_assets() {
	$asset_file = LUMENA_BLOCKS_DIR . 'build/pro/extensions/index.asset.php';
	if ( ! file_exists( $asset_file ) ) {
		return;
	}
	$asset = include $asset_file;
	wp_enqueue_script(
		'lumena-blocks-pro-extensions',
		LUMENA_BLOCKS_URL . 'build/pro/extensions/index.js',
		$asset['dependencies'],
		$asset['version'],
		true
	);
	wp_set_script_translations( 'lumena-blocks-pro-extensions', 'lumena-blocks' );
}
add_action( 'enqueue_block_editor_assets', 'lumena_blocks_pro_editor_assets' );
