/**
 * Accordion item block: editor interface.
 *
 * The title is edited in place, with the icon of the state set by Open by
 * default. The content stays visible in the editor, so it can be edited.
 */

import { __ } from '@wordpress/i18n';
import {
	BlockControls,
	InspectorControls,
	RichText,
	store as blockEditorStore,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
/* eslint-disable @wordpress/no-unsafe-wp-apis */
import {
	Button,
	PanelBody,
	ToggleControl,
	ToolbarButton,
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { useDispatch, useSelect } from '@wordpress/data';
import { Suspense, lazy, useState } from '@wordpress/element';
import { applyFilters } from '@wordpress/hooks';
import { plus } from '@wordpress/icons';

import ColorControl from '../../shared/color-control';
import { useDevice } from '../../shared/devices';
import { responsiveValue } from '../../shared/responsive-value';
import { IconChoicePreview } from '../accordion/edit';

const IconPicker = lazy( () =>
	import( /* webpackChunkName: "icon/picker" */ '../icon/icon-picker' )
);

const SIZE_UNITS = [
	{ value: 'em', label: 'em', default: 1.25 },
	{ value: 'px', label: 'px', default: 24 },
	{ value: 'rem', label: 'rem', default: 1.25 },
];

/**
 * Content of a new item.
 */
const TEMPLATE = [ [ 'core/paragraph' ] ];

/**
 * Renders the block in the editor.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Updates the attributes.
 * @param {Object}   props.context       Settings of the accordion.
 * @return {Element} Block element.
 */
export default function Edit( {
	attributes,
	setAttributes,
	context,
	clientId,
} ) {
	const { title, openByDefault, titleIcon, titleIconColor, titleIconSize } =
		attributes;
	const [ isPicking, setIsPicking ] = useState( false );
	const level = context[ 'lumena/accordion/headingLevel' ] || 3;
	// A real heading, so the title gets the heading styles of the theme.
	const HeadingTag = `h${ level >= 1 && level <= 6 ? level : 3 }`;
	const showIcon = context[ 'lumena/accordion/showIcon' ] ?? true;
	const isLeft = 'left' === context[ 'lumena/accordion/iconPosition' ];
	const choice = openByDefault
		? context[ 'lumena/accordion/iconOpen' ]
		: context[ 'lumena/accordion/iconClosed' ];
	const color = openByDefault
		? 'var(--lumena-accordion-icon-open, currentColor)'
		: 'var(--lumena-accordion-icon-closed, currentColor)';

	// The icon size of the previewed device, own or inherited.
	const [ device ] = useDevice();
	const size =
		responsiveValue( {
			device,
			desktop: context[ 'lumena/accordion/iconSize' ],
			responsive: context[ 'lumena/accordion/iconSizeResponsive' ],
			setDesktop: () => {},
			setResponsive: () => {},
		} ).shown || '20px';

	// Adds an item after this one.
	const { insertBlock } = useDispatch( blockEditorStore );
	const { parentId, index } = useSelect(
		( select ) => {
			const store = select( blockEditorStore );
			return {
				parentId: store.getBlockRootClientId( clientId ),
				index: store.getBlockIndex( clientId ),
			};
		},
		[ clientId ]
	);
	const addItem = () =>
		insertBlock(
			createBlock( 'lumena/accordion-item' ),
			index + 1,
			parentId
		);

	const blockProps = useBlockProps( {
		className: openByDefault ? 'is-open' : undefined,
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'lumena-accordion-item__panel' },
		{ template: TEMPLATE }
	);

	const titleIconPreview = titleIcon && (
		<IconChoicePreview
			choice={ titleIcon }
			size={ titleIconSize || '1.25em' }
			color={ titleIconColor }
		/>
	);

	const icon = showIcon && (
		<IconChoicePreview
			choice={ choice }
			size={ size }
			color={ color }
		/>
	);

	return (
		<>
			<BlockControls group="other">
				<ToolbarButton icon={ plus } onClick={ addItem }>
					{ __( 'Add item', 'lumena-blocks' ) }
				</ToolbarButton>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Settings', 'lumena-blocks' ) }>
					<ToggleControl
						label={ __( 'Open by default', 'lumena-blocks' ) }
						checked={ openByDefault }
						onChange={ ( value ) =>
							setAttributes( { openByDefault: value } )
						}
						__nextHasNoMarginBottom
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Title icon', 'lumena-blocks' ) }
					initialOpen={ !! titleIcon }
				>
					<div className="lumena-accordion-icon-choice">
						<span className="lumena-accordion-icon-choice__label">
							{ __( 'Icon', 'lumena-blocks' ) }
						</span>
						<div className="lumena-accordion-icon-choice__controls">
							{ titleIconPreview || <span /> }
							<ColorControl
								label={ __( 'Title icon', 'lumena-blocks' ) }
								value={ titleIconColor }
								onChange={ ( value ) =>
									setAttributes( { titleIconColor: value } )
								}
							/>
							<Button
								variant="secondary"
								size="compact"
								onClick={ () => setIsPicking( true ) }
							>
								{ titleIcon
									? __( 'Change', 'lumena-blocks' )
									: __( 'Choose', 'lumena-blocks' ) }
							</Button>
							{
								/** This filter is documented in src/blocks/accordion/edit.jsx */
								applyFilters(
									'lumena-blocks.accordion.iconActions',
									null,
									{
										choice: titleIcon,
										onChange: ( next ) =>
											setAttributes( { titleIcon: next } ),
									}
								)
							}
						</div>
					</div>
					{ titleIcon && (
						<>
							<UnitControl
								label={ __( 'Size', 'lumena-blocks' ) }
								value={ titleIconSize }
								units={ SIZE_UNITS }
								min={ 0 }
								onChange={ ( value ) =>
									setAttributes( {
										titleIconSize: /^\d/.test( value || '' )
											? value
											: '1.25em',
									} )
								}
								__next40pxDefaultSize
							/>
							<Button
								variant="link"
								isDestructive
								onClick={ () =>
									setAttributes( {
										titleIcon: undefined,
										titleIconColor: undefined,
									} )
								}
								style={ { marginTop: '12px' } }
							>
								{ __( 'Remove icon', 'lumena-blocks' ) }
							</Button>
						</>
					) }
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				<HeadingTag className="lumena-accordion-item__heading">
					<div className="lumena-accordion-item__toggle">
						{ isLeft && icon }
						{ titleIconPreview }
						<RichText
							tagName="span"
							className="lumena-accordion-item__title"
							value={ title }
							onChange={ ( value ) => setAttributes( { title: value } ) }
							placeholder={ __( 'Add a title', 'lumena-blocks' ) }
							allowedFormats={ [ 'core/bold', 'core/italic' ] }
						/>
						{ ! isLeft && icon }
					</div>
				</HeadingTag>
				<div { ...innerBlocksProps } />
			</div>
			{ isPicking && (
				<Suspense fallback={ null }>
					<IconPicker
						set={ titleIcon?.set }
						icon={ titleIcon?.icon }
						onSelect={ ( next ) => {
							setAttributes( { titleIcon: next } );
							setIsPicking( false );
						} }
						onClose={ () => setIsPicking( false ) }
					/>
				</Suspense>
			) }
		</>
	);
}
