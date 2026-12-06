<?php
/**
 * Tests of the Accordion and Accordion item blocks.
 *
 * @package LumenaBlocks
 */

/**
 * Accordion blocks.
 */
class Lumena_Blocks_Accordion_Test extends WP_UnitTestCase {

	/**
	 * Registers the blocks from the build and the fixture icon set.
	 */
	public function set_up() {
		parent::set_up();
		if ( ! WP_Block_Type_Registry::get_instance()->is_registered( 'lumena/accordion' ) ) {
			$this->markTestSkipped( 'Run npm run build first: the blocks are registered from build/.' );
		}
		add_filter( 'lumena_blocks_icon_sets', array( $this, 'add_fixture_set' ) );
	}

	/**
	 * Adds the fixture set.
	 *
	 * @param array $sets Icon sets.
	 * @return array Icon sets.
	 */
	public function add_fixture_set( $sets ) {
		$sets['demo'] = array(
			'label' => 'demo',
			'path'  => LUMENA_BLOCKS_TESTS_DIR . '/fixtures/icons/demo',
			'url'   => 'https://example.org/demo',
		);
		return $sets;
	}

	/**
	 * Renders an accordion.
	 *
	 * @param array $attributes Attributes of the accordion.
	 * @param array $items      Attributes of the items.
	 * @return string Rendered blocks.
	 */
	private function render( $attributes, $items ) {
		$markup = '';
		foreach ( $items as $index => $item ) {
			$markup .= '<!-- wp:lumena/accordion-item ' . wp_json_encode( $item ) . ' --><!-- wp:paragraph --><p>Content ' . $index . '</p><!-- /wp:paragraph --><!-- /wp:lumena/accordion-item -->';
		}
		return do_blocks( '<!-- wp:lumena/accordion ' . wp_json_encode( (object) $attributes ) . ' -->' . $markup . '<!-- /wp:lumena/accordion -->' );
	}

	/**
	 * Items follow the accordion pattern: a heading with a button that
	 * controls a panel, hidden until found when closed.
	 */
	public function test_items_markup() {
		$html = $this->render(
			array( 'headingLevel' => 2 ),
			array(
				array(
					'title'         => 'First <strong>item</strong>',
					'openByDefault' => true,
				),
				array( 'title' => 'Second<script>alert(1)</script>' ),
			)
		);

		$this->assertSame( 2, preg_match_all( '/<h2 class="lumena-accordion-item__heading"><button type="button" class="lumena-accordion-item__toggle" id="(lumena-accordion-\d+)-toggle" aria-expanded="(true|false)" aria-controls="\1-panel">/', $html, $matches ) );
		$this->assertSame( array( 'true', 'false' ), $matches[2] );
		$this->assertStringContainsString( 'id="' . $matches[1][0] . '-panel" aria-labelledby="' . $matches[1][0] . '-toggle">', $html );
		$this->assertStringContainsString( 'id="' . $matches[1][1] . '-panel" aria-labelledby="' . $matches[1][1] . '-toggle" hidden="until-found">', $html );
		$this->assertStringContainsString( 'First <strong>item</strong>', $html );
		$this->assertStringNotContainsString( '<script>', $html );
		$this->assertStringContainsString( 'class="is-open wp-block-lumena-accordion-item"', $html );
	}

	/**
	 * The icons of both states are rendered with their classes, size and
	 * colors, on the side chosen.
	 */
	public function test_icons() {
		$html = $this->render(
			array(
				'iconClosed'      => array(
					'set'  => 'demo',
					'icon' => 'arrow',
				),
				'iconOpen'        => array(
					'set'  => 'demo',
					'icon' => 'arrow',
				),
				'iconClosedColor' => '#ff0000',
				'iconOpenColor'   => 'red;position:fixed',
				'iconSize'        => '16px',
				'iconPosition'    => 'left',
			),
			array( array( 'title' => 'Item' ) )
		);

		$this->assertStringContainsString( 'class="lumena-accordion-item__icon lumena-accordion-item__icon--closed"', $html );
		$this->assertStringContainsString( 'class="lumena-accordion-item__icon lumena-accordion-item__icon--open"', $html );
		$this->assertStringContainsString( 'width="16px" height="16px"', $html );
		$this->assertStringContainsString( 'style="--lumena-accordion-icon-closed:#ff0000;"', $html );
		$this->assertStringNotContainsString( 'position:fixed', $html );
		$this->assertStringContainsString( 'is-icon-left', $html );
		$this->assertMatchesRegularExpression( '/<\/svg><span class="lumena-accordion-item__title">Item<\/span><\/button>/', $html );
	}

	/**
	 * Without icons, or with icons that are not available, only the title is
	 * in the button.
	 */
	public function test_without_icons() {
		$hidden = $this->render( array( 'showIcon' => false ), array( array( 'title' => 'Item' ) ) );
		$this->assertStringNotContainsString( '<svg', $hidden );

		$missing = $this->render(
			array(
				'iconClosed' => array(
					'set'  => 'missing',
					'icon' => 'arrow',
				),
				'iconOpen'   => array(
					'set'  => 'demo',
					'icon' => '../wp-config',
				),
			),
			array( array( 'title' => 'Item' ) )
		);
		$this->assertStringNotContainsString( '<svg', $missing );
	}

	/**
	 * Autoclose and invalid heading levels.
	 */
	public function test_autoclose_and_heading_level() {
		$html = $this->render(
			array(
				'autoclose'    => true,
				'headingLevel' => 9,
			),
			array( array( 'title' => 'Item' ) )
		);

		$this->assertStringContainsString( 'data-autoclose="true"', $html );
		$this->assertStringContainsString( '<h3 class="lumena-accordion-item__heading">', $html );
	}

	/**
	 * Tablet and mobile icon sizes become a class of the accordion and its
	 * rules; invalid sizes are ignored.
	 */
	public function test_responsive_icon_size() {
		$html = $this->render(
			array(
				'iconSizeResponsive' => array(
					'tablet' => '28px',
					'mobile' => '1.5rem',
				),
			),
			array( array( 'title' => 'Item' ) )
		);

		$this->assertSame( 1, preg_match( '/class="[^"]*\b(lumena-accordion-[a-f0-9]{8})\b/', $html, $match ) );
		$class = '.' . $match[1];

		$css = implode( '', (array) wp_styles()->get_data( 'lumena-blocks-extensions', 'after' ) );
		$this->assertStringContainsString( '@media (max-width: 1024px){' . $class . ' .lumena-accordion-item__icon{width:28px;height:28px}}', $css );
		$this->assertStringContainsString( '@media (max-width: 600px){' . $class . $class . ' .lumena-accordion-item__icon{width:1.5rem;height:1.5rem}}', $css );

		$invalid = $this->render(
			array( 'iconSizeResponsive' => array( 'tablet' => '10px}body{display:none' ) ),
			array( array( 'title' => 'Item' ) )
		);
		$this->assertDoesNotMatchRegularExpression( '/lumena-accordion-[a-f0-9]{8}/', $invalid );
	}

	/**
	 * The title icon of an item comes before the title, with its color and
	 * size; an unsafe color is dropped.
	 */
	public function test_title_icon() {
		$html = $this->render(
			array( 'showIcon' => false ),
			array(
				array(
					'title'          => 'With icon',
					'titleIcon'      => array(
						'set'  => 'demo',
						'icon' => 'arrow',
					),
					'titleIconColor' => '#00aa00',
					'titleIconSize'  => '2em',
				),
				array(
					'title'          => 'Unsafe color',
					'titleIcon'      => array(
						'set'  => 'demo',
						'icon' => 'arrow',
					),
					'titleIconColor' => 'red;position:fixed',
				),
			)
		);

		$this->assertMatchesRegularExpression( '/<span class="lumena-accordion-item__title-icon-color" style="color:#00aa00"><svg [^>]*width="2em" height="2em" class="lumena-accordion-item__title-icon"[^>]*>.*?<\/svg><\/span><span class="lumena-accordion-item__title">With icon<\/span>/', $html );
		$this->assertMatchesRegularExpression( '/width="1.25em" height="1.25em" class="lumena-accordion-item__title-icon"[^>]*>.*?<\/svg><span class="lumena-accordion-item__title">Unsafe color/', $html );
		$this->assertStringNotContainsString( 'position:fixed', $html );
	}
}
