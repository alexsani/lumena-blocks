<?php
/**
 * Configuration of the WordPress test suite.
 *
 * The database is emptied by the test suite: use one made only for the
 * tests. Its settings can be changed with environment variables.
 *
 * @package LumenaBlocks
 */

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals -- Names required by the WordPress test suite.

/**
 * Returns an environment variable, or a default value.
 *
 * @param string $name     Variable name.
 * @param string $fallback Default value.
 * @return string
 */
function lumena_blocks_tests_env( $name, $fallback ) {
	$value = getenv( $name );
	return false === $value ? $fallback : $value;
}

define( 'ABSPATH', dirname( __DIR__ ) . '/vendor/wordpress/core/' );

define( 'DB_NAME', lumena_blocks_tests_env( 'WP_TESTS_DB_NAME', 'lumena_blocks_tests' ) );
define( 'DB_USER', lumena_blocks_tests_env( 'WP_TESTS_DB_USER', 'root' ) );
define( 'DB_PASSWORD', lumena_blocks_tests_env( 'WP_TESTS_DB_PASSWORD', '' ) );
define( 'DB_HOST', lumena_blocks_tests_env( 'WP_TESTS_DB_HOST', '127.0.0.1' ) );
define( 'DB_CHARSET', 'utf8mb4' );
define( 'DB_COLLATE', '' );

$table_prefix = 'wptests_'; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- Read by the WordPress test suite.

define( 'WP_TESTS_DOMAIN', 'example.org' );
define( 'WP_TESTS_EMAIL', 'admin@example.org' );
define( 'WP_TESTS_TITLE', 'Lumena Blocks Tests' );
define( 'WP_PHP_BINARY', 'php' );
define( 'WPLANG', '' );
define( 'WP_DEBUG', true );
