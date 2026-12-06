<?php
/**
 * Development only: loads the Pro features without Freemius and a license.
 *
 * Enabled by `define( 'LUMENA_BLOCKS_PRO_DEV', true );` in wp-config.php.
 * The dev/ folder is not part of the distributed zip (see `files` in
 * package.json), so neither the free nor the Pro version contains it.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'LUMENA_BLOCKS_PRO_DEV' ) || ! LUMENA_BLOCKS_PRO_DEV || lumena_blocks_is_pro() ) {
	return;
}

require_once LUMENA_BLOCKS_DIR . 'includes/pro/pro.php';
add_filter( 'lumena_blocks_is_pro', '__return_true' );
