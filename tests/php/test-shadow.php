<?php
/**
 * Tests of the shadow extension.
 *
 * @package LumenaBlocks
 */

/**
 * Shadow.
 */
class Lumena_Blocks_Shadow_Test extends WP_UnitTestCase {

	/**
	 * Only the blocks of Lumena Blocks get the attribute.
	 */
	public function test_attribute_is_added_to_own_blocks() {
		$this->assertArrayHasKey( 'lumenaShadow', lumena_blocks_shadow_attribute( array(), 'lumena/icon' )['attributes'] );
		$this->assertSame( array(), lumena_blocks_shadow_attribute( array(), 'core/group' ) );
	}

	/**
	 * Box and shape shadows become their declarations.
	 */
	public function test_declarations() {
		$this->assertSame(
			'box-shadow:inset 0 4px 12px -2px rgba(0,0,0,0.5);',
			lumena_blocks_shadow_declaration(
				array(
					'type'   => 'box',
					'x'      => '0px; color: red',
					'y'      => '4px',
					'blur'   => '12px',
					'spread' => '-2px',
					'color'  => 'rgba(0,0,0,0.5)',
					'inset'  => true,
				)
			)
		);
		$this->assertSame(
			'filter:drop-shadow(2px 2px 0.5rem #1c6bd8);',
			lumena_blocks_shadow_declaration(
				array(
					'type'   => 'drop',
					'x'      => '2px',
					'y'      => '2px',
					'blur'   => '0.5rem',
					'spread' => '10px',
					'color'  => '#1c6bd8',
					'inset'  => true,
				)
			)
		);
		$this->assertSame(
			'filter:drop-shadow(0 0 0 rgba(0,0,0,0.25));',
			lumena_blocks_shadow_declaration(
				array(
					'type'  => 'drop',
					'color' => 'red;position:fixed',
				)
			)
		);
		$this->assertSame( '', lumena_blocks_shadow_declaration( array( 'type' => 'glow' ) ) );
		$this->assertSame( '', lumena_blocks_shadow_declaration( 'box' ) );
	}

	/**
	 * The filter runs when WordPress renders the blocks, and only on the
	 * blocks of Lumena Blocks.
	 */
	public function test_render_through_do_blocks() {
		$html = do_blocks(
			'<!-- wp:lumena/icon {"icon":"heart","lumenaShadow":{"type":"drop","y":"3px","blur":"6px","color":"#000"}} /-->'
			. '<!-- wp:paragraph {"lumenaShadow":{"type":"box"}} --><p>Text</p><!-- /wp:paragraph -->'
		);

		$this->assertSame( 1, preg_match( '/class="wp-block-lumena-icon[^"]*\b(lumena-shadow-[a-f0-9]{8})\b/', $html, $match ) );
		$this->assertSame( 1, substr_count( $html, 'lumena-shadow-' ) );

		$css = implode( '', (array) wp_styles()->get_data( 'lumena-blocks-extensions', 'after' ) );
		$this->assertStringContainsString( '.' . $match[1] . '{filter:drop-shadow(0 3px 6px #000);}', $css );
	}
}
