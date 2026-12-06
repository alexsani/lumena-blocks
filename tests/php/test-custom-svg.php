<?php
/**
 * Tests of the custom SVG icons of the Pro version.
 *
 * @package LumenaBlocks
 */

/**
 * Custom SVG icons.
 */
class Lumena_Blocks_Custom_Svg_Test extends WP_UnitTestCase {

	/**
	 * Shapes and the allowed root attributes are kept.
	 */
	public function test_valid_svg_is_kept() {
		$icon = lumena_blocks_pro_parse_svg(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="24" class="a"><g><path d="M5 12h14" stroke-linecap="round"/><circle cx="12" cy="12" r="3"/></g></svg>'
		);

		$this->assertSame(
			array(
				'viewBox'      => '0 0 24 24',
				'fill'         => 'none',
				'stroke'       => 'currentColor',
				'stroke-width' => '2',
			),
			$icon['attributes']
		);
		$this->assertSame( '<g><path d="M5 12h14" stroke-linecap="round" /><circle cx="12" cy="12" r="3" /></g>', $icon['body'] );
	}

	/**
	 * Gradients keep the case of their element and attribute names.
	 */
	public function test_gradient_names_keep_their_case() {
		$icon = lumena_blocks_pro_parse_svg(
			'<svg viewBox="0 0 24 24"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect width="24" height="24" fill="url(#g)"/></svg>'
		);

		$this->assertStringContainsString( '<linearGradient id="g" gradientUnits="userSpaceOnUse">', $icon['body'] );
		$this->assertStringContainsString( 'fill="url(#g)"', $icon['body'] );
	}

	/**
	 * Markup that can run code or load external content is removed.
	 *
	 * @dataProvider data_unsafe_markup
	 *
	 * @param string $markup    SVG markup.
	 * @param string $forbidden Text that must not be in the result.
	 */
	public function test_unsafe_markup_is_removed( $markup, $forbidden ) {
		$icon   = lumena_blocks_pro_parse_svg( $markup );
		$result = $icon ? wp_json_encode( $icon ) : '';

		$this->assertStringNotContainsStringIgnoringCase( $forbidden, $result );
	}

	/**
	 * Unsafe markup and the text it must not leave.
	 *
	 * @return array[]
	 */
	public function data_unsafe_markup() {
		return array(
			'script element'     => array( '<svg viewBox="0 0 1 1"><script>alert(1)</script><path d="M0 0"/></svg>', 'alert' ),
			'style element'      => array( '<svg viewBox="0 0 1 1"><style>*{display:none}</style><path d="M0 0"/></svg>', 'display' ),
			'event handler'      => array( '<svg viewBox="0 0 1 1"><path d="M0 0" onclick="alert(1)"/></svg>', 'onclick' ),
			'root event handler' => array( '<svg viewBox="0 0 1 1" onload="alert(1)"><path d="M0 0"/></svg>', 'onload' ),
			'foreign content'    => array( '<svg viewBox="0 0 1 1"><foreignObject><iframe src="https://example.org"></iframe></foreignObject><path d="M0 0"/></svg>', 'iframe' ),
			'link'               => array( '<svg viewBox="0 0 1 1"><a href="javascript:alert(1)"><path d="M0 0"/></a></svg>', 'javascript' ),
			'external use'       => array( '<svg viewBox="0 0 1 1"><use href="https://example.org/a.svg#b"/><path d="M0 0"/></svg>', 'example.org' ),
			'external image'     => array( '<svg viewBox="0 0 1 1"><image href="https://example.org/a.png"/><path d="M0 0"/></svg>', 'example.org' ),
			'inline style'       => array( '<svg viewBox="0 0 1 1"><path d="M0 0" style="position:fixed"/></svg>', 'position' ),
			'text'               => array( '<svg viewBox="0 0 1 1"><text>Hello</text><path d="M0 0"/></svg>', 'Hello' ),
			'stray text'         => array( '<svg viewBox="0 0 1 1">Hello<path d="M0 0"/></svg>', 'Hello' ),
			'root fill'          => array( '<svg viewBox="0 0 1 1" fill="red;position:fixed"><path d="M0 0"/></svg>', 'position' ),
			'animation'          => array( '<svg viewBox="0 0 1 1"><path d="M0 0"><animate attributeName="d" values="x"/></path></svg>', 'animate' ),
		);
	}

	/**
	 * Markup that is not an SVG, or an SVG without shapes, is not an icon.
	 */
	public function test_invalid_markup_is_not_an_icon() {
		$this->assertNull( lumena_blocks_pro_parse_svg( '' ) );
		$this->assertNull( lumena_blocks_pro_parse_svg( '<p>Hello</p>' ) );
		$this->assertNull( lumena_blocks_pro_parse_svg( '<svg viewBox="0 0 1 1"></svg>' ) );
		$this->assertNull( lumena_blocks_pro_parse_svg( '<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>' ) );
	}

	/**
	 * The custom icon is used only by the custom set.
	 */
	public function test_custom_icon_is_used_only_by_the_custom_set() {
		$svg = '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>';

		$custom = lumena_blocks_pro_custom_icon(
			null,
			array(
				'set'    => 'custom',
				'proSvg' => $svg,
			)
		);
		$this->assertSame( '<path d="M0 0" />', $custom['body'] );

		$other = lumena_blocks_pro_custom_icon(
			null,
			array(
				'set'    => 'lucide',
				'proSvg' => $svg,
			)
		);
		$this->assertNull( $other );
	}
}
