<?php
/**
 * Helpers shared by the blocks and the block extensions.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Whether a string is a single CSS value that is safe to print in a
 * declaration: lengths, colors, keywords and functions such as calc(),
 * clamp(), var() and url(#id).
 *
 * Characters that end a declaration or a rule, start another one or open a
 * URL with a protocol are not allowed, so the value cannot add declarations
 * of its own. Keep it in sync with isSafeCssValue() in src/shared/css-value.js.
 *
 * @param mixed $value Value to check.
 * @return bool
 */
function lumena_blocks_is_safe_css_value( $value ) {
	return is_string( $value ) && 1 === preg_match( '/^[a-zA-Z0-9#(),.%\s\/+*_-]{1,200}$/', $value );
}

/**
 * Wraps content in a link built from the shared link attributes of the
 * blocks: `url`, `opensInNewTab` and `noFollow`. Keep it in sync with the
 * LinkPanel component of src/shared/link-panel.jsx.
 *
 * A link that opens in a new tab gets `noopener` and tells screen readers
 * that it does, as WCAG technique G201 recommends.
 *
 * @param string $content    Link content, already escaped.
 * @param array  $attributes Block attributes.
 * @param string $label      Accessible name of the link, for links whose
 *                           content has no text, such as an icon. Optional.
 * @return string The content in a link, or the content alone if there is no
 *                valid URL.
 */
function lumena_blocks_link( $content, $attributes, $label = '' ) {
	$url = isset( $attributes['url'] ) && is_string( $attributes['url'] ) ? esc_url( trim( $attributes['url'] ) ) : '';
	if ( '' === $url ) {
		return $content;
	}

	$new_tab = ! empty( $attributes['opensInNewTab'] );
	$rel     = array();
	if ( $new_tab ) {
		$rel[] = 'noopener';
	}
	if ( ! empty( $attributes['noFollow'] ) ) {
		$rel[] = 'nofollow';
	}

	$label = trim( (string) $label );
	if ( '' !== $label && $new_tab ) {
		/* translators: %s: name of a link. */
		$label = sprintf( __( '%s (opens in a new tab)', 'lumena-blocks' ), $label );
	}

	$html = '<a href="' . $url . '"';
	if ( '' !== $label ) {
		$html .= ' aria-label="' . esc_attr( $label ) . '"';
	}
	if ( $new_tab ) {
		$html .= ' target="_blank"';
	}
	if ( $rel ) {
		$html .= ' rel="' . esc_attr( implode( ' ', $rel ) ) . '"';
	}

	return $html . '>' . $content . '</a>';
}

/**
 * Adds a CSS rule to the page, once, as an inline style with no file to
 * load. Used by the block extensions for the rules that the style engine
 * cannot hold, such as `display: none`, and for small sets of fixed rules.
 *
 * @param string $key Unique key of the rule.
 * @param string $css CSS rule.
 */
function lumena_blocks_add_inline_rule( $key, $css ) {
	static $added = array();

	if ( isset( $added[ $key ] ) ) {
		return;
	}
	$added[ $key ] = true;

	$handle = 'lumena-blocks-extensions';
	if ( ! wp_style_is( $handle, 'registered' ) ) {
		wp_register_style( $handle, false, array(), LUMENA_BLOCKS_VERSION );
	}
	wp_add_inline_style( $handle, $css );
	wp_enqueue_style( $handle );
}

/**
 * Whether a block is one of Lumena Blocks. The block extensions add their
 * attributes and output only to these blocks, never to core blocks or to the
 * blocks of other plugins. Keep it in sync with isOwnBlock() in
 * src/shared/blocks.js.
 *
 * @param mixed $block_name Block name, such as `lumena/icon`.
 * @return bool
 */
function lumena_blocks_is_own_block( $block_name ) {
	return is_string( $block_name ) && 0 === strpos( $block_name, 'lumena/' );
}
