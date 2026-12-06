<?php
/**
 * Accordion item block: front-end markup.
 *
 * It follows the accordion pattern of the WAI-ARIA Authoring Practices: a
 * heading that holds a button with `aria-expanded` and `aria-controls`, and
 * a panel. A closed panel is `hidden="until-found"`, so the find-in-page of
 * the browser opens it. The script of the Accordion block toggles the items.
 *
 * Variables exposed by WordPress:
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Content of the panel.
 * @var WP_Block $block      Block instance, with the context of the Accordion.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$lumena_blocks_context = $block->context;
$lumena_blocks_level   = (int) ( $lumena_blocks_context['lumena/accordion/headingLevel'] ?? 3 );
$lumena_blocks_level   = $lumena_blocks_level >= 1 && $lumena_blocks_level <= 6 ? $lumena_blocks_level : 3;
$lumena_blocks_open    = ! empty( $attributes['openByDefault'] );
$lumena_blocks_id      = wp_unique_id( 'lumena-accordion-' );

$lumena_blocks_icons = '';
if ( $lumena_blocks_context['lumena/accordion/showIcon'] ?? true ) {
	$lumena_blocks_size = lumena_blocks_icon_size( $lumena_blocks_context['lumena/accordion/iconSize'] ?? '' );
	$lumena_blocks_size = '' !== $lumena_blocks_size ? $lumena_blocks_size : '20px';

	$lumena_blocks_icons = lumena_blocks_icon_markup(
		$lumena_blocks_context['lumena/accordion/iconClosed'] ?? array(
			'set'  => 'lucide',
			'icon' => 'plus',
		),
		$lumena_blocks_size,
		'lumena-accordion-item__icon lumena-accordion-item__icon--closed'
	) . lumena_blocks_icon_markup(
		$lumena_blocks_context['lumena/accordion/iconOpen'] ?? array(
			'set'  => 'lucide',
			'icon' => 'minus',
		),
		$lumena_blocks_size,
		'lumena-accordion-item__icon lumena-accordion-item__icon--open'
	);
}

// Icon of the title, chosen for this item, with its own color and size.
$lumena_blocks_title_icon = '';
if ( ! empty( $attributes['titleIcon'] ) ) {
	$lumena_blocks_title_size = lumena_blocks_icon_size( $attributes['titleIconSize'] ?? '' );
	$lumena_blocks_title_icon = lumena_blocks_icon_markup(
		$attributes['titleIcon'],
		'' !== $lumena_blocks_title_size ? $lumena_blocks_title_size : '1.25em',
		'lumena-accordion-item__title-icon'
	);
	if ( '' !== $lumena_blocks_title_icon && ! empty( $attributes['titleIconColor'] ) && lumena_blocks_is_safe_css_value( $attributes['titleIconColor'] ) ) {
		$lumena_blocks_title_icon = '<span class="lumena-accordion-item__title-icon-color" style="color:' . esc_attr( $attributes['titleIconColor'] ) . '">' . $lumena_blocks_title_icon . '</span>';
	}
}

$lumena_blocks_title = $lumena_blocks_title_icon . '<span class="lumena-accordion-item__title">' . wp_kses_post( $attributes['title'] ?? '' ) . '</span>';
$lumena_blocks_label = 'left' === ( $lumena_blocks_context['lumena/accordion/iconPosition'] ?? 'right' )
	? $lumena_blocks_icons . $lumena_blocks_title
	: $lumena_blocks_title . $lumena_blocks_icons;

$lumena_blocks_heading = sprintf(
	'<h%1$d class="lumena-accordion-item__heading"><button type="button" class="lumena-accordion-item__toggle" id="%2$s-toggle" aria-expanded="%3$s" aria-controls="%2$s-panel">%4$s</button></h%1$d>',
	$lumena_blocks_level,
	esc_attr( $lumena_blocks_id ),
	$lumena_blocks_open ? 'true' : 'false',
	$lumena_blocks_label
);
?>
<div <?php echo get_block_wrapper_attributes( $lumena_blocks_open ? array( 'class' => 'is-open' ) : array() ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes(). ?>>
	<?php echo $lumena_blocks_heading; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Title through wp_kses_post(), icons built with escaped attributes. ?>
	<div class="lumena-accordion-item__panel" id="<?php echo esc_attr( $lumena_blocks_id ); ?>-panel" aria-labelledby="<?php echo esc_attr( $lumena_blocks_id ); ?>-toggle"<?php echo $lumena_blocks_open ? '' : ' hidden="until-found"'; ?>>
		<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Inner blocks already rendered and escaped. ?>
	</div>
</div>
