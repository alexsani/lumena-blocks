/**
 * Devices of the responsive extensions: options, previewed device and the
 * device switch, which changes the preview of the whole editor as the device
 * menu of the top bar does.
 */

import { __, sprintf } from '@wordpress/i18n';
import { Button, Dropdown, NavigableMenu } from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { desktop, mobile, tablet } from '@wordpress/icons';

/**
 * Devices: preview name of the editor, key of the stored values, label, icon.
 */
export const DEVICES = [
	{
		value: 'Desktop',
		key: 'desktop',
		icon: desktop,
		label: __( 'Desktop', 'lumena-blocks' ),
	},
	{
		value: 'Tablet',
		key: 'tablet',
		icon: tablet,
		label: __( 'Tablet', 'lumena-blocks' ),
	},
	{
		value: 'Mobile',
		key: 'mobile',
		icon: mobile,
		label: __( 'Mobile', 'lumena-blocks' ),
	},
];

/**
 * Returns a device by its preview name.
 *
 * @param {string} value Preview name: Desktop, Tablet or Mobile.
 * @return {Object} Device.
 */
export const getDevice = ( value ) =>
	DEVICES.find( ( device ) => device.value === value ) || DEVICES[ 0 ];

/**
 * Previewed device and its setter. Editors without the device preview, such
 * as the widgets editor, always use Desktop and have no setter.
 *
 * @return {[string, ?Function]} Device preview name and setter.
 */
export function useDevice() {
	const device = useSelect( ( select ) => {
		const editor = select( 'core/editor' );
		return editor?.getDeviceType ? editor.getDeviceType() : 'Desktop';
	}, [] );
	const editorDispatch = useDispatch( 'core/editor' );
	return [ device, editorDispatch?.setDeviceType ];
}

/**
 * Label style of the controls, as the BaseControl label of the core.
 */
const LABEL_STYLE = {
	fontSize: '11px',
	fontWeight: 500,
	lineHeight: 1.4,
	textTransform: 'uppercase',
};

/**
 * Device switch: a small button with the icon of the previewed device, which
 * opens the menu of the devices.
 *
 * @param {Object}   props          Component props.
 * @param {string}   props.value    Previewed device.
 * @param {Function} props.onChange Changes the previewed device.
 * @return {Element} Device switch.
 */
export function DeviceSwitch( { value, onChange } ) {
	const current = getDevice( value );

	return (
		<Dropdown
			popoverProps={ { placement: 'bottom-start' } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Button
					size="small"
					icon={ current.icon }
					label={ sprintf(
						/* translators: %s: previewed device, such as Tablet. */
						__( 'Preview: %s', 'lumena-blocks' ),
						current.label
					) }
					onClick={ onToggle }
					aria-expanded={ isOpen }
					style={ { color: 'var(--wp-admin-theme-color)' } }
				/>
			) }
			renderContent={ ( { onClose } ) => (
				<NavigableMenu
					orientation="vertical"
					style={ { display: 'grid', gap: '4px', padding: '4px' } }
				>
					{ DEVICES.map( ( device ) => (
						<Button
							key={ device.value }
							icon={ device.icon }
							label={ device.label }
							isPressed={ device.value === current.value }
							onClick={ () => {
								onChange( device.value );
								onClose();
							} }
						/>
					) ) }
				</NavigableMenu>
			) }
		/>
	);
}

/**
 * Control label followed by the device switch, as the responsive controls of
 * the core show it. Without a setter (editors without the device preview)
 * only the label is shown.
 *
 * @param {Object}    props          Component props.
 * @param {string}    props.label    Label.
 * @param {string}    props.value    Previewed device.
 * @param {?Function} props.onChange Changes the previewed device.
 * @return {Element} Label with the device switch.
 */
export function DeviceLabel( { label, value, onChange } ) {
	return (
		<div
			style={ {
				display: 'flex',
				alignItems: 'center',
				gap: '4px',
				minHeight: '24px',
			} }
		>
			<span style={ LABEL_STYLE }>{ label }</span>
			{ onChange && (
				<DeviceSwitch value={ value } onChange={ onChange } />
			) }
		</div>
	);
}
