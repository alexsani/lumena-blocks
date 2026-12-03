<?php
/**
 * Plugin Name:       Lumena Slider
 * Description:       Gutenberg block to build sliders where every slide is a "page" that can contain any other block.
 * Version:           2.1.0
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       lumena-slider
 *
 * @package LumenaSlider
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'LUMENA_SLIDER_VERSION', '2.1.0' );

/**
 * Registers the Slider and Slide blocks.
 */
function lumena_slider_register_blocks() {
	// Shared editor helpers (responsive fields), a dependency of both editor scripts.
	$asset = include __DIR__ . '/blocks/shared/responsive.asset.php';
	wp_register_script(
		'lumena-slider-editor-shared',
		plugins_url( 'blocks/shared/responsive.js', __FILE__ ),
		$asset['dependencies'],
		$asset['version'],
		false
	);

	register_block_type( __DIR__ . '/blocks/slider' );
	register_block_type( __DIR__ . '/blocks/slide' );
}
add_action( 'init', 'lumena_slider_register_blocks' );

/**
 * Loads the slider stylesheet in the editor sidebar too, so the transition
 * preview in the block settings uses the same styles as the frontend.
 */
function lumena_slider_editor_assets() {
	wp_enqueue_style( 'lumena-slider-style' );
}
add_action( 'enqueue_block_editor_assets', 'lumena_slider_editor_assets' );

/**
 * Images loaded when needed.
 *
 * The first slide is left as it is. In the other slides the background images
 * and the images of the content are held back, and view.js loads them shortly
 * before the slide is shown: the slides in view, the previous one and the next
 * ones. With many slides, the page no longer downloads every image at once.
 *
 * - Background images: the image values are moved from the style attribute of
 *   the background layer to data-lumena-bg-style.
 * - Images: they get loading="lazy" and are marked with data-lumena-defer;
 *   once WordPress has added srcset and sizes, their src and srcset are moved
 *   to data-lumena-src and data-lumena-srcset (see
 *   lumena_slider_defer_content_image()). Where WordPress does not filter the
 *   images, they keep loading="lazy" only.
 *
 * The saved content is not changed: everything happens when the page is
 * rendered. Turned off per slider with the "Load images when needed" option
 * (lazyImages attribute).
 *
 * @param string $block_content Rendered slider.
 * @param array  $block         Parsed block.
 * @return string
 */
function lumena_slider_defer_images( $block_content, $block ) {
	if ( '' === $block_content || ( isset( $block['attrs']['lazyImages'] ) && false === $block['attrs']['lazyImages'] ) ) {
		return $block_content;
	}

	$tags  = new WP_HTML_Tag_Processor( $block_content );
	$slide = -1;
	while ( $tags->next_tag() ) {
		if ( $tags->has_class( 'lumena-slide' ) ) {
			++$slide;
			if ( $slide > 0 ) {
				$tags->set_attribute( 'data-lumena-lazy', true );
			}
			continue;
		}
		if ( $slide < 1 ) {
			continue;
		}

		if ( $tags->has_class( 'lumena-slide__bg' ) ) {
			$style   = (string) $tags->get_attribute( 'style' );
			$pattern = '/--lumena-bg-image(?:-tablet|-mobile)?\s*:\s*url\([^)]*\)\s*;?/';
			if ( preg_match_all( $pattern, $style, $matches ) ) {
				$images = array_map(
					function ( $declaration ) {
						return rtrim( trim( $declaration ), ';' );
					},
					$matches[0]
				);
				$tags->set_attribute( 'data-lumena-bg-style', implode( ';', $images ) );
				$tags->set_attribute( 'style', trim( preg_replace( $pattern, '', $style ) ) );
			}
		} elseif ( 'IMG' === $tags->get_tag() ) {
			$tags->set_attribute( 'loading', 'lazy' );
			$tags->remove_attribute( 'fetchpriority' );
			$tags->set_attribute( 'data-lumena-defer', true );
		}
	}
	return $tags->get_updated_html();
}
add_filter( 'render_block_lumena/slider', 'lumena_slider_defer_images', 10, 2 );

/**
 * Holds back the source of an image marked by lumena_slider_defer_images(),
 * after WordPress has added its srcset and sizes.
 *
 * @param string $image Image tag.
 * @return string
 */
function lumena_slider_defer_content_image( $image ) {
	if ( false === strpos( $image, 'data-lumena-defer' ) ) {
		return $image;
	}
	$tags = new WP_HTML_Tag_Processor( $image );
	if ( ! $tags->next_tag( 'img' ) || null === $tags->get_attribute( 'data-lumena-defer' ) ) {
		return $image;
	}
	foreach ( array( 'src', 'srcset' ) as $name ) {
		$value = $tags->get_attribute( $name );
		if ( is_string( $value ) && '' !== $value ) {
			$tags->set_attribute( 'data-lumena-' . $name, $value );
			$tags->remove_attribute( $name );
		}
	}
	$tags->remove_attribute( 'data-lumena-defer' );
	$tags->remove_attribute( 'fetchpriority' );
	return $tags->get_updated_html();
}
add_filter( 'wp_content_img_tag', 'lumena_slider_defer_content_image', 20 );
