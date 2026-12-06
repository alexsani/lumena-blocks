<?php
/**
 * Slider block: front-end markup.
 *
 * Variables exposed by WordPress:
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks markup.
 * @var WP_Block $block      Block instance.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Filters the extra attributes of the slider wrapper element, such as
 * classes, styles and data attributes added by the Pro add-on.
 *
 * @param array    $wrapper_attributes Attributes for get_block_wrapper_attributes().
 * @param array    $attributes         Block attributes.
 * @param WP_Block $block              Block instance.
 */
$lumena_wrapper_attributes = apply_filters( 'lumena_blocks_slider_wrapper_attributes', array(), $attributes, $block );
?>
<div <?php echo get_block_wrapper_attributes( $lumena_wrapper_attributes ); ?>>
	<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Inner blocks are already rendered and escaped. ?>
</div>
