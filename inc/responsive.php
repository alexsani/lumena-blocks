<?php
/**
 * Responsive values: tablet (≤ 1024px) and mobile (≤ 600px) values for the
 * padding, margin, block spacing, font size and text alignment of a block.
 *
 * The desktop values are the ones of the core panels (Typography,
 * Dimensions). Attribute lumenaResponsive (object):
 *
 *     { tablet: { padding: { top, right, bottom, left }, margin: { ... },
 *                 blockGap, fontSize, textAlign },
 *       mobile: { ... } }
 *
 * Only the values that are set are stored. Mobile inherits the tablet value,
 * tablet the desktop one: the mobile media query is inside the tablet one.
 * The CSS is generated when the page is rendered, with a class added to the
 * block; !important wins over the inline styles of the core supports.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Media queries of the devices, the same breakpoints as the slider.
 *
 * @return array<string, string>
 */
function lumena_responsive_media() {
	return array(
		'tablet' => '(max-width: 1024px)',
		'mobile' => '(max-width: 600px)',
	);
}

/**
 * A CSS value from the editor, or '' when it is not safe. Preset references
 * (var:preset|spacing|40) become custom properties.
 *
 * @param mixed $value Value.
 * @return string
 */
function lumena_responsive_value( $value ) {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '';
	}
	$value = trim( (string) $value );
	if ( 0 === strpos( $value, 'var:' ) ) {
		$value = 'var(--wp--' . str_replace( '|', '--', substr( $value, 4 ) ) . ')';
	}
	if ( '' === $value || preg_match( '/[;{}<>\\\\]|\/\*/', $value ) || substr_count( $value, '(' ) !== substr_count( $value, ')' ) ) {
		return '';
	}
	return $value;
}

/**
 * Layout type of a block: flex, grid, constrained or default (flow).
 *
 * @param array         $block      Parsed block.
 * @param WP_Block_Type $block_type Block type.
 * @return string
 */
function lumena_responsive_layout_type( $block, $block_type ) {
	if ( ! empty( $block['attrs']['layout']['type'] ) ) {
		return (string) $block['attrs']['layout']['type'];
	}
	$support = isset( $block_type->supports['layout'] ) ? $block_type->supports['layout'] : null;
	if ( is_array( $support ) && ! empty( $support['default']['type'] ) ) {
		return (string) $support['default']['type'];
	}
	return 'default';
}

/**
 * CSS rules (selector => declarations) of one device.
 *
 * Shared logic with editor.js (cssFor): keep them in step.
 *
 * @param string $selector   Selector of the block.
 * @param array  $values     Values of the device.
 * @param string $block_name Block type name.
 * @param string $layout     Layout type.
 * @return array<string, string[]>
 */
function lumena_responsive_rules( $selector, $values, $block_name, $layout ) {
	// The button keeps padding and typography on its link.
	$inner = 'core/button' === $block_name ? $selector . ' .wp-block-button__link' : $selector;
	$rules = array();
	$add   = function ( $target, $declaration ) use ( &$rules ) {
		$rules[ $target ][] = $declaration . ' !important';
	};

	foreach ( array( 'padding' => $inner, 'margin' => $selector ) as $property => $target ) {
		if ( empty( $values[ $property ] ) || ! is_array( $values[ $property ] ) ) {
			continue;
		}
		foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
			$value = isset( $values[ $property ][ $side ] ) ? lumena_responsive_value( $values[ $property ][ $side ] ) : '';
			if ( '' !== $value ) {
				$add( $target, $property . '-' . $side . ':' . $value );
			}
		}
	}

	$gap = isset( $values['blockGap'] ) ? lumena_responsive_value( $values['blockGap'] ) : '';
	if ( '' !== $gap ) {
		if ( 'flex' === $layout || 'grid' === $layout ) {
			$add( $selector, 'gap:' . $gap );
		} elseif ( 'core/cover' === $block_name ) {
			$add( $selector . ' > .wp-block-cover__inner-container > * + *', 'margin-block-start:' . $gap );
		} else {
			$add( $selector . ' > * + *', 'margin-block-start:' . $gap );
		}
	}

	$font_size = isset( $values['fontSize'] ) ? lumena_responsive_value( $values['fontSize'] ) : '';
	if ( '' !== $font_size ) {
		$add( $inner, 'font-size:' . $font_size );
	}

	if ( ! empty( $values['textAlign'] ) && in_array( $values['textAlign'], array( 'left', 'center', 'right', 'justify' ), true ) ) {
		$add( $inner, 'text-align:' . $values['textAlign'] );
	}

	return $rules;
}

/**
 * Adds the class of the responsive values to a rendered block and its CSS
 * to the page.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string
 */
function lumena_responsive_render( $block_content, $block ) {
	if ( '' === $block_content || empty( $block['attrs']['lumenaResponsive'] ) || ! is_array( $block['attrs']['lumenaResponsive'] ) ) {
		return $block_content;
	}
	$name = isset( $block['blockName'] ) ? $block['blockName'] : '';
	if ( ! lumena_extensions_supports( $name ) ) {
		return $block_content;
	}
	$block_type = WP_Block_Type_Registry::get_instance()->get_registered( $name );
	if ( ! $block_type ) {
		return $block_content;
	}

	$class    = wp_unique_id( 'lumena-r-' );
	$selector = '.' . $class . '.' . $class;
	$layout   = lumena_responsive_layout_type( $block, $block_type );
	$css      = '';
	foreach ( lumena_responsive_media() as $device => $media ) {
		if ( empty( $block['attrs']['lumenaResponsive'][ $device ] ) || ! is_array( $block['attrs']['lumenaResponsive'][ $device ] ) ) {
			continue;
		}
		$rules = lumena_responsive_rules( $selector, $block['attrs']['lumenaResponsive'][ $device ], $name, $layout );
		if ( ! $rules ) {
			continue;
		}
		$css .= '@media ' . $media . '{';
		foreach ( $rules as $target => $declarations ) {
			$css .= $target . '{' . implode( ';', $declarations ) . '}';
		}
		$css .= '}';
	}
	if ( '' === $css ) {
		return $block_content;
	}

	wp_enqueue_style( 'lumena-responsive' );
	wp_add_inline_style( 'lumena-responsive', $css );
	return lumena_extensions_add_to_wrapper( $block_content, array( $class ) );
}
add_filter( 'render_block', 'lumena_responsive_render', 10, 2 );
