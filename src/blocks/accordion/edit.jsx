/**
 * Accordion block: editor interface.
 *
 * The settings of the accordion (heading level, icons and their colors)
 * apply to all its items, which receive them through the block context.
 */

/* eslint-disable @wordpress/no-unsafe-wp-apis */
import { __, sprintf } from '@wordpress/i18n';
import {
	BlockControls,
	InspectorControls,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import {
	Button,
	PanelBody,
	ToolbarButton,
	SelectControl,
	ToggleControl,
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { Suspense, lazy, useState } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { applyFilters } from '@wordpress/hooks';
import { plus } from '@wordpress/icons';

import { useDevice } from '../../shared/devices';
import {
	ResponsiveField,
	responsiveValue,
} from '../../shared/responsive-value';
import ColorControl from '../../shared/color-control';
import IconSvg from '../icon/icon-svg';
import { useIconSet } from '../icon/use-icon-set';

const IconPicker = lazy( () =>
	import( /* webpackChunkName: "icon/picker" */ '../icon/icon-picker' )
);

/**
 * Items of a new accordion.
 */
const TEMPLATE = [
	[ 'lumena/accordion-item', { openByDefault: true } ],
	[ 'lumena/accordion-item' ],
];

const SIZE_UNITS = [
	{ value: 'px', label: 'px', default: 20 },
	{ value: 'em', label: 'em', default: 1.25 },
	{ value: 'rem', label: 'rem', default: 1.25 },
];

/**
 * Preview of an icon choice.
 *
 * @param {Object}  props        Component props.
 * @param {?Object} props.choice Icon choice: set and icon.
 * @param {string}  props.size   Width and height.
 * @param {string}  props.color  Color.
 * @return {?Element} Icon.
 */
export function IconChoicePreview( { choice, size = '24px', color } ) {
	const { status, data } = useIconSet( choice?.set );

	/*
	 * The preview filter of the Icon block, with its attribute names: the Pro
	 * version shows an SVG file of the Media Library (set `media`).
	 */
	/** This filter is documented in src/blocks/icon/edit.jsx */
	const custom = applyFilters( 'lumena-blocks.icon.preview', null, {
		set: choice?.set,
		icon: choice?.icon,
		proMediaId: choice?.id,
		size,
	} );

	let svg = custom;
	if ( ! svg && 'ready' === status && data.icons[ choice.icon ] ) {
		svg = <IconSvg set={ data } name={ choice.icon } size={ size } />;
	}
	if ( ! svg ) {
		return null;
	}
	return <span style={ { display: 'inline-flex', color } }>{ svg }</span>;
}

/**
 * Renders the block in the editor.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Updates the attributes.
 * @return {Element} Block element.
 */
export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		headingLevel,
		autoclose,
		showIcon,
		iconPosition,
		iconClosed,
		iconOpen,
		iconClosedColor,
		iconOpenColor,
		iconSize,
	} = attributes;
	const [ picking, setPicking ] = useState( null );
	const { insertBlock } = useDispatch( blockEditorStore );
	const itemCount = useSelect(
		( select ) => select( blockEditorStore ).getBlockCount( clientId ),
		[ clientId ]
	);

	// Adds an item at the end and selects its title.
	const addItem = () =>
		insertBlock(
			createBlock( 'lumena/accordion-item' ),
			itemCount,
			clientId
		);
	const [ device, setDevice ] = useDevice();
	const sizeValue = responsiveValue( {
		device,
		desktop: iconSize,
		responsive: attributes.iconSizeResponsive,
		setDesktop: ( value ) => setAttributes( { iconSize: value || '20px' } ),
		setResponsive: ( value ) =>
			setAttributes( { iconSizeResponsive: value } ),
	} );

	const blockProps = useBlockProps( {
		className: 'left' === iconPosition ? 'is-icon-left' : 'is-icon-right',
		style: {
			'--lumena-accordion-icon-closed': iconClosedColor,
			'--lumena-accordion-icon-open': iconOpenColor,
		},
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
		renderAppender: false,
	} );

	const iconChoices = [
		{
			key: 'iconClosed',
			label: __( 'Closed icon', 'lumena-blocks' ),
			value: iconClosed,
			color: iconClosedColor,
			colorKey: 'iconClosedColor',
		},
		{
			key: 'iconOpen',
			label: __( 'Open icon', 'lumena-blocks' ),
			value: iconOpen,
			color: iconOpenColor,
			colorKey: 'iconOpenColor',
		},
	];
	const current = iconChoices.find( ( item ) => item.key === picking );

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Settings', 'lumena-blocks' ) }>
					<SelectControl
						label={ __( 'Heading level', 'lumena-blocks' ) }
						help={ __(
							'Level of the item titles in the outline of the page.',
							'lumena-blocks'
						) }
						value={ String( headingLevel ) }
						options={ [ 1, 2, 3, 4, 5, 6 ].map( ( level ) => ( {
							value: String( level ),
							/* translators: %d: heading level, such as 2. */
							label: sprintf( __( 'Heading %d', 'lumena-blocks' ), level ),
						} ) ) }
						onChange={ ( value ) =>
							setAttributes( { headingLevel: Number( value ) } )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
					<div style={ { height: '16px' } } />
					<ToggleControl
						label={ __( 'Close the other items', 'lumena-blocks' ) }
						help={ __(
							'Opening an item closes the one that is open.',
							'lumena-blocks'
						) }
						checked={ autoclose }
						onChange={ ( value ) => setAttributes( { autoclose: value } ) }
						__nextHasNoMarginBottom
					/>
				</PanelBody>
				<PanelBody title={ __( 'Icons', 'lumena-blocks' ) }>
					<ToggleControl
						label={ __( 'Show icon', 'lumena-blocks' ) }
						checked={ showIcon }
						onChange={ ( value ) => setAttributes( { showIcon: value } ) }
						__nextHasNoMarginBottom
					/>
					{ showIcon && (
						<>
							<div style={ { height: '16px' } } />
							<SelectControl
								label={ __( 'Icon position', 'lumena-blocks' ) }
								value={ iconPosition }
								options={ [
									{ value: 'left', label: __( 'Left', 'lumena-blocks' ) },
									{ value: 'right', label: __( 'Right', 'lumena-blocks' ) },
								] }
								onChange={ ( value ) =>
									setAttributes( { iconPosition: value } )
								}
								__next40pxDefaultSize
								__nextHasNoMarginBottom
							/>
							<div style={ { height: '16px' } } />
							{ iconChoices.map( ( item ) => (
								<div
									key={ item.key }
									className="lumena-accordion-icon-choice"
								>
									<span className="lumena-accordion-icon-choice__label">
										{ item.label }
									</span>
									<div className="lumena-accordion-icon-choice__controls">
									<IconChoicePreview
										choice={ item.value }
										color={ item.color }
									/>
									<ColorControl
										label={ item.label }
										value={ item.color }
										onChange={ ( value ) =>
											setAttributes( {
												[ item.colorKey ]: value,
											} )
										}
									/>
									<Button
										variant="secondary"
										size="compact"
										onClick={ () => setPicking( item.key ) }
									>
										{ __( 'Change', 'lumena-blocks' ) }
									</Button>
									{
										/**
										 * Filters the actions next to the Change button of an
										 * icon. The Pro version adds the button that chooses an
										 * SVG file of the Media Library.
										 *
										 * @param {?Element} actions        Extra actions, or null.
										 * @param {Object}   props          Icon and setter.
										 * @param {Object}   props.choice   Icon choice.
										 * @param {Function} props.onChange Sets the icon choice.
										 */
										applyFilters(
											'lumena-blocks.accordion.iconActions',
											null,
											{
												choice: item.value,
												onChange: ( next ) =>
													setAttributes( {
														[ item.key ]: next,
													} ),
											}
										)
									}
									</div>
								</div>
							) ) }
							<ResponsiveField
								label={ __( 'Icon size', 'lumena-blocks' ) }
								device={ device }
								setDevice={ setDevice }
								value={ sizeValue }
							>
								<UnitControl
									label={ __( 'Icon size', 'lumena-blocks' ) }
									hideLabelFromVision
									value={ sizeValue.shown }
									units={ SIZE_UNITS }
									min={ 0 }
									onChange={ ( value ) =>
										sizeValue.set(
											/^\d/.test( value || '' ) ? value : undefined
										)
									}
									__next40pxDefaultSize
								/>
							</ResponsiveField>
						</>
					) }
				</PanelBody>
			</InspectorControls>

			<BlockControls group="other">
				<ToolbarButton icon={ plus } onClick={ addItem }>
					{ __( 'Add item', 'lumena-blocks' ) }
				</ToolbarButton>
			</BlockControls>
			<div { ...innerBlocksProps }>
				{ innerBlocksProps.children }
				<Button
					className="lumena-accordion__add"
					variant="secondary"
					icon={ plus }
					onClick={ addItem }
				>
					{ __( 'Add item', 'lumena-blocks' ) }
				</Button>
			</div>
			{ current && (
				<Suspense fallback={ null }>
					<IconPicker
						set={ current.value?.set }
						icon={ current.value?.icon }
						onSelect={ ( next ) => {
							setAttributes( { [ current.key ]: next } );
							setPicking( null );
						} }
						onClose={ () => setPicking( null ) }
					/>
				</Suspense>
			) }
		</>
	);
}
