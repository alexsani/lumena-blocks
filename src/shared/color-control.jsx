/**
 * Color control shared by the blocks and the block extensions: a swatch that
 * opens the color palettes of the theme and of WordPress, with a custom
 * color.
 */

import { __, sprintf } from '@wordpress/i18n';
import { useSettings } from '@wordpress/block-editor';
import {
	Button,
	ColorIndicator,
	ColorPalette,
	Dropdown,
} from '@wordpress/components';

/**
 * Color swatch that opens the palettes.
 *
 * @param {Object}   props               Component props.
 * @param {string}   props.label         Name of the color, such as Shadow.
 * @param {?string}  props.value         Color.
 * @param {Function} props.onChange      Sets the color, undefined to remove it.
 * @param {boolean}  [props.enableAlpha] Whether the custom color can be
 *                                       transparent.
 * @return {Element} Color control.
 */
export default function ColorControl( {
	label,
	value,
	onChange,
	enableAlpha = false,
} ) {
	const [ themeColors, defaultColors ] = useSettings(
		'color.palette.theme',
		'color.palette.default'
	);
	const origins = [
		{ name: __( 'Theme', 'lumena-blocks' ), colors: themeColors || [] },
		{ name: __( 'Default', 'lumena-blocks' ), colors: defaultColors || [] },
	].filter( ( origin ) => origin.colors.length );

	return (
		<Dropdown
			popoverProps={ { placement: 'left-start', offset: 36, shift: true } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					size="compact"
					onClick={ onToggle }
					aria-expanded={ isOpen }
					label={ sprintf(
						/* translators: %s: name of the color, such as Shadow. */
						__( 'Color: %s', 'lumena-blocks' ),
						label
					) }
					showTooltip
				>
					<ColorIndicator colorValue={ value || 'currentColor' } />
				</Button>
			) }
			renderContent={ () => (
				<div style={ { padding: '16px', width: '260px' } }>
					<ColorPalette
						colors={ origins }
						value={ value }
						onChange={ onChange }
						enableAlpha={ enableAlpha }
						clearable
						__experimentalIsRenderedInSidebar
					/>
				</div>
			) }
		/>
	);
}
