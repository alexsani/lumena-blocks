<?php
/**
 * Tests of the responsive position extension.
 *
 * @package LumenaBlocks
 */

/**
 * Responsive position.
 */
class Lumena_Blocks_Position_Test extends WP_UnitTestCase {

	/**
	 * Renders a block with a position attribute.
	 *
	 * @param mixed $position Value of the `lumenaPosition` attribute.
	 * @return string Rendered block.
	 */
	private function render( $position ) {
		return lumena_blocks_render_position(
			'<div class="wp-block-lumena-icon">Content</div>',
			array(
				'blockName' => 'lumena/icon',
				'attrs'     => array( 'lumenaPosition' => $position ),
			)
		);
	}

	/**
	 * Only the blocks of Lumena Blocks get the attribute.
	 */
	public function test_attribute_is_added_to_own_blocks() {
		$this->assertArrayHasKey( 'lumenaPosition', lumena_blocks_position_attribute( array(), 'lumena/icon' )['attributes'] );
		$this->assertSame( array(), lumena_blocks_position_attribute( array(), 'core/group' ) );
	}

	/**
	 * Values become declarations; invalid ones are dropped.
	 */
	public function test_declarations() {
		$this->assertSame(
			'position:absolute;top:10px;left:calc(50% - 2rem);z-index:5;',
			lumena_blocks_position_declarations(
				array(
					'position' => 'absolute',
					'top'      => '10px',
					'left'     => 'calc(50% - 2rem)',
					'zIndex'   => 5,
				)
			)
		);
		$this->assertSame( 'z-index:9999;', lumena_blocks_position_declarations( array( 'zIndex' => '100000' ) ) );
		$this->assertSame(
			'',
			lumena_blocks_position_declarations(
				array(
					'position' => 'absolute;color:red',
					'top'      => '1px}body{display:none',
					'zIndex'   => 'high',
				)
			)
		);
		$this->assertSame( '', lumena_blocks_position_declarations( 'absolute' ) );
	}

	/**
	 * Each device gets its rule, with a specificity that grows from desktop
	 * to mobile.
	 */
	public function test_block_gets_class_and_rules() {
		$html = $this->render(
			array(
				'desktop' => array(
					'position' => 'relative',
					'zIndex'   => 2,
				),
				'tablet'  => array( 'zIndex' => 3 ),
				'mobile'  => array(
					'position' => 'static',
				),
			)
		);

		$this->assertSame( 1, preg_match( '/class="wp-block-lumena-icon (lumena-position-[a-f0-9]{8})"/', $html, $match ) );
		$class = '.' . $match[1];

		$css = implode( '', (array) wp_styles()->get_data( 'lumena-blocks-extensions', 'after' ) );
		$this->assertStringContainsString( $class . '{position:relative;z-index:2;}', $css );
		$this->assertStringContainsString( '@media (max-width: 1024px){' . $class . $class . '{z-index:3;}}', $css );
		$this->assertStringContainsString( '@media (max-width: 600px){' . $class . $class . $class . '{position:static;}}', $css );
	}

	/**
	 * A block without valid values is not changed.
	 */
	public function test_block_without_valid_values_is_not_changed() {
		$original = '<div class="wp-block-lumena-icon">Content</div>';

		$this->assertSame( $original, $this->render( null ) );
		$this->assertSame( $original, $this->render( 'absolute' ) );
		$this->assertSame( $original, $this->render( array( 'desktop' => array( 'position' => 'floating' ) ) ) );
		$this->assertSame( $original, $this->render( array( 'watch' => array( 'zIndex' => 1 ) ) ) );
	}

	/**
	 * The filter runs when WordPress renders the blocks, and only on the
	 * blocks of Lumena Blocks.
	 */
	public function test_render_through_do_blocks() {
		$html = do_blocks(
			'<!-- wp:lumena/icon {"icon":"heart","lumenaPosition":{"desktop":{"zIndex":4}}} /-->'
			. '<!-- wp:paragraph {"lumenaPosition":{"desktop":{"zIndex":4}}} --><p>Text</p><!-- /wp:paragraph -->'
		);

		$this->assertMatchesRegularExpression( '/class="wp-block-lumena-icon[^"]*\blumena-position-[a-f0-9]{8}\b/', $html );
		$this->assertSame( 1, substr_count( $html, 'lumena-position-' ) );
	}
}
