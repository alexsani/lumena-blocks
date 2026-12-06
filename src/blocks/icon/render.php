<?php
/**
 * Icon block: front-end markup.
 *
 * The block loads no stylesheet and no script. Its few shared rules are
 * added through the style engine, so they are printed once and only on the
 * pages that contain an icon.
 *
 * Variables exposed by WordPress:
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content (unused).
 * @var WP_Block $block      Block instance.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Filters the icon to render: its SVG attributes and inner markup. The Pro
 * version uses it for custom SVG icons.
 *
 * @param array|null $icon       Icon of the set, or null if not found.
 * @param array      $attributes Block attributes.
 * @param WP_Block   $block      Block instance.
 */
$lumena_icon = apply_filters(
	'lumena_blocks_icon',
	lumena_blocks_get_icon( $attributes['set'], $attributes['icon'] ),
	$attributes,
	$block
);

// Unknown icon, or a set that is not available (such as a Pro set without the Pro version).
if ( ! $lumena_icon ) {
	return;
}

wp_style_engine_get_stylesheet_from_css_rules(
	array(
		array(
			'selector'     => '.wp-block-lumena-icon',
			'declarations' => array( 'line-height' => '0' ),
		),
		array(
			'selector'     => '.wp-block-lumena-icon svg',
			'declarations' => array(
				'display'        => 'inline-block',
				'vertical-align' => 'top',
			),
		),
		array(
			'selector'     => '.wp-block-lumena-icon a',
			'declarations' => array( 'color' => 'inherit' ),
		),
	),
	array( 'context' => 'block-supports' )
);

$lumena_size  = preg_match( '/^\d+(\.\d+)?(px|em|rem|%|vw|vh)$/', $attributes['size'] ) ? $attributes['size'] : '48px';
$lumena_label = trim( $attributes['label'] );
$lumena_url   = $attributes['url'];

$lumena_svg_attributes = array_merge(
	$lumena_icon['attributes'],
	array(
		'width'  => $lumena_size,
		'height' => $lumena_size,
	)
);

// Stroke width, only for the icons drawn with strokes.
if ( isset( $attributes['strokeWidth'], $lumena_svg_attributes['stroke-width'] ) ) {
	$lumena_svg_attributes['stroke-width'] = (string) min( 4, max( 0.25, (float) $attributes['strokeWidth'] ) );
}

// The fill as an inline style too: it wins over theme rules such as svg { fill: currentColor }.
if ( isset( $lumena_svg_attributes['fill'] ) ) {
	$lumena_svg_attributes['style'] = 'fill:' . $lumena_svg_attributes['fill'];
}

// A labelled icon without a link is an image; otherwise the SVG is decorative.
if ( '' !== $lumena_label && ! $lumena_url ) {
	$lumena_svg_attributes['role']       = 'img';
	$lumena_svg_attributes['aria-label'] = $lumena_label;
} else {
	$lumena_svg_attributes['aria-hidden'] = 'true';
	$lumena_svg_attributes['focusable']   = 'false';
}

$lumena_svg = '<svg xmlns="http://www.w3.org/2000/svg"';
foreach ( $lumena_svg_attributes as $lumena_name => $lumena_value ) {
	$lumena_svg .= ' ' . $lumena_name . '="' . esc_attr( $lumena_value ) . '"';
}
// The icon body comes from the generated set files, not from user input.
$lumena_svg .= '>' . $lumena_icon['body'] . '</svg>';

if ( $lumena_url ) {
	$lumena_link_label = '' !== $lumena_label ? $lumena_label : ucwords( str_replace( '-', ' ', $attributes['icon'] ) );
	$lumena_svg        = sprintf(
		'<a href="%1$s" aria-label="%2$s"%3$s>%4$s</a>',
		esc_url( $lumena_url ),
		esc_attr( $lumena_link_label ),
		$attributes['opensInNewTab'] ? ' target="_blank" rel="noopener"' : '',
		$lumena_svg
	);
}
?>
<div <?php echo get_block_wrapper_attributes(); ?>><?php echo $lumena_svg; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Attributes escaped above, body from the generated set files. ?></div>
