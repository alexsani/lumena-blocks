<?php
/**
 * Freemius integration: licensing, checkout and updates of the Pro version.
 *
 * The free and the Pro version come from this same codebase. When a release
 * is deployed, Freemius builds the free version by removing:
 *
 * - the paths listed in the `@fs_premium_only` header of lumena-blocks.php;
 * - files and folders whose name ends with `__premium_only`;
 * - the code inside `if ( lumena_blocks_fs()->is__premium_only() ) { ... }`.
 *
 * Freemius starts only once the product ID and public key are set, so the
 * plugin keeps working before the Freemius product exists.
 *
 * @see https://freemius.com/help/documentation/wordpress-sdk/integrating-freemius-sdk/
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Freemius settings of the product.
 *
 * @return array<string, mixed>
 */
function lumena_blocks_freemius_config() {
	return array(
		'id'                  => '', // Product ID from the Freemius dashboard.
		'public_key'          => '', // Public key from the Freemius dashboard.
		'slug'                => 'lumena-blocks',
		'premium_slug'        => 'lumena-blocks-pro',
		'type'                => 'plugin',
		'is_premium'          => true, // Set to false by Freemius in the free version.
		'premium_suffix'      => 'Pro',
		'has_premium_version' => true,
		'has_addons'          => false,
		'has_paid_plans'      => true,
		'menu'                => array(
			'first-path' => 'plugins.php',
			'support'    => false,
		),
	);
}

if ( '' !== lumena_blocks_freemius_config()['id'] ) {
	/**
	 * Returns the Freemius instance of the plugin, starting it on first use.
	 *
	 * @return Freemius
	 */
	function lumena_blocks_fs() {
		global $lumena_blocks_fs;

		if ( ! isset( $lumena_blocks_fs ) ) {
			require_once LUMENA_BLOCKS_DIR . 'vendor/freemius/wordpress-sdk/start.php';
			$lumena_blocks_fs = fs_dynamic_init( lumena_blocks_freemius_config() );
		}

		return $lumena_blocks_fs;
	}

	lumena_blocks_fs();

	// Plugin icon of the Freemius screens (opt-in, account, pricing).
	lumena_blocks_fs()->add_filter(
		'plugin_icon',
		function () {
			return LUMENA_BLOCKS_DIR . 'assets/icon.svg';
		}
	);

	/**
	 * Fires once Freemius is started for Lumena Blocks.
	 */
	do_action( 'lumena_blocks_fs_loaded' );
}

/**
 * Whether the Pro features are available: Pro version with a valid license
 * or trial.
 *
 * Use it in shared code to adapt the interface, for example to hide upgrade
 * hints. Pro features themselves belong in the Pro-only paths, which the
 * free version does not contain.
 *
 * @return bool
 */
function lumena_blocks_is_pro() {
	/**
	 * Filters whether the Pro features are available. Used by dev/pro.php to
	 * load them during development.
	 *
	 * @param bool $is_pro Pro version with a valid license or trial.
	 */
	return (bool) apply_filters(
		'lumena_blocks_is_pro',
		function_exists( 'lumena_blocks_fs' ) && lumena_blocks_fs()->can_use_premium_code()
	);
}
