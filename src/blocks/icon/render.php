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
 * version uses it for custom SVG icons. The inner markup is printed as is,
 * so a callback must return sanitized SVG.
 *
 * @param array|null $icon       Icon of the set, or null if not found.
 * @param array      $attributes Block attributes.
 * @param WP_Block   $block      Block instance.
 */
$lumena_blocks_icon = apply_filters(
	'lumena_blocks_icon',
	lumena_blocks_get_icon( $attributes['set'], $attributes['icon'] ),
	$attributes,
	$block
);

// Unknown icon, or a set that is not available (such as a Pro set without the Pro version).
if ( ! $lumena_blocks_icon ) {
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

$lumena_blocks_size  = lumena_blocks_icon_size( $attributes['size'] );
$lumena_blocks_size  = '' !== $lumena_blocks_size ? $lumena_blocks_size : '48px';
$lumena_blocks_label = trim( $attributes['label'] );
$lumena_blocks_url   = esc_url( trim( $attributes['url'] ) );

$lumena_blocks_svg_attributes = array_merge(
	$lumena_blocks_icon['attributes'],
	array(
		'width'  => $lumena_blocks_size,
		'height' => $lumena_blocks_size,
	)
);

// Stroke width, only for the icons drawn with strokes.
if ( isset( $attributes['strokeWidth'], $lumena_blocks_svg_attributes['stroke-width'] ) ) {
	$lumena_blocks_svg_attributes['stroke-width'] = (string) min( 4, max( 0.25, (float) $attributes['strokeWidth'] ) );
}

// The fill as an inline style too: it wins over theme rules such as svg { fill: currentColor }.
$lumena_blocks_style = array();
if ( isset( $lumena_blocks_svg_attributes['fill'] ) && lumena_blocks_is_safe_css_value( $lumena_blocks_svg_attributes['fill'] ) ) {
	$lumena_blocks_style[] = 'fill:' . $lumena_blocks_svg_attributes['fill'];
}

// Desktop rotation; the tablet and mobile values are in the rules of lumena_blocks_icon_responsive_class().
$lumena_blocks_rotation = lumena_blocks_icon_rotation( $attributes['rotation'] ?? null );
if ( $lumena_blocks_rotation ) {
	$lumena_blocks_style[] = 'transform:rotate(' . $lumena_blocks_rotation . 'deg)';
}
if ( $lumena_blocks_style ) {
	$lumena_blocks_svg_attributes['style'] = implode( ';', $lumena_blocks_style );
}

// A labelled icon without a link is an image; otherwise the SVG is decorative.
if ( '' !== $lumena_blocks_label && ! $lumena_blocks_url ) {
	$lumena_blocks_svg_attributes['role']       = 'img';
	$lumena_blocks_svg_attributes['aria-label'] = $lumena_blocks_label;
} else {
	$lumena_blocks_svg_attributes['aria-hidden'] = 'true';
	$lumena_blocks_svg_attributes['focusable']   = 'false';
}

$lumena_blocks_svg = '<svg xmlns="http://www.w3.org/2000/svg"';
foreach ( $lumena_blocks_svg_attributes as $lumena_blocks_name => $lumena_blocks_value ) {
	if ( preg_match( '/^[a-zA-Z][a-zA-Z0-9:-]*$/', $lumena_blocks_name ) ) {
		$lumena_blocks_svg .= ' ' . $lumena_blocks_name . '="' . esc_attr( $lumena_blocks_value ) . '"';
	}
}

/*
 * The icon body is trusted markup: it comes from the generated set files or
 * from a `lumena_blocks_icon` filter, which must return sanitized SVG (the
 * Pro version passes custom icons through wp_kses() with an SVG allowlist).
 */
$lumena_blocks_svg .= '>' . $lumena_blocks_icon['body'] . '</svg>';

if ( $lumena_blocks_url ) {
	if ( '' === $lumena_blocks_label ) {
		/**
		 * Filters the accessible name of a linked icon without a label. The
		 * Pro version uses the title of the file of a custom icon.
		 *
		 * @param string $label      Icon name with spaces, such as "Arrow Right".
		 * @param array  $attributes Block attributes.
		 */
		$lumena_blocks_label = (string) apply_filters(
			'lumena_blocks_icon_link_label',
			ucwords( str_replace( '-', ' ', $attributes['icon'] ) ),
			$attributes
		);
	}
	$lumena_blocks_svg = lumena_blocks_link( $lumena_blocks_svg, $attributes, $lumena_blocks_label );
}

$lumena_blocks_responsive_class = lumena_blocks_icon_responsive_class( $attributes );
?>
<div <?php echo get_block_wrapper_attributes( $lumena_blocks_responsive_class ? array( 'class' => $lumena_blocks_responsive_class ) : array() ); ?>><?php echo $lumena_blocks_svg; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Attributes escaped above, body from the set files or sanitized by the filter. ?></div>
