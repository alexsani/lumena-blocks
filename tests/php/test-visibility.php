<?php
/**
 * Tests of the visibility extension.
 *
 * @package LumenaBlocks
 */

/**
 * Responsive visibility.
 */
class Lumena_Blocks_Visibility_Test extends WP_UnitTestCase {

	/**
	 * Renders a block with a visibility attribute.
	 *
	 * @param mixed $visibility Value of the `lumenaVisibility` attribute.
	 * @return string Rendered block.
	 */
	private function render( $visibility ) {
		return lumena_blocks_render_visibility(
			'<p>Content</p>',
			array(
				'blockName' => 'lumena/icon',
				'attrs'     => array( 'lumenaVisibility' => $visibility ),
			)
		);
	}

	/**
	 * Only the blocks of Lumena Blocks get the attribute.
	 */
	public function test_attribute_is_added_to_every_block() {
		$args = lumena_blocks_visibility_attribute( array(), 'lumena/icon' );
		$this->assertSame( array( 'type' => 'object' ), $args['attributes']['lumenaVisibility'] );
		$this->assertSame( array(), lumena_blocks_visibility_attribute( array(), 'core/paragraph' ) );
	}

	/**
	 * A block hidden on some devices gets their classes and rules.
	 */
	public function test_block_hidden_on_some_devices() {
		$html = $this->render(
			array(
				'tablet' => true,
				'mobile' => true,
			)
		);

		$this->assertSame( '<p class="lumena-hide-tablet lumena-hide-mobile">Content</p>', $html );

		$this->assertTrue( wp_style_is( 'lumena-blocks-extensions', 'enqueued' ) );
		$css = implode( '', wp_styles()->get_data( 'lumena-blocks-extensions', 'after' ) );
		$this->assertStringContainsString( '@media (min-width: 601px) and (max-width: 1024px){.lumena-hide-tablet{display:none !important}}', $css );
		$this->assertStringContainsString( '@media (max-width: 600px){.lumena-hide-mobile{display:none !important}}', $css );
	}

	/**
	 * A block hidden on every device is not rendered.
	 */
	public function test_block_hidden_on_every_device_is_not_rendered() {
		$html = $this->render(
			array(
				'desktop' => true,
				'tablet'  => true,
				'mobile'  => true,
			)
		);

		$this->assertSame( '', $html );
	}

	/**
	 * Devices that are not hidden or not known are ignored.
	 */
	public function test_other_values_are_ignored() {
		$this->assertSame( '<p>Content</p>', $this->render( null ) );
		$this->assertSame( '<p>Content</p>', $this->render( 'mobile' ) );
		$this->assertSame( '<p>Content</p>', $this->render( array( 'mobile' => false ) ) );
		$this->assertSame( '<p>Content</p>', $this->render( array( 'watch' => true ) ) );
	}

	/**
	 * A block for logged-in users is rendered only for them.
	 */
	public function test_block_for_logged_in_users() {
		$this->assertSame( '', $this->render( array( 'audience' => 'logged-in' ) ) );

		wp_set_current_user( self::factory()->user->create() );
		$this->assertSame( '<p>Content</p>', $this->render( array( 'audience' => 'logged-in' ) ) );
	}

	/**
	 * A block for logged-out visitors is not rendered for logged-in users.
	 */
	public function test_block_for_logged_out_visitors() {
		$this->assertSame( '<p>Content</p>', $this->render( array( 'audience' => 'logged-out' ) ) );

		wp_set_current_user( self::factory()->user->create() );
		$this->assertSame( '', $this->render( array( 'audience' => 'logged-out' ) ) );
	}

	/**
	 * The audience and the hidden devices work together; an unknown audience
	 * means everyone.
	 */
	public function test_audience_with_devices() {
		wp_set_current_user( self::factory()->user->create() );
		$this->assertSame(
			'<p class="lumena-hide-mobile">Content</p>',
			$this->render(
				array(
					'audience' => 'logged-in',
					'mobile'   => true,
				)
			)
		);
		$this->assertSame( '<p>Content</p>', $this->render( array( 'audience' => 'admins' ) ) );
	}

	/**
	 * The filter runs when WordPress renders the blocks, and only on the
	 * blocks of Lumena Blocks.
	 */
	public function test_render_through_do_blocks() {
		$html = do_blocks(
			'<!-- wp:lumena/icon {"icon":"heart","lumenaVisibility":{"mobile":true}} /-->'
			. '<!-- wp:paragraph {"lumenaVisibility":{"mobile":true}} --><p>Text</p><!-- /wp:paragraph -->'
		);

		$this->assertMatchesRegularExpression( '/class="wp-block-lumena-icon[^"]*\blumena-hide-mobile\b/', $html );
		$this->assertSame( 1, substr_count( $html, 'lumena-hide-' ) );
	}
}
