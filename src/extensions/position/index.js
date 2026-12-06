/**
 * Responsive position: position, offsets and z-index of the blocks of
 * Lumena Blocks, per device.
 *
 * The control is the Position panel of the Styles tab. Every field has the
 * device switch next to its label and shows the value of the previewed
 * device, or the value it inherits, dimmed. The values are rendered on the
 * front end by includes/extensions/position.php.
 */

/* eslint-disable @wordpress/no-unsafe-wp-apis */
import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

import { isOwnBlock } from '../../shared/blocks';
import { useCanvasStyle } from '../../shared/canvas-style';
import { isSafeCssValue } from '../../shared/css-value';
import { getDevice, useDevice } from '../../shared/devices';
import {
	ResponsiveField,
	responsiveValue,
} from '../../shared/responsive-value';

/**
 * Positions that can be set.
 */
const POSITIONS = [
	{ value: '', label: __( 'Default', 'lumena-blocks' ) },
	{ value: 'static', label: __( 'Static', 'lumena-blocks' ) },
	{ value: 'relative', label: __( 'Relative', 'lumena-blocks' ) },
	{ value: 'absolute', label: __( 'Absolute', 'lumena-blocks' ) },
	{ value: 'fixed', label: __( 'Fixed', 'lumena-blocks' ) },
	{ value: 'sticky', label: __( 'Sticky', 'lumena-blocks' ) },
];

/**
 * Offsets and their labels.
 */
const SIDES = [
	{ key: 'top', label: __( 'Top', 'lumena-blocks' ) },
	{ key: 'right', label: __( 'Right', 'lumena-blocks' ) },
	{ key: 'bottom', label: __( 'Bottom', 'lumena-blocks' ) },
	{ key: 'left', label: __( 'Left', 'lumena-blocks' ) },
];

/**
 * Units of the offsets.
 */
const UNITS = [
	{ value: 'px', label: 'px', default: 0 },
	{ value: '%', label: '%', default: 0 },
	{ value: 'em', label: 'em', default: 0 },
	{ value: 'rem', label: 'rem', default: 0 },
	{ value: 'vw', label: 'vw', default: 0 },
	{ value: 'vh', label: 'vh', default: 0 },
];

/**
 * Adds the `lumenaPosition` attribute to the blocks of Lumena Blocks.
 *
 * @param {Object} settings Block settings.
 * @param {string} name     Block name.
 * @return {Object} Block settings.
 */
function addAttribute( settings, name ) {
	if ( ! isOwnBlock( name ) ) {
		return settings;
	}
	return {
		...settings,
		attributes: {
			...settings.attributes,
			lumenaPosition: { type: 'object' },
		},
	};
}

addFilter(
	'blocks.registerBlockType',
	'lumena-blocks/position/attribute',
	addAttribute
);

/**
 * Sets a field of a device in the position values, removing what is empty.
 *
 * @param {?Object} data   Position values by device.
 * @param {string}  device Device key.
 * @param {string}  field  Field name.
 * @param {*}       value  Value, empty to remove it.
 * @return {?Object} Position values, or undefined if empty.
 */
function setField( data, device, field, value ) {
	const next = {
		...data,
		[ device ]: { ...data?.[ device ], [ field ]: value },
	};
	const empty = ( item ) =>
		undefined === item || null === item || '' === item;
	if ( empty( value ) ) {
		delete next[ device ][ field ];
	}
	Object.keys( next ).forEach( ( key ) => {
		if ( ! Object.keys( next[ key ] || {} ).length ) {
			delete next[ key ];
		}
	} );
	return Object.keys( next ).length ? next : undefined;
}

/**
 * CSS declarations of the position values of a device, for the editor
 * preview.
 *
 * @param {Object} values Values of the device.
 * @return {string} Declarations.
 */
function declarations( values ) {
	let css = '';
	if (
		POSITIONS.some(
			( item ) => item.value && item.value === values.position
		)
	) {
		css += `position:${ values.position } !important;`;
	}
	SIDES.forEach( ( { key } ) => {
		if ( isSafeCssValue( values[ key ] ) ) {
			css += `${ key }:${ values[ key ] } !important;`;
		}
	} );
	if ( '' !== values.zIndex && Number.isFinite( Number( values.zIndex ) ) ) {
		css += `z-index:${ Math.trunc( Number( values.zIndex ) ) } !important;`;
	}
	return css;
}

/**
 * Position panel.
 *
 * @param {Object}    props           Component props.
 * @param {?Object}   props.data      Position values by device.
 * @param {string}    props.device    Previewed device.
 * @param {?Function} props.setDevice Changes the previewed device.
 * @param {Object}    props.fields    Result of responsiveValue() by field.
 * @return {Element} Panel.
 */
function PositionPanel( { data, device, setDevice, fields } ) {
	const hasOffsets =
		!! fields.position.shown && 'static' !== fields.position.shown;

	return (
		<PanelBody
			title={ __( 'Position', 'lumena-blocks' ) }
			initialOpen={ !! data }
		>
			<ResponsiveField
				label={ __( 'Position', 'lumena-blocks' ) }
				device={ device }
				setDevice={ setDevice }
				value={ fields.position }
			>
				<SelectControl
					label={ __( 'Position', 'lumena-blocks' ) }
					hideLabelFromVision
					value={ fields.position.shown || '' }
					options={ POSITIONS }
					onChange={ ( value ) => fields.position.set( value ) }
					help={
						'fixed' === fields.position.shown
							? __(
									'Fixed blocks stay in place when the page scrolls. Set at least one offset.',
									'lumena-blocks'
								)
							: undefined
					}
					__next40pxDefaultSize
					__nextHasNoMarginBottom
				/>
			</ResponsiveField>
			{ hasOffsets &&
				SIDES.map( ( { key, label } ) => (
					<ResponsiveField
						key={ key }
						label={ label }
						device={ device }
						setDevice={ setDevice }
						value={ fields[ key ] }
					>
						<UnitControl
							label={ label }
							hideLabelFromVision
							value={ fields[ key ].shown || '' }
							units={ UNITS }
							onChange={ ( value ) =>
								fields[ key ].set(
									/^-?\d/.test( value || '' )
										? value
										: undefined
								)
							}
							__next40pxDefaultSize
						/>
					</ResponsiveField>
				) ) }
			<ResponsiveField
				label={ __( 'Z-index', 'lumena-blocks' ) }
				device={ device }
				setDevice={ setDevice }
				value={ fields.zIndex }
			>
				<TextControl
					label={ __( 'Z-index', 'lumena-blocks' ) }
					hideLabelFromVision
					type="number"
					step={ 1 }
					value={ fields.zIndex.shown ?? '' }
					onChange={ ( value ) =>
						fields.zIndex.set(
							'' === value
								? undefined
								: Math.trunc( Number( value ) )
						)
					}
					help={ __(
						'Stacking order of positioned blocks: a higher value is shown in front.',
						'lumena-blocks'
					) }
					__next40pxDefaultSize
					__nextHasNoMarginBottom
				/>
			</ResponsiveField>
		</PanelBody>
	);
}

/**
 * Block edit with the position panel and its preview.
 *
 * @param {Object}   props           Block edit props.
 * @param {Function} props.BlockEdit Original block edit component.
 * @return {Element} Block edit.
 */
function PositionEdit( { BlockEdit, ...props } ) {
	const { clientId, attributes, setAttributes, isSelected } = props;
	const data = attributes.lumenaPosition;
	const [ device, setDevice ] = useDevice();
	const { key } = getDevice( device );

	const fields = {};
	[ 'position', 'top', 'right', 'bottom', 'left', 'zIndex' ].forEach(
		( field ) => {
			fields[ field ] = responsiveValue( {
				device,
				desktop: data?.desktop?.[ field ],
				responsive: {
					tablet: data?.tablet?.[ field ],
					mobile: data?.mobile?.[ field ],
				},
				setDesktop: ( value ) =>
					setAttributes( {
						lumenaPosition: setField(
							data,
							'desktop',
							field,
							value
						),
					} ),
				// Receives the tablet and mobile values of the field.
				setResponsive: ( values ) =>
					setAttributes( {
						lumenaPosition: setField(
							data,
							key,
							field,
							values?.[ key ]
						),
					} ),
			} );
		}
	);

	// The values of the previewed device, own or inherited.
	const shown = {};
	Object.keys( fields ).forEach( ( field ) => {
		shown[ field ] = fields[ field ].shown;
	} );
	useCanvasStyle( clientId, data ? declarations( shown ) : '' );

	return (
		<>
			<BlockEdit { ...props } />
			{ isSelected && (
				<InspectorControls group="styles">
					<PositionPanel
						data={ data }
						device={ device }
						setDevice={ setDevice }
						fields={ fields }
					/>
				</InspectorControls>
			) }
		</>
	);
}

/**
 * Adds the position panel to the blocks of Lumena Blocks.
 */
const withPosition = createHigherOrderComponent(
	( BlockEdit ) => ( props ) =>
		isOwnBlock( props.name ) ? (
			<PositionEdit { ...props } BlockEdit={ BlockEdit } />
		) : (
			<BlockEdit { ...props } />
		),
	'withLumenaPosition'
);

addFilter( 'editor.BlockEdit', 'lumena-blocks/position/edit', withPosition );
