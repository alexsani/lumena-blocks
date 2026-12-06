<?php
/**
 * Pro: custom SVG icons for the Icon block.
 *
 * The SVG markup is stored in the `proSvg` attribute, with set `custom`. It
 * is sanitized in the editor when it is added and again here, with an
 * allowlist of SVG elements and attributes, every time it is rendered: no
 * scripts, event handlers, external references or foreign content.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Attributes allowed on the root <svg> element of a custom icon.
 *
 * @return string[]
 */
function lumena_blocks_pro_svg_root_attributes() {
	return array( 'viewbox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule', 'clip-rule' );
}

/**
 * Elements and attributes allowed inside a custom icon, in the wp_kses()
 * format.
 *
 * @return array<string, array<string, bool>>
 */
function lumena_blocks_pro_svg_allowed_html() {
	$common = array_fill_keys(
		array(
			'id',
			'class',
			'fill',
			'fill-opacity',
			'fill-rule',
			'stroke',
			'stroke-width',
			'stroke-linecap',
			'stroke-linejoin',
			'stroke-miterlimit',
			'stroke-dasharray',
			'stroke-dashoffset',
			'stroke-opacity',
			'opacity',
			'transform',
			'clip-path',
			'clip-rule',
			'mask',
		),
		true
	);

	$elements = array(
		'g'              => array(),
		'defs'           => array(),
		'path'           => array( 'd', 'pathlength' ),
		'circle'         => array( 'cx', 'cy', 'r' ),
		'ellipse'        => array( 'cx', 'cy', 'rx', 'ry' ),
		'rect'           => array( 'x', 'y', 'width', 'height', 'rx', 'ry' ),
		'line'           => array( 'x1', 'y1', 'x2', 'y2' ),
		'polyline'       => array( 'points' ),
		'polygon'        => array( 'points' ),
		'lineargradient' => array( 'x1', 'y1', 'x2', 'y2', 'gradientunits', 'gradienttransform', 'spreadmethod' ),
		'radialgradient' => array( 'cx', 'cy', 'r', 'fx', 'fy', 'gradientunits', 'gradienttransform', 'spreadmethod' ),
		'stop'           => array( 'offset', 'stop-color', 'stop-opacity' ),
		'clippath'       => array( 'clippathunits' ),
		'mask'           => array( 'maskunits', 'x', 'y', 'width', 'height' ),
	);

	$allowed = array();
	foreach ( $elements as $element => $attributes ) {
		$allowed[ $element ] = array_merge( $common, array_fill_keys( $attributes, true ) );
	}
	return $allowed;
}

/**
 * Parses and sanitizes custom SVG markup.
 *
 * @param string $markup SVG markup.
 * @return array{attributes: array<string, string>, body: string}|null Icon, or null if not valid.
 */
function lumena_blocks_pro_parse_svg( $markup ) {
	static $cache = array();

	$key = md5( $markup );
	if ( array_key_exists( $key, $cache ) ) {
		return $cache[ $key ];
	}

	$icon = null;
	if ( preg_match( '/<svg\b([^>]*)>(.*)<\/svg>/is', $markup, $match ) ) {
		$attributes = array();
		foreach ( wp_kses_hair( $match[1], array() ) as $name => $attribute ) {
			if ( in_array( strtolower( $name ), lumena_blocks_pro_svg_root_attributes(), true ) ) {
				$attributes[ 'viewbox' === strtolower( $name ) ? 'viewBox' : strtolower( $name ) ] = $attribute['value'];
			}
		}

		// Elements removed with their content, then the allowlist, then stray text (icons hold shapes only).
		$body = preg_replace( '/<(script|style|foreignObject|text)\b.*?<\/\1>/is', '', $match[2] );
		$body = wp_kses( $body, lumena_blocks_pro_svg_allowed_html(), array() );
		$body = trim( preg_replace( '/(^|>)[^<]+(<|$)/', '$1$2', $body ) );
		if ( '' !== $body ) {
			$icon = array(
				'attributes' => $attributes,
				'body'       => $body,
			);
		}
	}

	$cache[ $key ] = $icon;
	return $icon;
}

/**
 * Renders the custom SVG of an Icon block.
 *
 * @param array|null $icon       Icon of the set, or null.
 * @param array      $attributes Block attributes.
 * @return array|null Icon.
 */
function lumena_blocks_pro_custom_icon( $icon, $attributes ) {
	if ( 'custom' !== $attributes['set'] || empty( $attributes['proSvg'] ) ) {
		return $icon;
	}
	return lumena_blocks_pro_parse_svg( $attributes['proSvg'] );
}
add_filter( 'lumena_blocks_icon', 'lumena_blocks_pro_custom_icon', 10, 2 );
