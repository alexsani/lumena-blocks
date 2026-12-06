<?php
/**
 * Tests of the responsive spacing extension.
 *
 * @package LumenaBlocks
 */

/**
 * Responsive spacing.
 */
class Lumena_Blocks_Responsive_Spacing_Test extends WP_UnitTestCase {

	/**
	 * Renders a block with a spacing attribute.
	 *
	 * @param mixed $spacing Value of the `lumenaSpacing` attribute.
	 * @return string Rendered block.
	 */
	private function render( $spacing ) {
		return lumena_blocks_render_responsive_spacing(
			'<div class="wp-block-lumena-icon">Content</div>',
			array(
				'blockName' => 'lumena/icon',
				'attrs'     => array( 'lumenaSpacing' => $spacing ),
			)
		);
	}

	/**
	 * Presets become custom properties and other values are checked.
	 */
	public function test_spacing_value() {
		$this->assertSame( '20px', lumena_blocks_spacing_value( '20px' ) );
		$this->assertSame( 'var(--wp--preset--spacing--40)', lumena_blocks_spacing_value( 'var:preset|spacing|40' ) );
		$this->assertSame( '', lumena_blocks_spacing_value( '' ) );
		$this->assertSame( '', lumena_blocks_spacing_value( null ) );
		$this->assertSame( '', lumena_blocks_spacing_value( '1px}body{display:none' ) );
		$this->assertSame( '', lumena_blocks_spacing_value( '1px;position:fixed' ) );
	}

	/**
	 * The attribute is added only to the blocks of Lumena Blocks with padding
	 * or margin.
	 */
	public function test_attribute_is_added_to_blocks_with_spacing() {
		$with = lumena_blocks_responsive_spacing_attribute(
			array( 'supports' => array( 'spacing' => array( 'padding' => true ) ) ),
			'lumena/with'
		);
		$this->assertArrayHasKey( 'lumenaSpacing', $with['attributes'] );

		$without = lumena_blocks_responsive_spacing_attribute(
			array( 'supports' => array( 'spacing' => array( 'blockGap' => true ) ) ),
			'lumena/without'
		);
		$this->assertArrayNotHasKey( 'attributes', $without );

		$other = lumena_blocks_responsive_spacing_attribute(
			array( 'supports' => array( 'spacing' => array( 'padding' => true ) ) ),
			'core/group'
		);
		$this->assertArrayNotHasKey( 'attributes', $other );
	}

	/**
	 * A block with values gets a class and its rules.
	 */
	public function test_block_gets_class_and_rules() {
		$html = $this->render(
			array(
				'tablet' => array( 'padding' => array( 'top' => '20px' ) ),
				'mobile' => array( 'margin' => array( 'left' => 'var:preset|spacing|40' ) ),
			)
		);

		$this->assertSame( 1, preg_match( '/class="wp-block-lumena-icon (lumena-spacing-[a-f0-9]{8})"/', $html, $match ) );

		$css = wp_style_engine_get_stylesheet_from_context( 'block-supports' );
		$this->assertStringContainsString( '.' . $match[1] . '.' . $match[1], $css );
		$this->assertStringContainsString( '@media (max-width: 1024px)', $css );
		$this->assertStringContainsString( 'padding-top:20px !important', $css );
		$this->assertStringContainsString( '@media (max-width: 600px)', $css );
		$this->assertStringContainsString( 'margin-left:var(--wp--preset--spacing--40) !important', $css );
	}

	/**
	 * A block without valid values is not changed.
	 */
	public function test_block_without_valid_values_is_not_changed() {
		$original = '<div class="wp-block-lumena-icon">Content</div>';

		$this->assertSame( $original, $this->render( null ) );
		$this->assertSame( $original, $this->render( 'tablet' ) );
		$this->assertSame( $original, $this->render( array( 'tablet' => array( 'padding' => array( 'top' => '1px}body{display:none' ) ) ) ) );
		$this->assertSame( $original, $this->render( array( 'desktop' => array( 'padding' => array( 'top' => '20px' ) ) ) ) );
	}

	/**
	 * The filter runs when WordPress renders the blocks, and only on the
	 * blocks of Lumena Blocks.
	 */
	public function test_render_through_do_blocks() {
		$html = do_blocks(
			'<!-- wp:lumena/icon {"icon":"heart","lumenaSpacing":{"tablet":{"padding":{"top":"20px"}}}} /-->'
			. '<!-- wp:group {"lumenaSpacing":{"tablet":{"padding":{"top":"20px"}}}} --><div class="wp-block-group"></div><!-- /wp:group -->'
		);

		$this->assertMatchesRegularExpression( '/class="wp-block-lumena-icon[^"]*\blumena-spacing-[a-f0-9]{8}\b/', $html );
		$this->assertSame( 1, substr_count( $html, 'lumena-spacing-' ) );
	}
}
