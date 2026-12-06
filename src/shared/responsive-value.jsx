/**
 * Responsive values of a block setting: a desktop value and the tablet and
 * mobile values that override it.
 *
 * The desktop value is a block attribute of its own, such as `size`; the
 * others are stored in an object attribute, such as
 * `sizeResponsive: { tablet, mobile }`. Mobile inherits from tablet and
 * tablet from desktop. Use responsiveValue() to read and write the value of
 * the previewed device, and <ResponsiveField> to show its control.
 */

import { __ } from '@wordpress/i18n';

import { DeviceLabel, getDevice } from './devices';

/**
 * Whether a value is set: 0 is a value, undefined and '' are not.
 *
 * @param {*} value Value.
 * @return {boolean} Whether it is set.
 */
const isSet = ( value ) => undefined !== value && null !== value && '' !== value;

/**
 * Value of a setting for a device.
 *
 * @param {Object}   options               Options.
 * @param {string}   options.device        Previewed device: Desktop, Tablet or Mobile.
 * @param {*}        options.desktop       Desktop value.
 * @param {?Object}  options.responsive    Tablet and mobile values.
 * @param {Function} options.setDesktop    Sets the desktop value.
 * @param {Function} options.setResponsive Sets the tablet and mobile values.
 * @return {{key: string, own: *, shown: *, isInherited: boolean, inheritedFrom: string, set: Function}}
 *         Device key, own value of the device, value shown (own or inherited),
 *         whether it is inherited, where from, and the setter of the device.
 */
export function responsiveValue( {
	device,
	desktop,
	responsive,
	setDesktop,
	setResponsive,
} ) {
	const { key } = getDevice( device );
	const own = 'desktop' === key ? desktop : responsive?.[ key ];

	let inherited;
	let inheritedFrom = 'desktop';
	if ( 'tablet' === key ) {
		inherited = desktop;
	} else if ( 'mobile' === key ) {
		inheritedFrom = isSet( responsive?.tablet ) ? 'tablet' : 'desktop';
		inherited = isSet( responsive?.tablet ) ? responsive.tablet : desktop;
	}

	const set = ( value ) => {
		if ( 'desktop' === key ) {
			setDesktop( value );
			return;
		}
		const next = { ...responsive, [ key ]: value };
		Object.keys( next ).forEach( ( item ) => {
			if ( ! isSet( next[ item ] ) ) {
				delete next[ item ];
			}
		} );
		setResponsive( Object.keys( next ).length ? next : undefined );
	};

	const isInherited = 'desktop' !== key && ! isSet( own ) && isSet( inherited );

	return {
		key,
		own,
		shown: isSet( own ) ? own : inherited,
		isInherited,
		inheritedFrom,
		set,
	};
}

/**
 * Control of a responsive setting: the label with the device switch, the
 * control, dimmed when its value is inherited, and a note that says where
 * the value comes from.
 *
 * @param {Object}    props               Component props.
 * @param {string}    props.label         Label.
 * @param {string}    props.device        Previewed device.
 * @param {?Function} props.setDevice     Changes the previewed device.
 * @param {Object}    props.value         Result of responsiveValue().
 * @param {Element}   props.children      Control, with its label hidden.
 * @return {Element} Field.
 */
export function ResponsiveField( { label, device, setDevice, value, children } ) {
	return (
		<div
			className={ value.isInherited ? 'lumena-inherited-field' : undefined }
			style={ { display: 'grid', gap: '8px', marginBottom: '16px' } }
		>
			{ value.isInherited && (
				<style>
					{
						'.lumena-inherited-field input,.lumena-inherited-field .components-range-control__wrapper{opacity:.5}'
					}
				</style>
			) }
			<DeviceLabel label={ label } value={ device } onChange={ setDevice } />
			{ children }
			{ value.isInherited && (
				<p style={ { margin: 0, fontSize: '12px', color: '#757575' } }>
					{ 'tablet' === value.inheritedFrom
						? __( 'Inherited from tablet.', 'lumena-blocks' )
						: __( 'Inherited from desktop.', 'lumena-blocks' ) }
				</p>
			) }
		</div>
	);
}
