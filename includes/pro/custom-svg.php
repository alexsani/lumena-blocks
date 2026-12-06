<?php
/**
 * Pro: custom SVG icons for the Icon block.
 *
 * A custom icon is an SVG file of the Media Library: its attachment ID is
 * stored in the `proMediaId` attribute, with set `media`, and the file is
 * printed inline, so the block colors apply to it. Blocks made before the
 * Media Library was supported store the markup in `proSvg`, with set
 * `custom`, and are still rendered.
 *
 * The markup is sanitized with an allowlist of SVG elements and attributes
 * when the file is uploaded (svg-upload.php) and every time it is rendered:
 * no scripts, event handlers, external references or foreign content.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Largest SVG file accepted, in bytes.
 *
 * @return int
 */
function lumena_blocks_pro_svg_max_size() {
	return 100 * KB_IN_BYTES;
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
	if ( is_string( $markup ) && preg_match( '/<svg\b([^>]*)>(.*)<\/svg>/is', $markup, $match ) ) {
		$attributes = array();
		$size       = array();
		foreach ( wp_kses_hair( $match[1], array() ) as $name => $attribute ) {
			$name = strtolower( $name );
			if ( in_array( $name, array( 'width', 'height' ), true ) ) {
				$size[ $name ] = (float) $attribute['value'];
			}
			if ( ! in_array( $name, lumena_blocks_pro_svg_root_attributes(), true ) || ! lumena_blocks_is_safe_css_value( $attribute['value'] ) ) {
				continue;
			}
			if ( 'viewbox' === $name ) {
				$name = 'viewBox';
			}
			$attributes[ $name ] = $attribute['value'];
		}

		// The size comes from the block: width and height become a viewBox when there is none.
		if ( ! isset( $attributes['viewBox'] ) && ! empty( $size['width'] ) && ! empty( $size['height'] ) ) {
			$attributes['viewBox'] = '0 0 ' . $size['width'] . ' ' . $size['height'];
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
 * Builds the markup of a sanitized icon, as saved in an SVG file.
 *
 * @param array{attributes: array<string, string>, body: string} $icon Icon.
 * @return string SVG markup.
 */
function lumena_blocks_pro_svg_markup( $icon ) {
	$markup = '<svg xmlns="http://www.w3.org/2000/svg"';
	foreach ( $icon['attributes'] as $name => $value ) {
		$markup .= ' ' . $name . '="' . esc_attr( $value ) . '"';
	}
	return $markup . '>' . $icon['body'] . '</svg>';
}

/**
 * Returns the icon of an SVG file of the Media Library.
 *
 * The file was sanitized when it was uploaded and is sanitized again here,
 * since it could have been added in other ways, such as by FTP.
 *
 * @param int $attachment_id Attachment ID.
 * @return array|null Icon, or null if the attachment is not a valid SVG.
 */
function lumena_blocks_pro_media_icon( $attachment_id ) {
	$attachment_id = absint( $attachment_id );
	if ( ! $attachment_id || 'image/svg+xml' !== get_post_mime_type( $attachment_id ) ) {
		return null;
	}

	$file = get_attached_file( $attachment_id );
	if ( ! $file || ! is_readable( $file ) || filesize( $file ) > lumena_blocks_pro_svg_max_size() ) {
		return null;
	}

	return lumena_blocks_pro_parse_svg( file_get_contents( $file ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file of the Media Library.
}

/**
 * Renders the custom icon of an Icon block: an SVG file of the Media Library
 * (set `media`) or, for blocks made before the Media Library was supported,
 * pasted SVG markup (set `custom`).
 *
 * @param array|null $icon       Icon of the set, or null.
 * @param array      $attributes Block attributes.
 * @return array|null Icon.
 */
function lumena_blocks_pro_custom_icon( $icon, $attributes ) {
	if ( 'media' === $attributes['set'] ) {
		return empty( $attributes['proMediaId'] ) ? null : lumena_blocks_pro_media_icon( $attributes['proMediaId'] );
	}
	if ( 'custom' === $attributes['set'] && ! empty( $attributes['proSvg'] ) ) {
		return lumena_blocks_pro_parse_svg( $attributes['proSvg'] );
	}
	return $icon;
}
add_filter( 'lumena_blocks_icon', 'lumena_blocks_pro_custom_icon', 10, 2 );

/**
 * Names a linked custom icon without a label after the title of its file.
 *
 * @param string $label      Accessible name of the link.
 * @param array  $attributes Block attributes.
 * @return string Accessible name.
 */
function lumena_blocks_pro_custom_icon_link_label( $label, $attributes ) {
	if ( 'media' === $attributes['set'] && ! empty( $attributes['proMediaId'] ) ) {
		$title = get_the_title( absint( $attributes['proMediaId'] ) );
		return '' !== $title ? $title : '';
	}
	if ( 'custom' === $attributes['set'] ) {
		return '';
	}
	return $label;
}
add_filter( 'lumena_blocks_icon_link_label', 'lumena_blocks_pro_custom_icon_link_label', 10, 2 );
