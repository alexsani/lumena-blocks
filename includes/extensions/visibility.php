<?php
/**
 * Visibility: hide the blocks of Lumena Blocks on desktop, tablet or mobile,
 * or show them only to logged-in users or only to logged-out visitors.
 *
 * Both are stored in the `lumenaVisibility` attribute:
 * `{ desktop: true, tablet: true, mobile: true, audience: 'logged-in' }`,
 * only the hidden devices, and `audience` (`logged-in` or `logged-out`)
 * only when the block is not shown to everyone.
 *
 * The audience is checked on the server: a block that is not for the current
 * visitor is not rendered at all, with no CSS. Pages served from a full-page
 * cache show the same version to every visitor of that cache; most caches
 * skip logged-in users, so the logged-out version is the one they keep.
 *
 * On the front end the block gets a class per hidden device and stays in the
 * page, hidden with CSS (from screen readers too). The rules are added as an
 * inline style with no file to load: printed once, only on the pages that use
 * them. A block hidden on every device is not rendered.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Media queries of the visibility classes: each device has its own range.
 *
 * @return array<string, string>
 */
function lumena_blocks_visibility_media_queries() {
	return array(
		'desktop' => '@media (min-width: 1025px)',
		'tablet'  => '@media (min-width: 601px) and (max-width: 1024px)',
		'mobile'  => '@media (max-width: 600px)',
	);
}

/**
 * Whether a block is shown to the current visitor.
 *
 * @param mixed $audience Audience of the block: `logged-in`, `logged-out`, or anything else for everyone.
 * @return bool
 */
function lumena_blocks_is_visible_to_visitor( $audience ) {
	if ( 'logged-in' === $audience ) {
		return is_user_logged_in();
	}
	if ( 'logged-out' === $audience ) {
		return ! is_user_logged_in();
	}
	return true;
}

/**
 * Adds the `lumenaVisibility` attribute to the blocks of Lumena Blocks.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_name Block name.
 * @return array Block type arguments.
 */
function lumena_blocks_visibility_attribute( $args, $block_name ) {
	if ( ! lumena_blocks_is_own_block( $block_name ) ) {
		return $args;
	}
	$args['attributes']['lumenaVisibility'] = array( 'type' => 'object' );
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_blocks_visibility_attribute', 10, 2 );

/**
 * Hides a block from the visitors and on the devices chosen in its settings.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string Rendered block.
 */
function lumena_blocks_render_visibility( $block_content, $block ) {
	if ( ! lumena_blocks_is_own_block( $block['blockName'] ?? '' ) || empty( $block['attrs']['lumenaVisibility'] ) || ! is_array( $block['attrs']['lumenaVisibility'] ) || '' === $block_content ) {
		return $block_content;
	}

	if ( ! lumena_blocks_is_visible_to_visitor( $block['attrs']['lumenaVisibility']['audience'] ?? '' ) ) {
		return '';
	}

	$hidden = array_intersect_key(
		array_filter( $block['attrs']['lumenaVisibility'] ),
		lumena_blocks_visibility_media_queries()
	);
	if ( ! $hidden ) {
		return $block_content;
	}
	if ( count( $hidden ) === count( lumena_blocks_visibility_media_queries() ) ) {
		return '';
	}

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}

	foreach ( array_keys( $hidden ) as $device ) {
		$tags->add_class( 'lumena-hide-' . $device );
		lumena_blocks_enqueue_visibility_rule( $device );
	}

	return $tags->get_updated_html();
}
add_filter( 'render_block', 'lumena_blocks_render_visibility', 10, 2 );

/**
 * Adds the rule that hides the blocks on a device, once per page.
 *
 * The rules are not passed to the style engine: its CSS filter removes
 * `display: none`.
 *
 * @param string $device Device key: desktop, tablet or mobile.
 */
function lumena_blocks_enqueue_visibility_rule( $device ) {
	lumena_blocks_add_inline_rule(
		'visibility-' . $device,
		lumena_blocks_visibility_media_queries()[ $device ] . '{.lumena-hide-' . $device . '{display:none !important}}'
	);
}
