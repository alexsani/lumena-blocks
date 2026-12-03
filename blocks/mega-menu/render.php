<?php
/**
 * Mega Menu block: a Navigation item that opens a panel.
 *
 * The panel shows a template part of the "Menu" area. The item is a button
 * (or a link with a separate toggle button, when a link is set) with
 * aria-expanded; view.js opens and places the panel.
 *
 * @package LumenaBlocks
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block content.
 * @var WP_Block $block      Block instance.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$lumena_label = isset( $attributes['label'] ) ? trim( $attributes['label'] ) : '';
$lumena_url   = isset( $attributes['url'] ) ? trim( $attributes['url'] ) : '';
$lumena_slug  = isset( $attributes['menuSlug'] ) ? sanitize_title( $attributes['menuSlug'] ) : '';

if ( '' === wp_strip_all_tags( $lumena_label ) ) {
	return;
}

$lumena_label_html = wp_kses(
	$lumena_label,
	array(
		'strong' => array(),
		'em'     => array(),
		'span'   => array( 'class' => true ),
	)
);

// Panel content: the template part, rendered like any other template part.
$lumena_panel = '';
if ( '' !== $lumena_slug ) {
	$lumena_panel = render_block(
		array(
			'blockName'    => 'core/template-part',
			'attrs'        => array(
				'slug'      => $lumena_slug,
				'theme'     => get_stylesheet(),
				'tagName'   => 'div',
				'className' => 'lumena-mega-menu__content',
			),
			'innerBlocks'  => array(),
			'innerHTML'    => '',
			'innerContent' => array(),
		)
	);
}

$lumena_is_current = false;
if ( '' !== $lumena_url ) {
	$lumena_target = url_to_postid( $lumena_url );
	if ( $lumena_target && is_singular() && get_queried_object_id() === $lumena_target ) {
		$lumena_is_current = true;
	} elseif ( is_front_page() && untrailingslashit( $lumena_url ) === untrailingslashit( home_url() ) ) {
		$lumena_is_current = true;
	}
}

// Without a panel the item is a plain link, like a Navigation Link.
if ( '' === trim( $lumena_panel ) ) {
	if ( '' === $lumena_url ) {
		return;
	}
	printf(
		'<li %1$s><a class="wp-block-navigation-item__content" href="%2$s"%3$s><span class="wp-block-navigation-item__label">%4$s</span></a></li>',
		get_block_wrapper_attributes( array( 'class' => 'wp-block-navigation-item lumena-mega-menu is-empty' ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		esc_url( $lumena_url ),
		$lumena_is_current ? ' aria-current="page"' : '',
		$lumena_label_html // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	);
	return;
}

$lumena_context  = $block->context;
$lumena_on_click = ! empty( $lumena_context['openSubmenusOnClick'] );
$lumena_icon     = $lumena_on_click || ! isset( $lumena_context['showSubmenuIcon'] ) || ! empty( $lumena_context['showSubmenuIcon'] );
$lumena_width    = isset( $attributes['width'] ) && in_array( $attributes['width'], array( 'content', 'wide', 'full', 'auto' ), true ) ? $attributes['width'] : 'wide';
$lumena_mobile   = isset( $attributes['mobile'] ) && 'link' === $attributes['mobile'] && '' !== $lumena_url ? 'link' : 'expand';
$lumena_id       = wp_unique_id( 'lumena-mega-menu-' );

// Panel colors: the submenu colors of the Navigation block, when set.
$lumena_panel_classes = array( 'lumena-mega-menu__panel' );
$lumena_panel_styles  = '';
if ( ! empty( $lumena_context['overlayBackgroundColor'] ) ) {
	$lumena_panel_classes[] = 'has-background';
	$lumena_panel_classes[] = 'has-' . sanitize_html_class( $lumena_context['overlayBackgroundColor'] ) . '-background-color';
} elseif ( ! empty( $lumena_context['customOverlayBackgroundColor'] ) ) {
	$lumena_panel_classes[] = 'has-background';
	$lumena_panel_styles   .= 'background-color:' . $lumena_context['customOverlayBackgroundColor'] . ';';
}
if ( ! empty( $lumena_context['overlayTextColor'] ) ) {
	$lumena_panel_classes[] = 'has-text-color';
	$lumena_panel_classes[] = 'has-' . sanitize_html_class( $lumena_context['overlayTextColor'] ) . '-color';
} elseif ( ! empty( $lumena_context['customOverlayTextColor'] ) ) {
	$lumena_panel_classes[] = 'has-text-color';
	$lumena_panel_styles   .= 'color:' . $lumena_context['customOverlayTextColor'] . ';';
}

$lumena_chevron = '<span class="lumena-mega-menu__icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none" focusable="false"><path d="M1.5 4L6 8l4.5-4" stroke-width="1.5"></path></svg></span>';

$lumena_wrapper = get_block_wrapper_attributes(
	array(
		'class'             => 'wp-block-navigation-item lumena-mega-menu is-width-' . $lumena_width . ( 'link' === $lumena_mobile ? ' is-mobile-link' : '' ) . ( $lumena_icon ? ' has-icon' : '' ),
		'data-lumena-open'  => $lumena_on_click ? 'click' : 'hover',
		'data-lumena-width' => $lumena_width,
	)
);

if ( '' !== $lumena_url ) {
	// A link to the section page, and a separate button for the panel.
	$lumena_trigger = sprintf(
		'<a class="wp-block-navigation-item__content" href="%1$s"%2$s><span class="wp-block-navigation-item__label">%3$s</span></a><button type="button" class="lumena-mega-menu__toggle is-icon-only" aria-expanded="false" aria-controls="%4$s" aria-label="%5$s">%6$s</button>',
		esc_url( $lumena_url ),
		$lumena_is_current ? ' aria-current="page"' : '',
		$lumena_label_html,
		esc_attr( $lumena_id ),
		/* translators: %s: menu item label. */
		esc_attr( sprintf( __( '%s submenu', 'lumena-blocks' ), wp_strip_all_tags( $lumena_label ) ) ),
		$lumena_chevron
	);
} else {
	// The label is the button; the arrow next to it is only a sign, like the
	// arrow of a Navigation Submenu (a click on it also opens the panel).
	$lumena_trigger = sprintf(
		'<button type="button" class="wp-block-navigation-item__content lumena-mega-menu__toggle" aria-expanded="false" aria-controls="%1$s"><span class="wp-block-navigation-item__label">%2$s</span></button>%3$s',
		esc_attr( $lumena_id ),
		$lumena_label_html,
		$lumena_icon ? $lumena_chevron : ''
	);
}

printf(
	'<li %1$s>%2$s<div id="%3$s" class="%4$s"%5$s>%6$s</div></li>',
	$lumena_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	$lumena_trigger, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	esc_attr( $lumena_id ),
	esc_attr( implode( ' ', $lumena_panel_classes ) ),
	'' !== $lumena_panel_styles ? ' style="' . esc_attr( safecss_filter_attr( $lumena_panel_styles ) ) . '"' : '',
	$lumena_panel // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
);
