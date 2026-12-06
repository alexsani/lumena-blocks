<?php
/**
 * PHPUnit bootstrap: loads the WordPress test suite and the plugin, with
 * the Pro features.
 *
 * @package LumenaBlocks
 */

putenv( 'WP_PHPUNIT__TESTS_CONFIG=' . __DIR__ . '/wp-tests-config.php' ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.runtime_configuration_putenv -- Read by wp-phpunit.

require_once dirname( __DIR__ ) . '/vendor/autoload.php';

define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', dirname( __DIR__ ) . '/vendor/yoast/phpunit-polyfills' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals -- Name required by the WordPress test suite.
define( 'LUMENA_BLOCKS_PRO_DEV', true );
define( 'LUMENA_BLOCKS_TESTS_DIR', __DIR__ );

$lumena_blocks_tests_dir = getenv( 'WP_PHPUNIT__DIR' );

require_once $lumena_blocks_tests_dir . '/includes/functions.php';

tests_add_filter(
	'muplugins_loaded',
	static function () {
		require dirname( __DIR__ ) . '/lumena-blocks.php';
	}
);

require $lumena_blocks_tests_dir . '/includes/bootstrap.php';
