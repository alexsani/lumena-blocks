<?php
/**
 * Tests of the responsive text alignment extension.
 *
 * @package LumenaBlocks
 */

/**
 * Responsive text alignment.
 */
class Lumena_Blocks_Responsive_Text_Align_Test extends WP_UnitTestCase {

	/**
	 * Renders a block with a text alignment attribute.
	 *
	 * @param mixed $align Value of the `lumenaTextAlign` attribute.
	 * @return string Rendered block.
	 */
	private function render( $align ) {
		return lumena_blocks_render_responsive_text_align(
			'<div class="has-text-align-left">Text</div>',
			array(
				'blockName' => 'lumena/icon',
				'attrs'     => array( 'lumenaTextAlign' => $align ),
			)
		);
	}

	/**
	 * Inline CSS added by the extensions.
	 *
	 * @return string CSS.
	 */
	private function inline_css() {
		return implode( '', (array) wp_styles()->get_data( 'lumena-blocks-extensions', 'after' ) );
	}

	/**
	 * The attribute is added to the blocks of Lumena Blocks that support text
	 * alignment.
	 */
	public function test_attribute_is_added_to_supported_blocks() {
		$support = lumena_blocks_responsive_text_align_attribute( array( 'supports' => array( 'typography' => array( 'textAlign' => true ) ) ), 'lumena/a' );
		$this->assertArrayHasKey( 'lumenaTextAlign', $support['attributes'] );

		$own = lumena_blocks_responsive_text_align_attribute( array( 'attributes' => array( 'textAlign' => array( 'type' => 'string' ) ) ), 'lumena/b' );
		$this->assertArrayHasKey( 'lumenaTextAlign', $own['attributes'] );

		$none = lumena_blocks_responsive_text_align_attribute( array( 'supports' => array( 'color' => true ) ), 'lumena/c' );
		$this->assertArrayNotHasKey( 'attributes', $none );

		$other = lumena_blocks_responsive_text_align_attribute( array( 'supports' => array( 'typography' => array( 'textAlign' => true ) ) ), 'core/paragraph' );
		$this->assertArrayNotHasKey( 'attributes', $other );
	}

	/**
	 * The blocks of Lumena Blocks get the attribute, core blocks do not.
	 */
	public function test_registered_blocks() {
		$registry = WP_Block_Type_Registry::get_instance();

		$this->assertArrayHasKey( 'lumenaTextAlign', $registry->get_registered( 'lumena/icon' )->attributes );
		$this->assertArrayNotHasKey( 'lumenaTextAlign', $registry->get_registered( 'core/paragraph' )->attributes );
		$this->assertArrayNotHasKey( 'lumenaTextAlign', $registry->get_registered( 'core/quote' )->attributes );
	}

	/**
	 * Each device gets its class and rule; mobile wins with a higher
	 * specificity.
	 */
	public function test_block_gets_classes_and_rules() {
		$html = $this->render(
			array(
				'tablet' => 'center',
				'mobile' => 'right',
			)
		);

		$this->assertSame( '<div class="has-text-align-left lumena-tablet-text-center lumena-mobile-text-right">Text</div>', $html );
		$this->assertTrue( wp_style_is( 'lumena-blocks-extensions', 'enqueued' ) );

		$css = $this->inline_css();
		$this->assertStringContainsString( '@media (max-width: 1024px){.lumena-tablet-text-center{text-align:center !important}}', $css );
		$this->assertStringContainsString( '@media (max-width: 600px){.lumena-mobile-text-right.lumena-mobile-text-right{text-align:right !important}}', $css );
	}

	/**
	 * Each rule is added once per page.
	 */
	public function test_rules_are_added_once() {
		$this->render( array( 'tablet' => 'left' ) );
		$this->render( array( 'tablet' => 'left' ) );

		$this->assertSame( 1, substr_count( $this->inline_css(), '.lumena-tablet-text-left{' ) );
	}

	/**
	 * Values that are not alignments are ignored.
	 */
	public function test_invalid_values_are_ignored() {
		$original = '<div class="has-text-align-left">Text</div>';

		$this->assertSame( $original, $this->render( null ) );
		$this->assertSame( $original, $this->render( 'center' ) );
		$this->assertSame( $original, $this->render( array( 'tablet' => 'justify;color:red' ) ) );
		$this->assertSame( $original, $this->render( array( 'desktop' => 'center' ) ) );
		$this->assertSame( $original, $this->render( array( 'tablet' => array( 'center' ) ) ) );
	}

	/**
	 * The filter runs when WordPress renders the blocks, and only on the
	 * blocks of Lumena Blocks.
	 */
	public function test_render_through_do_blocks() {
		$html = do_blocks(
			'<!-- wp:lumena/icon {"icon":"heart","lumenaTextAlign":{"tablet":"center"}} /-->'
			. '<!-- wp:paragraph {"lumenaTextAlign":{"tablet":"center"}} --><p>Text</p><!-- /wp:paragraph -->'
		);

		$this->assertMatchesRegularExpression( '/class="wp-block-lumena-icon[^"]*\blumena-tablet-text-center\b/', $html );
		$this->assertSame( 1, substr_count( $html, 'lumena-tablet-text-center' ) );
	}
}
