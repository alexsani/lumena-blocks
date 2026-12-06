/**
 * Shadow: a custom shadow with its color for the blocks of Lumena Blocks.
 *
 * The control is the Shadow panel of the Styles tab. Box is the shadow of
 * the box of the block; Shape is the shadow of what the block draws, such as
 * the shape of an icon. The shadow is rendered on the front end by
 * includes/extensions/shadow.php.
 */

/* eslint-disable @wordpress/no-unsafe-wp-apis */
import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	ToggleControl,
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

import { isOwnBlock } from '../../shared/blocks';
import { useCanvasStyle } from '../../shared/canvas-style';
import ColorControl from '../../shared/color-control';
import { isSafeCssValue } from '../../shared/css-value';

/**
 * Values of a new shadow.
 */
const DEFAULTS = {
	x: '0px',
	y: '4px',
	blur: '12px',
	spread: '0px',
	color: 'rgba(0,0,0,0.25)',
};

/**
 * Units of the lengths.
 */
const UNITS = [
	{ value: 'px', label: 'px', default: 0 },
	{ value: 'em', label: 'em', default: 0 },
	{ value: 'rem', label: 'rem', default: 0 },
];

/**
 * Lengths of the shadow and their labels.
 */
const LENGTHS = [
	{ key: 'x', label: __( 'Offset X', 'lumena-blocks' ) },
	{ key: 'y', label: __( 'Offset Y', 'lumena-blocks' ) },
	{ key: 'blur', label: __( 'Blur', 'lumena-blocks' ) },
	{ key: 'spread', label: __( 'Spread', 'lumena-blocks' ), box: true },
];

/**
 * Adds the `lumenaShadow` attribute to the blocks of Lumena Blocks.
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
			lumenaShadow: { type: 'object' },
		},
	};
}

addFilter(
	'blocks.registerBlockType',
	'lumena-blocks/shadow/attribute',
	addAttribute
);

/**
 * Validates a length, as lumena_blocks_shadow_length() in PHP.
 *
 * @param {*} value Length.
 * @return {string} Length, `0` when empty or not valid.
 */
const length = ( value ) =>
	/^-?\d+(\.\d+)?(px|em|rem)$/.test( value || '' ) ? value : '0';

/**
 * CSS declaration of a shadow, as lumena_blocks_shadow_declaration() in PHP.
 *
 * @param {?Object} shadow Shadow values.
 * @return {string} Declaration, empty if there is no shadow.
 */
export function shadowDeclaration( shadow ) {
	if ( ! shadow || ! [ 'box', 'drop' ].includes( shadow.type ) ) {
		return '';
	}
	const color = isSafeCssValue( shadow.color )
		? shadow.color
		: DEFAULTS.color;
	const base = `${ length( shadow.x ) } ${ length( shadow.y ) } ${ length(
		shadow.blur
	) }`;
	if ( 'drop' === shadow.type ) {
		return `filter:drop-shadow(${ base } ${ color }) !important;`;
	}
	return `box-shadow:${ shadow.inset ? 'inset ' : '' }${ base } ${ length(
		shadow.spread
	) } ${ color } !important;`;
}

/**
 * Shadow panel.
 *
 * @param {Object}   props               Component props.
 * @param {?Object}  props.shadow        Shadow values.
 * @param {Function} props.setAttributes Updates the attributes.
 * @return {Element} Panel.
 */
function ShadowPanel( { shadow, setAttributes } ) {
	const type = shadow?.type || '';
	const update = ( values ) =>
		setAttributes( { lumenaShadow: { ...shadow, ...values } } );

	return (
		<PanelBody
			title={ __( 'Shadow', 'lumena-blocks' ) }
			initialOpen={ !! type }
		>
			<SelectControl
				label={ __( 'Type', 'lumena-blocks' ) }
				value={ type }
				options={ [
					{ value: '', label: __( 'None', 'lumena-blocks' ) },
					{ value: 'box', label: __( 'Box', 'lumena-blocks' ) },
					{ value: 'drop', label: __( 'Shape', 'lumena-blocks' ) },
				] }
				help={
					'drop' === type
						? __(
								'Follows the shape of what the block draws, such as an icon.',
								'lumena-blocks'
							)
						: undefined
				}
				onChange={ ( value ) =>
					setAttributes( {
						lumenaShadow: value
							? { ...DEFAULTS, ...shadow, type: value }
							: undefined,
					} )
				}
				__next40pxDefaultSize
				__nextHasNoMarginBottom
			/>
			{ !! type && (
				<>
					<div
						style={ {
							display: 'grid',
							gridTemplateColumns: '1fr 1fr',
							alignItems: 'end',
							gap: '12px',
							margin: '16px 0',
						} }
					>
						{ LENGTHS.filter(
							( item ) => ! item.box || 'box' === type
						).map( ( { key, label } ) => (
							// A wrapper per field: the core removes the bottom margin
							// of the last control only, which would offset it.
							<div key={ key }>
								<UnitControl
									label={ label }
									value={ shadow[ key ] ?? DEFAULTS[ key ] }
									units={ UNITS }
									min={
										'blur' === key || 'spread' === key
											? 0
											: undefined
									}
									onChange={ ( value ) =>
										update( { [ key ]: value } )
									}
									__next40pxDefaultSize
								/>
							</div>
						) ) }
					</div>
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							marginBottom: '16px',
						} }
					>
						<span>{ __( 'Color', 'lumena-blocks' ) }</span>
						<ColorControl
							label={ __( 'Shadow', 'lumena-blocks' ) }
							value={ shadow.color }
							onChange={ ( value ) =>
								update( { color: value || DEFAULTS.color } )
							}
							enableAlpha
						/>
					</div>
					{ 'box' === type && (
						<ToggleControl
							label={ __( 'Inset', 'lumena-blocks' ) }
							help={ __(
								'Draws the shadow inside the box.',
								'lumena-blocks'
							) }
							checked={ !! shadow.inset }
							onChange={ ( value ) =>
								update( { inset: value || undefined } )
							}
							__nextHasNoMarginBottom
						/>
					) }
				</>
			) }
		</PanelBody>
	);
}

/**
 * Block edit with the shadow panel and its preview.
 *
 * @param {Object}   props           Block edit props.
 * @param {Function} props.BlockEdit Original block edit component.
 * @return {Element} Block edit.
 */
function ShadowEdit( { BlockEdit, ...props } ) {
	const { clientId, attributes, setAttributes, isSelected } = props;
	const shadow = attributes.lumenaShadow;

	useCanvasStyle( clientId, shadowDeclaration( shadow ) );

	return (
		<>
			<BlockEdit { ...props } />
			{ isSelected && (
				<InspectorControls group="styles">
					<ShadowPanel
						shadow={ shadow }
						setAttributes={ setAttributes }
					/>
				</InspectorControls>
			) }
		</>
	);
}

/**
 * Adds the shadow panel to the blocks of Lumena Blocks.
 */
const withShadow = createHigherOrderComponent(
	( BlockEdit ) => ( props ) =>
		isOwnBlock( props.name ) ? (
			<ShadowEdit { ...props } BlockEdit={ BlockEdit } />
		) : (
			<BlockEdit { ...props } />
		),
	'withLumenaShadow'
);

addFilter( 'editor.BlockEdit', 'lumena-blocks/shadow/edit', withShadow );
