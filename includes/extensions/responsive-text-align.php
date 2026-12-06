<?php
/**
 * Responsive text alignment: tablet and mobile text alignment for every
 * block of Lumena Blocks that supports text alignment.
 *
 * The desktop value is the one of the core Align text control. The tablet
 * and mobile values are stored in the `lumenaTextAlign` attribute:
 * `{ tablet: 'center', mobile: 'left' }`, only the devices that are set.
 * Mobile inherits from tablet and tablet from desktop.
 *
 * On the front end the block gets a class per device, such as
 * `lumena-tablet-text-center`. Their rules are added as an inline style with
 * no file to load: printed once, only on the pages that use them.
 * `!important` wins over the alignment classes of the core.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Text alignments that can be set per device.
 *
 * @return string[]
 */
function lumena_blocks_text_alignments() {
	return array( 'left', 'center', 'right' );
}

/**
 * Whether a block type supports text alignment: through the core support,
 * or an attribute of its own: `textAlign`, as the Quote block, or `align`
 * without the alignment support, as the Paragraph block before WordPress 7.0.
 *
 * @param array $args Block type arguments.
 * @return bool
 */
function lumena_blocks_supports_text_align( $args ) {
	return ! empty( $args['supports']['typography']['textAlign'] )
		|| isset( $args['attributes']['textAlign'] )
		|| ( isset( $args['attributes']['align'] ) && empty( $args['supports']['align'] ) );
}

/**
 * Adds the `lumenaTextAlign` attribute to the blocks that support text
 * alignment.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_name Block name.
 * @return array Block type arguments.
 */
function lumena_blocks_responsive_text_align_attribute( $args, $block_name ) {
	if ( ! lumena_blocks_is_own_block( $block_name ) ) {
		return $args;
	}
	if ( lumena_blocks_supports_text_align( $args ) ) {
		$args['attributes']['lumenaTextAlign'] = array( 'type' => 'object' );
	}
	return $args;
}
add_filter( 'register_block_type_args', 'lumena_blocks_responsive_text_align_attribute', 10, 2 );

/**
 * Adds the responsive text alignment of a block on the front end.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string Rendered block.
 */
function lumena_blocks_render_responsive_text_align( $block_content, $block ) {
	if ( ! lumena_blocks_is_own_block( $block['blockName'] ?? '' ) || empty( $block['attrs']['lumenaTextAlign'] ) || ! is_array( $block['attrs']['lumenaTextAlign'] ) || '' === $block_content ) {
		return $block_content;
	}

	$classes = array();
	foreach ( array( 'tablet', 'mobile' ) as $device ) {
		$align = $block['attrs']['lumenaTextAlign'][ $device ] ?? '';
		if ( ! in_array( $align, lumena_blocks_text_alignments(), true ) ) {
			continue;
		}

		$class     = 'lumena-' . $device . '-text-' . $align;
		$classes[] = $class;

		// Mobile wins over tablet with a higher specificity, whatever the order of the rules.
		$selector = 'mobile' === $device ? '.' . $class . '.' . $class : '.' . $class;
		$media    = 'mobile' === $device ? '@media (max-width: 600px)' : '@media (max-width: 1024px)';
		lumena_blocks_add_inline_rule( $class, $media . '{' . $selector . '{text-align:' . $align . ' !important}}' );
	}

	if ( ! $classes ) {
		return $block_content;
	}

	$tags = new WP_HTML_Tag_Processor( $block_content );
	if ( ! $tags->next_tag() ) {
		return $block_content;
	}
	foreach ( $classes as $class ) {
		$tags->add_class( $class );
	}
	return $tags->get_updated_html();
}
add_filter( 'render_block', 'lumena_blocks_render_responsive_text_align', 10, 2 );
