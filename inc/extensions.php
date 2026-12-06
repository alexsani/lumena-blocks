<?php
/**
 * Block extensions: options added to every block (core blocks included).
 *
 * The options are stored as block attributes, in the block comment only: the
 * saved markup of the blocks does not change, and with the plugin turned off
 * the content stays valid. Classes and styles are added when the page is
 * rendered (see inc/animation.php and inc/visibility.php).
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Blocks that do not get the extensions: blocks without a wrapper element of
 * their own, and the Slide block, which is placed by the slider.
 *
 * @return string[]
 */
function lumena_extensions_excluded_blocks() {
	return array(
		'core/block',
		'core/pattern',
		'core/freeform',
		'core/html',
		'core/shortcode',
		'core/missing',
		'core/more',
		'core/nextpage',
		'core/legacy-widget',
		'core/widget-group',
		'lumena/slide',
	);
}

/**
 * Whether a block type gets the extensions.
 *
 * @param string $block_name Block type name.
 * @return bool
 */
function lumena_extensions_supports( $block_name ) {
	return is_string( $block_name ) && '' !== $block_name && ! in_array( $block_name, lumena_extensions_excluded_blocks(), true );
}

/**
 * Adds the extension attributes to every supported block type, so they are
 * kept by the server renderer and the REST API too.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_type Block type name.
 * @return array
 */
function lumena_extensions_attributes( $args, $block_type ) {
	if ( ! lumena_extensions_supports( $block_type ) ) {
		return $args;
	}
	if ( ! isset( $args['attributes'] ) || ! is_array( $args['attributes'] ) ) {
		$args['attributes'] = array();
	}
	$args['attributes']['lumenaAnimation']  = array( 'type' => 'object' );
	$args['attributes']['lumenaVisibility'] = array( 'type' => 'object' );
	$args['attributes']['lumenaResponsive'] = array( 'type' => 'object' );
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_extensions_attributes', 10, 2 );

/**
 * Registers the extension scripts and styles.
 */
function lumena_extensions_register_assets() {
	$base = dirname( __DIR__ ) . '/extensions/';

	// Editor: one script per extension, on top of the shared editor helpers.
	foreach ( array( 'animation', 'visibility', 'responsive' ) as $name ) {
		$asset = include $base . $name . '/editor.asset.php';
		wp_register_script(
			'lumena-' . $name . '-editor',
			plugins_url( 'extensions/' . $name . '/editor.js', __DIR__ ),
			$asset['dependencies'],
			$asset['version'],
			false
		);
		wp_set_script_translations( 'lumena-' . $name . '-editor', 'lumena-blocks' );
	}
	wp_add_inline_script(
		'lumena-blocks-editor-shared',
		'window.lumenaBlocksExtensions = ' . wp_json_encode( array( 'excluded' => lumena_extensions_excluded_blocks() ) ) . ';',
		'before'
	);

	// Frontend: loaded only on the pages that use the extension.
	foreach ( array( 'animation', 'visibility' ) as $name ) {
		wp_register_style(
			'lumena-' . $name,
			plugins_url( 'extensions/' . $name . '/style.css', __DIR__ ),
			array(),
			LUMENA_BLOCKS_VERSION
		);
		wp_style_add_data( 'lumena-' . $name, 'path', $base . $name . '/style.css' );
	}
	// Responsive values: inline CSS only, added by inc/responsive.php.
	wp_register_style( 'lumena-responsive', false, array(), LUMENA_BLOCKS_VERSION );
	$asset = include $base . 'animation/view.asset.php';
	wp_register_script(
		'lumena-animation',
		plugins_url( 'extensions/animation/view.js', __DIR__ ),
		$asset['dependencies'],
		$asset['version'],
		array(
			'in_footer' => true,
			'strategy'  => 'defer',
		)
	);

	// Editor canvas: marks the blocks hidden on the previewed device.
	wp_register_style(
		'lumena-visibility-editor',
		plugins_url( 'extensions/visibility/editor.css', __DIR__ ),
		array(),
		LUMENA_BLOCKS_VERSION
	);
}
add_action( 'init', 'lumena_extensions_register_assets', 20 );

/**
 * Loads the extension panels in the block editor.
 */
function lumena_extensions_editor_assets() {
	wp_enqueue_script( 'lumena-animation-editor' );
	wp_enqueue_script( 'lumena-visibility-editor' );
	wp_enqueue_script( 'lumena-responsive-editor' );
}
add_action( 'enqueue_block_editor_assets', 'lumena_extensions_editor_assets' );

/**
 * Loads the editor canvas styles (inside the editor iframe too).
 */
function lumena_extensions_canvas_assets() {
	if ( is_admin() ) {
		wp_enqueue_style( 'lumena-visibility-editor' );
	}
}
add_action( 'enqueue_block_assets', 'lumena_extensions_canvas_assets' );

/**
 * Adds classes and inline styles to the wrapper element of a rendered block.
 *
 * @param string   $block_content Rendered block.
 * @param string[] $classes       Classes to add.
 * @param string[] $styles        CSS declarations to add, without the trailing semicolon.
 * @param array    $attributes    Other HTML attributes to set (name => value).
 * @return string
 */
function lumena_extensions_add_to_wrapper( $block_content, $classes, $styles = array(), $attributes = array() ) {
	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}
	foreach ( $classes as $class ) {
		$tags->add_class( $class );
	}
	if ( $styles ) {
		$style = trim( (string) $tags->get_attribute( 'style' ) );
		if ( '' !== $style && ';' !== substr( $style, -1 ) ) {
			$style .= ';';
		}
		$tags->set_attribute( 'style', $style . implode( ';', $styles ) . ';' );
	}
	foreach ( $attributes as $name => $value ) {
		$tags->set_attribute( $name, $value );
	}
	return $tags->get_updated_html();
}
