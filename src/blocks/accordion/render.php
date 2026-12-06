<?php
/**
 * Accordion block: front-end markup.
 *
 * The items are rendered by the Accordion item block, which receives the
 * heading level and the icons through the block context. The icon colors
 * are custom properties of the wrapper, inherited by the items.
 *
 * Variables exposed by WordPress:
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered items.
 * @var WP_Block $block      Block instance.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$lumena_blocks_style = '';
foreach ( array(
	'iconClosedColor' => '--lumena-accordion-icon-closed',
	'iconOpenColor'   => '--lumena-accordion-icon-open',
) as $lumena_blocks_attribute => $lumena_blocks_property ) {
	if ( ! empty( $attributes[ $lumena_blocks_attribute ] ) && lumena_blocks_is_safe_css_value( $attributes[ $lumena_blocks_attribute ] ) ) {
		$lumena_blocks_style .= $lumena_blocks_property . ':' . $attributes[ $lumena_blocks_attribute ] . ';';
	}
}

$lumena_blocks_wrapper = array(
	'class' => 'left' === ( $attributes['iconPosition'] ?? 'right' ) ? 'is-icon-left' : 'is-icon-right',
);

// Tablet and mobile icon size: a class named after the values and its rules, added once per page.
$lumena_blocks_sizes = array();
foreach ( array( 'tablet', 'mobile' ) as $lumena_blocks_device ) {
	$lumena_blocks_size = lumena_blocks_icon_size( $attributes['iconSizeResponsive'][ $lumena_blocks_device ] ?? null );
	if ( '' !== $lumena_blocks_size ) {
		$lumena_blocks_sizes[ $lumena_blocks_device ] = $lumena_blocks_size;
	}
}
if ( $lumena_blocks_sizes ) {
	$lumena_blocks_class = 'lumena-accordion-' . substr( md5( wp_json_encode( $lumena_blocks_sizes ) ), 0, 8 );
	$lumena_blocks_css   = '';
	foreach ( $lumena_blocks_sizes as $lumena_blocks_device => $lumena_blocks_size ) {
		// Mobile wins over tablet with a higher specificity, whatever the order of the rules.
		$lumena_blocks_selector = 'mobile' === $lumena_blocks_device ? '.' . $lumena_blocks_class . '.' . $lumena_blocks_class : '.' . $lumena_blocks_class;
		$lumena_blocks_css     .= ( 'mobile' === $lumena_blocks_device ? '@media (max-width: 600px)' : '@media (max-width: 1024px)' )
			. '{' . $lumena_blocks_selector . ' .lumena-accordion-item__icon{width:' . $lumena_blocks_size . ';height:' . $lumena_blocks_size . '}}';
	}
	lumena_blocks_add_inline_rule( $lumena_blocks_class, $lumena_blocks_css );
	$lumena_blocks_wrapper['class'] .= ' ' . $lumena_blocks_class;
}
if ( '' !== $lumena_blocks_style ) {
	$lumena_blocks_wrapper['style'] = $lumena_blocks_style;
}
if ( ! empty( $attributes['autoclose'] ) ) {
	$lumena_blocks_wrapper['data-autoclose'] = 'true';
}
?>
<div <?php echo get_block_wrapper_attributes( $lumena_blocks_wrapper ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes(). ?>>
	<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Items already rendered and escaped. ?>
</div>
