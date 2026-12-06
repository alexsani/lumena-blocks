<?php
/**
 * Tests of the icon sets and the Icon block.
 *
 * @package LumenaBlocks
 */

/**
 * Icon sets and Icon block.
 */
class Lumena_Blocks_Icon_Test extends WP_UnitTestCase {

	/**
	 * Registers the fixture sets.
	 */
	public function set_up() {
		parent::set_up();
		add_filter( 'lumena_blocks_icon_sets', array( $this, 'add_fixture_sets' ) );
		WP_Block_Supports::$block_to_render = array(
			'blockName' => 'lumena/icon',
			'attrs'     => array(),
		);
	}

	/**
	 * Restores the block being rendered.
	 */
	public function tear_down() {
		WP_Block_Supports::$block_to_render = null;
		parent::tear_down();
	}

	/**
	 * Adds the fixture sets.
	 *
	 * @param array $sets Icon sets.
	 * @return array Icon sets.
	 */
	public function add_fixture_sets( $sets ) {
		foreach ( array( 'demo', 'solid' ) as $slug ) {
			$sets[ $slug ] = array(
				'label' => $slug,
				'path'  => LUMENA_BLOCKS_TESTS_DIR . '/fixtures/icons/' . $slug,
				'url'   => 'https://example.org/' . $slug,
			);
		}
		return $sets;
	}

	/**
	 * Renders the Icon block.
	 *
	 * @param array $attributes Block attributes, merged with the defaults.
	 * @return string Rendered block.
	 */
	private function render( $attributes ) {
		$attributes = array_merge(
			array(
				'set'           => 'demo',
				'icon'          => 'arrow',
				'size'          => '48px',
				'label'         => '',
				'url'           => '',
				'opensInNewTab' => false,
			),
			$attributes
		);
		$content    = '';
		$block      = null;

		ob_start();
		require LUMENA_BLOCKS_DIR . 'src/blocks/icon/render.php';
		return ob_get_clean();
	}

	/**
	 * An icon of a registered set is returned with the set attributes.
	 */
	public function test_get_icon() {
		$icon = lumena_blocks_get_icon( 'demo', 'arrow' );

		$this->assertSame( '<path d="M5 12h14"/>', $icon['body'] );
		$this->assertSame( '2', $icon['attributes']['stroke-width'] );
	}

	/**
	 * Unknown sets, unknown icons and unsafe names return null.
	 *
	 * @dataProvider data_missing_icons
	 *
	 * @param mixed $set  Set slug.
	 * @param mixed $name Icon name.
	 */
	public function test_get_icon_returns_null( $set, $name ) {
		$this->assertNull( lumena_blocks_get_icon( $set, $name ) );
	}

	/**
	 * Sets and names without an icon.
	 *
	 * @return array[]
	 */
	public function data_missing_icons() {
		return array(
			'unknown set'    => array( 'missing', 'arrow' ),
			'unknown icon'   => array( 'demo', 'anchor' ),
			'unknown chunk'  => array( 'demo', 'zebra' ),
			'path traversal' => array( 'demo', '../../../wp-config' ),
			'set traversal'  => array( '../icons/demo', 'arrow' ),
			'uppercase'      => array( 'demo', 'Arrow' ),
			'empty name'     => array( 'demo', '' ),
			'array name'     => array( 'demo', array( 'arrow' ) ),
		);
	}

	/**
	 * A decorative icon is hidden from assistive technology.
	 */
	public function test_decorative_icon() {
		$html = $this->render( array() );

		$this->assertStringContainsString( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"', $html );
		$this->assertStringContainsString( 'width="48px" height="48px"', $html );
		$this->assertStringContainsString( 'aria-hidden="true"', $html );
		$this->assertStringContainsString( '<path d="M5 12h14"/></svg>', $html );
		$this->assertStringNotContainsString( 'role="img"', $html );
		$this->assertStringNotContainsString( '<a ', $html );
	}

	/**
	 * A labelled icon is an image with an escaped label.
	 */
	public function test_labelled_icon() {
		$html = $this->render( array( 'label' => 'Next "page"' ) );

		$this->assertStringContainsString( 'role="img" aria-label="Next &quot;page&quot;"', $html );
		$this->assertStringNotContainsString( 'aria-hidden', $html );
	}

	/**
	 * A linked icon is a link named after the label, with a decorative SVG.
	 */
	public function test_linked_icon() {
		$html = $this->render(
			array(
				'label'         => 'Next',
				'url'           => 'https://example.org/?a=1&b=2',
				'opensInNewTab' => true,
			)
		);

		$this->assertStringContainsString( '<a href="https://example.org/?a=1&#038;b=2" aria-label="Next (opens in a new tab)" target="_blank" rel="noopener">', $html );
		$this->assertStringContainsString( 'aria-hidden="true"', $html );
	}

	/**
	 * A linked icon without a label is named after the icon.
	 */
	public function test_linked_icon_without_label() {
		$html = $this->render(
			array(
				'url'      => 'https://example.org/',
				'noFollow' => true,
			)
		);

		$this->assertStringContainsString( '<a href="https://example.org/" aria-label="Arrow" rel="nofollow">', $html );
	}

	/**
	 * A link with an unsafe protocol is not rendered.
	 */
	public function test_unsafe_link_protocol_is_removed() {
		$html = $this->render( array( 'url' => 'javascript:alert(1)' ) );

		$this->assertStringNotContainsString( 'javascript', $html );
		$this->assertStringNotContainsString( '<a ', $html );
	}

	/**
	 * The size falls back to the default when it is not a length.
	 */
	public function test_invalid_size_falls_back_to_default() {
		$html = $this->render( array( 'size' => '10px" onload="alert(1)' ) );

		$this->assertStringContainsString( 'width="48px" height="48px"', $html );
		$this->assertStringNotContainsString( 'onload', $html );
	}

	/**
	 * The stroke width is kept between its limits.
	 */
	public function test_stroke_width_is_clamped() {
		$this->assertStringContainsString( 'stroke-width="1.5"', $this->render( array( 'strokeWidth' => 1.5 ) ) );
		$this->assertStringContainsString( 'stroke-width="4"', $this->render( array( 'strokeWidth' => 99 ) ) );
		$this->assertStringContainsString( 'stroke-width="0.25"', $this->render( array( 'strokeWidth' => 0 ) ) );
	}

	/**
	 * The stroke width is ignored by the sets drawn without strokes.
	 */
	public function test_stroke_width_is_ignored_by_filled_sets() {
		$html = $this->render(
			array(
				'set'         => 'solid',
				'icon'        => 'box',
				'strokeWidth' => 3,
			)
		);

		$this->assertStringNotContainsString( 'stroke-width', $html );
		$this->assertStringContainsString( 'style="fill:currentColor"', $html );
	}

	/**
	 * An icon that is not available renders nothing.
	 */
	public function test_missing_icon_renders_nothing() {
		$this->assertSame( '', $this->render( array( 'icon' => 'anchor' ) ) );
	}

	/**
	 * Attributes returned by a filter are checked before they are printed.
	 */
	public function test_filtered_attributes_are_checked() {
		$filter = static function () {
			return array(
				'attributes' => array(
					'viewBox'          => '0 0 10 10',
					'fill'             => 'red;position:fixed',
					'x" onload="alert' => '1',
				),
				'body'       => '<circle r="5"/>',
			);
		};
		add_filter( 'lumena_blocks_icon', $filter );
		$html = $this->render( array() );
		remove_filter( 'lumena_blocks_icon', $filter );

		$this->assertStringContainsString( 'viewBox="0 0 10 10"', $html );
		$this->assertStringNotContainsString( 'style=', $html );
		$this->assertStringNotContainsString( 'onload', $html );
	}

	/**
	 * The desktop rotation is an inline transform of the SVG.
	 */
	public function test_desktop_rotation() {
		$this->assertStringContainsString( 'style="fill:none;transform:rotate(45deg)"', $this->render( array( 'rotation' => 45 ) ) );
		$this->assertStringNotContainsString( 'transform', $this->render( array( 'rotation' => 0 ) ) );
		$this->assertStringNotContainsString( 'transform', $this->render( array( 'rotation' => '45deg;color:red' ) ) );
	}

	/**
	 * Tablet and mobile size and rotation become a class and its rules.
	 */
	public function test_responsive_size_and_rotation() {
		$html = $this->render(
			array(
				'rotation'           => 45,
				'sizeResponsive'     => array(
					'tablet' => '32px',
					'mobile' => '24px',
				),
				'rotationResponsive' => array( 'mobile' => 0 ),
			)
		);

		$this->assertSame( 1, preg_match( '/class="[^"]*(lumena-icon-[a-f0-9]{8})/', $html, $match ) );
		$class = $match[1];

		$css = implode( '', (array) wp_styles()->get_data( 'lumena-blocks-extensions', 'after' ) );
		$this->assertStringContainsString( '@media (max-width: 1024px){.' . $class . ' svg{width:32px !important;height:32px !important;}}', $css );
		$this->assertStringContainsString( '@media (max-width: 600px){.' . $class . '.' . $class . ' svg{width:24px !important;height:24px !important;transform:rotate(0deg) !important;}}', $css );
	}

	/**
	 * Invalid tablet and mobile values add no class.
	 */
	public function test_invalid_responsive_values_are_ignored() {
		$html = $this->render(
			array(
				'sizeResponsive'     => array( 'tablet' => '10px}body{display:none' ),
				'rotationResponsive' => array( 'mobile' => 'a lot' ),
			)
		);

		$this->assertStringNotContainsString( 'lumena-icon-', $html );
	}

	/**
	 * Sizes and rotations are validated.
	 */
	public function test_size_and_rotation_validation() {
		$this->assertSame( '2.5rem', lumena_blocks_icon_size( '2.5rem' ) );
		$this->assertSame( '', lumena_blocks_icon_size( '-10px' ) );
		$this->assertSame( '', lumena_blocks_icon_size( 48 ) );
		$this->assertSame( 90.0, lumena_blocks_icon_rotation( 90 ) );
		$this->assertSame( 360.0, lumena_blocks_icon_rotation( 999 ) );
		$this->assertSame( 12.5, lumena_blocks_icon_rotation( '12.5' ) );
		$this->assertNull( lumena_blocks_icon_rotation( null ) );
		$this->assertNull( lumena_blocks_icon_rotation( '90deg' ) );
	}
}
