<?php
/**
 * Plugin Name:       Lumena Blocks
 * Description:       Blocks for the Lumena theme and any block theme.
 * Version:           0.4.0
 * Author:            Almalerik
 * Requires at least: 6.8
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       lumena-blocks
 * Domain Path:       /languages
 *
 * @fs_premium_only /includes/pro/, /build/pro/
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/*
 * The free and the Pro version are two plugins built from this file. When
 * both are active, only the first one loads and Freemius is told which copy
 * to keep.
 */
if ( defined( 'LUMENA_BLOCKS_VERSION' ) ) {
	if ( function_exists( 'lumena_blocks_fs' ) ) {
		lumena_blocks_fs()->set_basename( true, __FILE__ );
	}
	return;
}

define( 'LUMENA_BLOCKS_VERSION', '0.4.0' );
define( 'LUMENA_BLOCKS_DIR', plugin_dir_path( __FILE__ ) );
define( 'LUMENA_BLOCKS_URL', plugin_dir_url( __FILE__ ) );

require_once LUMENA_BLOCKS_DIR . 'includes/helpers.php';
require_once LUMENA_BLOCKS_DIR . 'includes/freemius.php';
require_once LUMENA_BLOCKS_DIR . 'includes/blocks.php';
require_once LUMENA_BLOCKS_DIR . 'includes/icons.php';
require_once LUMENA_BLOCKS_DIR . 'includes/extensions.php';

if ( function_exists( 'lumena_blocks_fs' ) ) {
	if ( lumena_blocks_fs()->is__premium_only() ) {
		if ( lumena_blocks_fs()->can_use_premium_code() ) {
			require_once LUMENA_BLOCKS_DIR . 'includes/pro/pro.php';
		}
	}
}

// Development only: dev/ is not part of the distributed zip.
if ( file_exists( LUMENA_BLOCKS_DIR . 'dev/pro.php' ) ) {
	require_once LUMENA_BLOCKS_DIR . 'dev/pro.php';
}
