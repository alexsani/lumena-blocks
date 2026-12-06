/**
 * Responsive spacing: tablet and mobile padding and margin for every block
 * that supports them.
 *
 * The control is in the Dimensions panel of the Styles tab, under the core
 * Padding and Margin. Its device switch changes the preview of the whole
 * editor and shows the values of that device. The values are rendered on the
 * front end by includes/extensions/responsive-spacing.php.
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
import { addFilter } from '@wordpress/hooks';

import { useCanvasStyle } from '../../shared/canvas-style';
import { DeviceLabel, getDevice, useDevice } from '../../shared/devices';
import { clean, declarations, supportedSides, supportsProperty } from './utils';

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
 * @return {Object} Block settings.
 */
function addAttribute( settings ) {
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
 * Responsive spacing control, in the Dimensions panel.
 *
 * @param {Object}   props               Component props.
 * @param {string}   props.clientId      Block client ID.
 * @param {Object}   props.supports      Block supports.
 * @param {?Object}  props.spacing       Responsive spacing.
 * @param {Function} props.setAttributes Updates the attributes.
 * @param {string}   props.device        Previewed device.
 * @param {Function} props.setDevice     Changes the previewed device.
 * @return {Element} Control.
 */
function ResponsiveSpacingControl( {
	clientId,
	supports,
	spacing,
	setAttributes,
	device,
	setDevice,
} ) {
	const { key, label: deviceLabel } = getDevice( device );
	const labels = {
		/* translators: %s: device, such as Tablet. */
		padding: sprintf( __( 'Padding · %s', 'lumena-blocks' ), deviceLabel ),
		/* translators: %s: device, such as Tablet. */
		margin: sprintf( __( 'Margin · %s', 'lumena-blocks' ), deviceLabel ),
	};

	const update = ( property, values ) =>
		setAttributes( {
			lumenaSpacing: clean( {
				...spacing,
				[ key ]: { ...spacing?.[ key ], [ property ]: values },
			} ),
		} );

	return (
		<ToolsPanelItem
			label={ __( 'Responsive spacing', 'lumena-blocks' ) }
			hasValue={ () => !! spacing }
			onDeselect={ () => setAttributes( { lumenaSpacing: undefined } ) }
			resetAllFilter={ ( attributes ) => ( {
				...attributes,
				lumenaSpacing: undefined,
			} ) }
			isShownByDefault
			panelId={ clientId }
		>
			<div style={ { display: 'grid', gap: '12px' } }>
				<DeviceLabel
					label={ __( 'Responsive spacing', 'lumena-blocks' ) }
					value={ device }
					onChange={ setDevice }
				/>

				{ 'desktop' === key ? (
					<p
						style={ {
							margin: 0,
							color: '#757575',
							fontSize: '12px',
						} }
					>
						{ __(
							'Desktop uses Padding and Margin above. Switch to tablet or mobile to change them: mobile inherits from tablet, tablet from desktop.',
							'lumena-blocks'
						) }
					</p>
				) : (
					[ 'padding', 'margin' ].map(
						( property ) =>
							supportsProperty( supports, property ) && (
								<SpacingSizesControl
									key={ `${ key }-${ property }` }
									label={ labels[ property ] }
									values={
										spacing?.[ key ]?.[ property ] || {}
									}
									onChange={ ( values ) =>
										update( property, values )
									}
									sides={ supportedSides(
										supports,
										property
									) }
									minimumCustomValue={
										'margin' === property ? -Infinity : 0
									}
									showSideInLabel={ false }
									allowReset={ false }
								/>
							)
					)
				) }
			</div>
		</ToolsPanelItem>
	);
}

/**
 * Block edit with the responsive spacing control and its preview.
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

	// Tablet values on Tablet, tablet then mobile values on Mobile.
	let css = '';
	if ( 'Desktop' !== device ) {
		css = declarations( spacing?.tablet );
	}
	if ( 'Mobile' === device ) {
		css += declarations( spacing?.mobile );
	}
	useCanvasStyle( clientId, css );

	return (
		<>
			<BlockEdit { ...props } />
			{ isSelected && (
				<InspectorControls group="dimensions">
					<ResponsiveSpacingControl
						clientId={ clientId }
						supports={ supports }
						spacing={ spacing }
						setAttributes={ setAttributes }
						device={ device }
						setDevice={ setDevice }
					/>
				</InspectorControls>
			) }
		</>
	);
}

/**
 * Adds the responsive spacing to the blocks that support padding or margin.
 */
const withResponsiveSpacing = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const supports = useSelect(
			( select ) =>
				select( 'core/blocks' ).getBlockType( props.name )?.supports,
			[ props.name ]
		);

		if ( ! isSupported( supports ) ) {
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
