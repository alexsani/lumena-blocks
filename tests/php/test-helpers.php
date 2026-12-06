<?php
/**
 * Tests of the shared helpers.
 *
 * @package LumenaBlocks
 */

/**
 * Shared helpers.
 */
class Lumena_Blocks_Helpers_Test extends WP_UnitTestCase {

	/**
	 * Values and whether they are safe CSS values.
	 *
	 * @return array[]
	 */
	public function data_css_values() {
		return array(
			'length'             => array( '20px', true ),
			'negative length'    => array( '-10px', true ),
			'zero'               => array( '0', true ),
			'keyword'            => array( 'currentColor', true ),
			'hex color'          => array( '#1C6BD8', true ),
			'function'           => array( 'clamp(1rem, 2vw, 2rem)', true ),
			'calc'               => array( 'calc(1rem + 2px)', true ),
			'custom property'    => array( 'var(--wp--preset--spacing--40)', true ),
			'local reference'    => array( 'url(#gradient)', true ),
			'view box'           => array( '0 0 24 24', true ),
			'second declaration' => array( 'red;position:fixed', false ),
			'end of rule'        => array( '1px}body{display:none', false ),
			'external URL'       => array( 'url(https://example.org/a.png)', false ),
			'important'          => array( '1px !important', false ),
			'quote'              => array( '"x"', false ),
			'markup'             => array( '<script>', false ),
			'escape'             => array( '\\3b', false ),
			'empty string'       => array( '', false ),
			'too long'           => array( str_repeat( '1', 201 ), false ),
			'number, not string' => array( 20, false ),
			'array'              => array( array( '20px' ), false ),
			'null'               => array( null, false ),
		);
	}

	/**
	 * Only single CSS values are accepted.
	 *
	 * @dataProvider data_css_values
	 *
	 * @param mixed $value    Value.
	 * @param bool  $expected Whether it is safe.
	 */
	public function test_is_safe_css_value( $value, $expected ) {
		$this->assertSame( $expected, lumena_blocks_is_safe_css_value( $value ) );
	}

	/**
	 * Without a valid URL the content is returned alone.
	 */
	public function test_link_without_url() {
		$this->assertSame( 'Text', lumena_blocks_link( 'Text', array() ) );
		$this->assertSame( 'Text', lumena_blocks_link( 'Text', array( 'url' => '' ) ) );
		$this->assertSame( 'Text', lumena_blocks_link( 'Text', array( 'url' => 'javascript:alert(1)' ) ) );
		$this->assertSame( 'Text', lumena_blocks_link( 'Text', array( 'url' => array( 'https://example.org/' ) ) ) );
	}

	/**
	 * A plain link has only its destination.
	 */
	public function test_plain_link() {
		$this->assertSame(
			'<a href="https://example.org/?a=1&#038;b=2">Text</a>',
			lumena_blocks_link( 'Text', array( 'url' => ' https://example.org/?a=1&b=2 ' ) )
		);
	}

	/**
	 * A link in a new tab gets noopener and says so in its accessible name.
	 */
	public function test_link_in_new_tab() {
		$attributes = array(
			'url'           => 'https://example.org/',
			'opensInNewTab' => true,
			'noFollow'      => true,
		);

		$this->assertSame(
			'<a href="https://example.org/" aria-label="Shop &quot;now&quot; (opens in a new tab)" target="_blank" rel="noopener nofollow">Icon</a>',
			lumena_blocks_link( 'Icon', $attributes, 'Shop "now"' )
		);
		$this->assertSame(
			'<a href="https://example.org/" target="_blank" rel="noopener nofollow">Text</a>',
			lumena_blocks_link( 'Text', $attributes )
		);
	}
}
