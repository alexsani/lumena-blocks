<?php
/**
 * Entrance animation: any block appears when it scrolls into view.
 *
 * Attribute lumenaAnimation (object):
 * - effect: fade, fade-up, fade-down, fade-from-left, fade-from-right, zoom-in, zoom-out
 * - duration, delay: milliseconds
 * - easing: ease, linear, ease-in-out, smooth, bounce
 * - repeat: animate again each time the block comes back into view
 * - stagger: the inner blocks appear one after the other, staggerDelay apart
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Easing names and their CSS values (the same as the slider transitions).
 *
 * @return array<string, string>
 */
function lumena_animation_easings() {
	return array(
		'ease'        => 'ease',
		'linear'      => 'linear',
		'ease-in-out' => 'ease-in-out',
		'smooth'      => 'cubic-bezier(0.22, 0.61, 0.36, 1)',
		'bounce'      => 'cubic-bezier(0.34, 1.56, 0.64, 1)',
	);
}

/**
 * Adds the entrance animation classes and settings to a rendered block, and
 * loads the animation script and styles.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string
 */
function lumena_animation_render( $block_content, $block ) {
	if ( '' === $block_content || empty( $block['attrs']['lumenaAnimation'] ) || ! is_array( $block['attrs']['lumenaAnimation'] ) ) {
		return $block_content;
	}
	if ( ! lumena_extensions_supports( isset( $block['blockName'] ) ? $block['blockName'] : '' ) ) {
		return $block_content;
	}

	$settings = $block['attrs']['lumenaAnimation'];
	$effects  = array( 'fade', 'fade-up', 'fade-down', 'fade-from-left', 'fade-from-right', 'zoom-in', 'zoom-out' );
	$effect   = isset( $settings['effect'] ) ? (string) $settings['effect'] : '';
	if ( ! in_array( $effect, $effects, true ) ) {
		return $block_content;
	}

	$classes = array( 'lumena-animate', 'is-animate-' . $effect );
	$styles  = array();

	if ( isset( $settings['duration'] ) && is_numeric( $settings['duration'] ) && 700 !== (int) $settings['duration'] ) {
		$styles[] = '--lumena-animate-duration:' . max( 100, min( 5000, (int) $settings['duration'] ) ) . 'ms';
	}
	if ( ! empty( $settings['delay'] ) && is_numeric( $settings['delay'] ) ) {
		$styles[] = '--lumena-animate-delay:' . max( 0, min( 5000, (int) $settings['delay'] ) ) . 'ms';
	}
	$easings = lumena_animation_easings();
	if ( ! empty( $settings['easing'] ) && 'ease' !== $settings['easing'] && isset( $easings[ $settings['easing'] ] ) ) {
		$styles[] = '--lumena-animate-easing:' . $easings[ $settings['easing'] ];
	}
	if ( ! empty( $settings['stagger'] ) ) {
		$classes[] = 'has-animate-stagger';
		if ( isset( $settings['staggerDelay'] ) && is_numeric( $settings['staggerDelay'] ) && 100 !== (int) $settings['staggerDelay'] ) {
			$styles[] = '--lumena-animate-stagger:' . max( 0, min( 2000, (int) $settings['staggerDelay'] ) ) . 'ms';
		}
	}
	if ( ! empty( $settings['repeat'] ) ) {
		$classes[] = 'is-animate-repeat';
	}

	wp_enqueue_style( 'lumena-animation' );
	wp_enqueue_script( 'lumena-animation' );

	return lumena_extensions_add_to_wrapper( $block_content, $classes, $styles );
}
add_filter( 'render_block', 'lumena_animation_render', 10, 2 );
