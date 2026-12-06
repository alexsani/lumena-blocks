/**
 * Responsive spacing: tablet and mobile padding and margin for the blocks of
 * Lumena Blocks that support them.
 *
 * The controls are in the Dimensions panel of the Styles tab and look the
 * same on every device: one Padding and one Margin control, with the device
 * switch next to their label. On Desktop they are the core controls; on
 * Tablet and Mobile the core controls, which edit the desktop values, are
 * hidden and replaced by controls of the previewed device. The values are rendered on
 * the front end by includes/extensions/responsive-spacing.php.
 */

/*
 * The Dimensions panel accepts only ToolsPanelItem children, and the spacing
 * control is the one the core panels use: both are still experimental in
 * WordPress.
 */
/* eslint-disable @wordpress/no-unsafe-wp-apis */
import { __, sprintf } from '@wordpress/i18n';
import {
	InspectorControls,
	__experimentalSpacingSizesControl as SpacingSizesControl,
} from '@wordpress/block-editor';
import { __experimentalToolsPanelItem as ToolsPanelItem } from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { createHigherOrderComponent } from '@wordpress/compose';
import { useSelect } from '@wordpress/data';
import { createPortal, useEffect, useState } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';

import { isOwnBlock } from '../../shared/blocks';
import { useCanvasStyle } from '../../shared/canvas-style';
import { DeviceSwitch, getDevice, useDevice } from '../../shared/devices';
import { clean, declarations, supportedSides, supportsProperty } from './utils';

/**
 * Class of the core controls hidden while a device other than Desktop is
 * previewed.
 */
const HIDDEN_CLASS = 'lumena-spacing-core-hidden';

/**
 * Class of the elements, next to the Padding and Margin labels, that hold
 * the device switch.
 */
const HOST_CLASS = 'lumena-spacing-device';

/**
 * Whether a block type supports padding or margin.
 *
 * @param {Object} supports Block supports.
 * @return {boolean} Whether it supports responsive spacing.
 */
const isSupported = ( supports ) =>
	supportsProperty( supports, 'padding' ) ||
	supportsProperty( supports, 'margin' );

/**
 * Adds the `lumenaSpacing` attribute to the blocks that support padding or
 * margin and are registered only in JavaScript.
 *
 * @param {Object} settings Block settings.
 * @param {string} name     Block name.
 * @return {Object} Block settings.
 */
function addAttribute( settings, name ) {
	if ( ! isOwnBlock( name ) ) {
		return settings;
	}
	if ( ! isSupported( settings.supports ) ) {
		return settings;
	}
	return {
		...settings,
		attributes: {
			...settings.attributes,
			lumenaSpacing: { type: 'object' },
		},
	};
}

addFilter(
	'blocks.registerBlockType',
	'lumena-blocks/responsive-spacing/attribute',
	addAttribute
);

/**
 * Finds the Padding and Margin controls of the block inspector, hides the
 * core ones while a device other than Desktop is previewed, and returns the
 * elements, next to the label of the visible controls, that hold the device
 * switch.
 *
 * The core controls have no class of their own, so they are found by their
 * label, translated by WordPress with the same strings. The inspector
 * re-renders often, so an observer checks the controls again when it
 * changes.
 *
 * @param {boolean} isActive  Whether the block is selected.
 * @param {boolean} isDesktop Whether Desktop is previewed.
 * @return {Element[]} Elements that hold the device switch.
 */
function useSpacingLabels( isActive, isDesktop ) {
	const [ hosts, setHosts ] = useState( [] );

	useEffect( () => {
		if ( ! isActive ) {
			setHosts( [] );
			return;
		}

		// Core strings: no text domain, so the WordPress translation is used.
		const labels = [ __( 'Padding' ), __( 'Margin' ) ];

		const update = () => {
			const found = [];
			document
				.querySelectorAll(
					'.block-editor-block-inspector .components-tools-panel-item'
				)
				.forEach( ( item ) => {
					const label = item.querySelector(
						'legend, label, .components-base-control__label, .spacing-sizes-control__label'
					);
					const text = label?.firstChild?.textContent?.trim();
					const isOwn = item.classList.contains(
						'lumena-spacing-item'
					);
					if ( ! label || ( ! isOwn && ! labels.includes( text ) ) ) {
						return;
					}

					const isHidden = ! isOwn && ! isDesktop;
					item.classList.toggle( HIDDEN_CLASS, isHidden );
					item.style.display = isHidden ? 'none' : '';
					if ( isHidden ) {
						return;
					}

					let host = label.querySelector( `.${ HOST_CLASS }` );
					if ( ! host ) {
						host = document.createElement( 'span' );
						host.className = HOST_CLASS;
						host.style.display = 'inline-flex';
						host.style.verticalAlign = 'middle';
						host.style.marginInlineStart = '4px';
						label.appendChild( host );
					}
					found.push( host );
				} );

			setHosts( ( current ) =>
				current.length === found.length &&
				current.every( ( host, index ) => host === found[ index ] )
					? current
					: found
			);
		};

		update();
		const observer = new window.MutationObserver( update );
		observer.observe( document.body, { childList: true, subtree: true } );

		return () => {
			observer.disconnect();
			document
				.querySelectorAll( `.${ HIDDEN_CLASS }` )
				.forEach( ( item ) => {
					item.classList.remove( HIDDEN_CLASS );
					item.style.display = '';
				} );
			document
				.querySelectorAll( `.${ HOST_CLASS }` )
				.forEach( ( host ) => host.remove() );
		};
	}, [ isActive, isDesktop ] );

	return hosts;
}

/**
 * Sides of a spacing value as an object: the core stores a single value for
 * all the sides as a string.
 *
 * @param {string|Object|undefined} value Spacing value.
 * @return {Object} Values by side.
 */
function toSides( value ) {
	if ( 'string' === typeof value ) {
		return { top: value, right: value, bottom: value, left: value };
	}
	return value || {};
}

/**
 * Padding or Margin control of the previewed device, in the Dimensions
 * panel.
 *
 * The sides without a value of the device show the value they inherit:
 * tablet from desktop, mobile from tablet then desktop. When every side is
 * inherited the control is dimmed. Only the sides that differ from the
 * inherited value are stored.
 *
 * @param {Object}   props               Component props.
 * @param {string}   props.clientId      Block client ID.
 * @param {string}   props.property      `padding` or `margin`.
 * @param {Object}   props.supports      Block supports.
 * @param {?Object}  props.spacing       Responsive spacing.
 * @param {?Object}  props.style         Block style, with the desktop values.
 * @param {Function} props.setAttributes Updates the attributes.
 * @param {string}   props.device        Previewed device.
 * @return {Element} Control.
 */
function DeviceSpacingControl( {
	clientId,
	property,
	supports,
	spacing,
	style,
	setAttributes,
	device,
} ) {
	const { key, label: deviceLabel } = getDevice( device );
	const label =
		'padding' === property
			? __( 'Padding', 'lumena-blocks' )
			: __( 'Margin', 'lumena-blocks' );
	const values = spacing?.[ key ]?.[ property ];

	const desktopValues = toSides( style?.spacing?.[ property ] );
	const tabletValues = spacing?.tablet?.[ property ] || {};
	const inherited =
		'mobile' === key
			? { ...desktopValues, ...tabletValues }
			: desktopValues;
	const shown = { ...inherited, ...values };
	const hasInherited = Object.keys( inherited ).length > 0;
	const ownCount = Object.keys( values || {} ).length;
	const isInherited = hasInherited && ! ownCount;

	let help;
	if ( hasInherited && Object.keys( shown ).length > ownCount ) {
		const fromTablet =
			'mobile' === key && Object.keys( tabletValues ).length;
		if ( isInherited ) {
			help = fromTablet
				? __( 'Inherited from tablet.', 'lumena-blocks' )
				: __( 'Inherited from desktop.', 'lumena-blocks' );
		} else {
			help = fromTablet
				? __(
						'The sides not set here are inherited from tablet.',
						'lumena-blocks'
					)
				: __(
						'The sides not set here are inherited from desktop.',
						'lumena-blocks'
					);
		}
	}

	const update = ( next ) => {
		// Keep only the sides that differ from the inherited value.
		const own = {};
		Object.entries( next || {} ).forEach( ( [ side, value ] ) => {
			if ( value !== inherited[ side ] || values?.[ side ] ) {
				own[ side ] = value;
			}
		} );
		setAttributes( {
			lumenaSpacing: clean( {
				...spacing,
				[ key ]: { ...spacing?.[ key ], [ property ]: own },
			} ),
		} );
	};

	return (
		<ToolsPanelItem
			className={ `lumena-spacing-item${
				isInherited ? ' lumena-spacing-inherited' : ''
			}` }
			label={ sprintf(
				/* translators: 1: Padding or Margin, 2: device, such as Tablet. */
				__( '%1$s (%2$s)', 'lumena-blocks' ),
				label,
				deviceLabel
			) }
			hasValue={ () => !! values }
			onDeselect={ () =>
				setAttributes( {
					lumenaSpacing: clean( {
						...spacing,
						[ key ]: {
							...spacing?.[ key ],
							[ property ]: undefined,
						},
					} ),
				} )
			}
			resetAllFilter={ ( attributes ) => ( {
				...attributes,
				lumenaSpacing: undefined,
			} ) }
			isShownByDefault
			panelId={ clientId }
		>
			{ isInherited && (
				<style>
					{
						'.lumena-spacing-inherited .spacing-sizes-control > :not(.spacing-sizes-control__header){opacity:.5}'
					}
				</style>
			) }
			<SpacingSizesControl
				label={ label }
				values={ shown }
				onChange={ update }
				sides={ supportedSides( supports, property ) }
				minimumCustomValue={ 'margin' === property ? -Infinity : 0 }
				showSideInLabel={ false }
				allowReset={ false }
			/>
			{ help && (
				<p
					className="components-base-control__help"
					style={ {
						margin: '8px 0 0',
						fontSize: '12px',
						color: '#757575',
					} }
				>
					{ help }
				</p>
			) }
		</ToolsPanelItem>
	);
}

/**
 * Block edit with the responsive spacing controls and their preview.
 *
 * @param {Object}   props           Block edit props.
 * @param {Object}   props.supports  Block supports.
 * @param {Function} props.BlockEdit Original block edit component.
 * @return {Element} Block edit.
 */
function ResponsiveSpacingEdit( { supports, BlockEdit, ...props } ) {
	const { clientId, attributes, setAttributes, isSelected } = props;
	const spacing = attributes.lumenaSpacing;
	const [ device, setDevice ] = useDevice();
	const isDesktop = 'desktop' === getDevice( device ).key;

	// Tablet values on Tablet, tablet then mobile values on Mobile.
	let css = '';
	if ( ! isDesktop ) {
		css = declarations( spacing?.tablet );
	}
	if ( 'Mobile' === device ) {
		css += declarations( spacing?.mobile );
	}
	useCanvasStyle( clientId, css );

	const hosts = useSpacingLabels( isSelected, isDesktop );

	if ( ! isSelected ) {
		return <BlockEdit { ...props } />;
	}

	return (
		<>
			<BlockEdit { ...props } />
			{ setDevice &&
				hosts.map( ( host, index ) =>
					createPortal(
						<DeviceSwitch
							key={ index }
							value={ device }
							onChange={ setDevice }
						/>,
						host
					)
				) }
			<InspectorControls group="dimensions">
				{ ! isDesktop &&
					[ 'padding', 'margin' ].map(
						( property ) =>
							supportsProperty( supports, property ) && (
								<DeviceSpacingControl
									key={ property }
									clientId={ clientId }
									property={ property }
									supports={ supports }
									spacing={ spacing }
									style={ attributes.style }
									setAttributes={ setAttributes }
									device={ device }
								/>
							)
					) }
			</InspectorControls>
		</>
	);
}

/**
 * Adds the responsive spacing to the blocks of Lumena Blocks that support
 * padding or margin.
 */
const withResponsiveSpacing = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const supports = useSelect(
			( select ) =>
				select( 'core/blocks' ).getBlockType( props.name )?.supports,
			[ props.name ]
		);

		if ( ! isOwnBlock( props.name ) || ! isSupported( supports ) ) {
			return <BlockEdit { ...props } />;
		}

		return (
			<ResponsiveSpacingEdit
				{ ...props }
				supports={ supports }
				BlockEdit={ BlockEdit }
			/>
		);
	},
	'withLumenaResponsiveSpacing'
);

addFilter(
	'editor.BlockEdit',
	'lumena-blocks/responsive-spacing/edit',
	withResponsiveSpacing
);
