/**
 * Responsive text alignment: tablet and mobile text alignment for every
 * block that supports text alignment.
 *
 * Every device has a single control, in the same places: the Text alignment
 * item of the Typography panel, with the device switch next to its label,
 * and the Align text button of the block toolbar. On Desktop they edit the
 * core value; on Tablet and Mobile the core toolbar button is hidden and
 * both edit the value of the previewed device. The values are rendered on
 * the front end by includes/extensions/responsive-text-align.php.
 */

/*
 * The Typography panel accepts only ToolsPanelItem children, and the toggle
 * group is the control the core panels use: both are still experimental in
 * WordPress.
 */
/* eslint-disable @wordpress/no-unsafe-wp-apis */
import { __ } from '@wordpress/i18n';
import {
	AlignmentControl,
	BlockControls,
	InspectorControls,
} from '@wordpress/block-editor';
import {
	__experimentalToolsPanelItem as ToolsPanelItem,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOptionIcon as ToggleGroupControlOptionIcon,
} from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { createHigherOrderComponent } from '@wordpress/compose';
import { useSelect } from '@wordpress/data';
import { useEffect } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';
import { alignCenter, alignLeft, alignRight } from '@wordpress/icons';

import { isOwnBlock } from '../../shared/blocks';
import { useCanvasStyle } from '../../shared/canvas-style';
import { DeviceLabel, getDevice, useDevice } from '../../shared/devices';

/**
 * Alignments that can be set per device.
 */
const ALIGNMENTS = [
	{
		value: 'left',
		icon: alignLeft,
		label: __( 'Align left', 'lumena-blocks' ),
	},
	{
		value: 'center',
		icon: alignCenter,
		label: __( 'Align center', 'lumena-blocks' ),
	},
	{
		value: 'right',
		icon: alignRight,
		label: __( 'Align right', 'lumena-blocks' ),
	},
];

/**
 * Options of the toolbar button, in the format of AlignmentControl.
 */
const TOOLBAR_ALIGNMENTS = ALIGNMENTS.map( ( { value, icon, label } ) => ( {
	align: value,
	icon,
	title: label,
} ) );

/**
 * Attribute of its own where a block type stores its text alignment:
 * `textAlign`, as the Quote block, or `align` without the alignment
 * support, as the Paragraph block before WordPress 7.0.
 *
 * @param {?Object} blockType Block type.
 * @return {?string} Attribute name, or undefined for the core support.
 */
function ownAttribute( blockType ) {
	if ( blockType?.attributes?.textAlign ) {
		return 'textAlign';
	}
	if ( blockType?.attributes?.align && ! blockType?.supports?.align ) {
		return 'align';
	}
	return undefined;
}

/**
 * Whether a block type supports text alignment: through the core support or
 * an attribute of its own.
 *
 * @param {?Object} blockType Block type.
 * @return {boolean} Whether it supports text alignment.
 */
const isSupported = ( blockType ) =>
	!! blockType?.supports?.typography?.textAlign ||
	!! ownAttribute( blockType );

/**
 * Adds the `lumenaTextAlign` attribute to the blocks that support text
 * alignment and are registered only in JavaScript.
 *
 * @param {Object} settings Block settings.
 * @param {string} name     Block name.
 * @return {Object} Block settings.
 */
function addAttribute( settings, name ) {
	if ( ! isOwnBlock( name ) ) {
		return settings;
	}
	if ( ! isSupported( settings ) ) {
		return settings;
	}
	return {
		...settings,
		attributes: {
			...settings.attributes,
			lumenaTextAlign: { type: 'object' },
		},
	};
}

addFilter(
	'blocks.registerBlockType',
	'lumena-blocks/responsive-text-align/attribute',
	addAttribute
);

/**
 * Removes the empty keys of an object, recursively.
 *
 * @param {Object} object Object.
 * @return {?Object} Object without empty keys, or undefined if empty.
 */
function cleanObject( object ) {
	const result = {};
	Object.entries( object || {} ).forEach( ( [ key, value ] ) => {
		const clean =
			value && 'object' === typeof value ? cleanObject( value ) : value;
		if ( undefined !== clean && '' !== clean ) {
			result[ key ] = clean;
		}
	} );
	return Object.keys( result ).length ? result : undefined;
}

/**
 * Reads and writes the desktop alignment where the core stores it.
 *
 * @param {Object}   blockType     Block type.
 * @param {Object}   attributes    Block attributes.
 * @param {Function} setAttributes Updates the attributes.
 * @return {[?string, Function]} Desktop alignment and its setter.
 */
function useDesktopAlign( blockType, attributes, setAttributes ) {
	const attribute = ownAttribute( blockType );
	if ( attribute ) {
		return [
			attributes[ attribute ],
			( value ) => setAttributes( { [ attribute ]: value } ),
		];
	}
	return [
		attributes.style?.typography?.textAlign,
		( value ) =>
			setAttributes( {
				style: cleanObject( {
					...attributes.style,
					typography: {
						...attributes.style?.typography,
						textAlign: value,
					},
				} ),
			} ),
	];
}

/**
 * Hides the Align text button of the core in the block toolbar while
 * `isHidden` is true. The button has no class of its own, so it is found by
 * its label, translated by WordPress with the same string.
 *
 * @param {boolean} isHidden Whether the core button is hidden.
 */
function useHiddenCoreToolbarButton( isHidden ) {
	useEffect( () => {
		if ( ! isHidden ) {
			return;
		}

		// Core string: no text domain, so the WordPress translation is used.
		const label = __( 'Align text' );
		const hidden = new Set();

		const hide = () => {
			document
				.querySelectorAll(
					`.block-editor-block-toolbar button[aria-label="${ label }"]`
				)
				.forEach( ( button ) => {
					if ( ! hidden.has( button ) ) {
						hidden.add( button );
						button.style.display = 'none';
					}
				} );
		};

		hide();
		const observer = new window.MutationObserver( hide );
		observer.observe( document.body, { childList: true, subtree: true } );

		return () => {
			observer.disconnect();
			hidden.forEach( ( button ) => {
				button.style.display = '';
			} );
		};
	}, [ isHidden ] );
}

/**
 * Block edit with the responsive text alignment controls and their preview.
 *
 * @param {Object}   props           Block edit props.
 * @param {Object}   props.blockType Block type.
 * @param {Function} props.BlockEdit Original block edit component.
 * @return {Element} Block edit.
 */
function ResponsiveTextAlignEdit( { blockType, BlockEdit, ...props } ) {
	const { clientId, attributes, setAttributes, isSelected } = props;
	const responsive = attributes.lumenaTextAlign;
	const [ device, setDevice ] = useDevice();
	const { key, label: deviceLabel } = getDevice( device );
	const isDesktop = 'desktop' === key;
	const [ desktopAlign, setDesktopAlign ] = useDesktopAlign(
		blockType,
		attributes,
		setAttributes
	);

	// The value shown for the previewed device, inherited when not set.
	const tabletAlign = responsive?.tablet || desktopAlign;
	const deviceAlign = {
		desktop: desktopAlign,
		tablet: tabletAlign,
		mobile: responsive?.mobile || tabletAlign,
	}[ key ];
	const ownValue = isDesktop ? desktopAlign : responsive?.[ key ];

	// Without a value of its own, a device shows the one it inherits.
	const inheritedAlign = {
		tablet: desktopAlign,
		mobile: tabletAlign,
	}[ key ];
	const isInherited = ! isDesktop && ! ownValue && !! inheritedAlign;
	const shownValue = ownValue || inheritedAlign;

	const setAlign = ( value ) => {
		if ( isDesktop ) {
			setDesktopAlign( value );
			return;
		}
		setAttributes( {
			lumenaTextAlign: cleanObject( { ...responsive, [ key ]: value } ),
		} );
	};

	/*
	 * The controls report undefined when the shown value is clicked again:
	 * an own value is removed, so the device inherits again, and an
	 * inherited value becomes the device's own.
	 */
	const changeAlign = ( value ) => {
		if ( value && value !== shownValue ) {
			setAlign( value );
		} else if ( ownValue ) {
			setAlign( undefined );
		} else if ( inheritedAlign ) {
			setAlign( inheritedAlign );
		}
	};

	const inheritedFrom =
		'tablet' === key || ! responsive?.tablet
			? __( 'Inherited from desktop.', 'lumena-blocks' )
			: __( 'Inherited from tablet.', 'lumena-blocks' );

	useCanvasStyle(
		clientId,
		! isDesktop && deviceAlign
			? `text-align:${ deviceAlign } !important;`
			: ''
	);
	useHiddenCoreToolbarButton( isSelected && ! isDesktop );

	if ( ! isSelected ) {
		return <BlockEdit { ...props } />;
	}

	return (
		<>
			<BlockEdit { ...props } />
			{ ! isDesktop && (
				<BlockControls group="block">
					<AlignmentControl
						label={ `${ __(
							'Align text',
							'lumena-blocks'
						) } (${ deviceLabel })` }
						value={ shownValue }
						onChange={ changeAlign }
						alignmentControls={ TOOLBAR_ALIGNMENTS }
					/>
				</BlockControls>
			) }
			<InspectorControls group="typography">
				<ToolsPanelItem
					className="lumena-text-align-item"
					label={ __( 'Text alignment', 'lumena-blocks' ) }
					hasValue={ () => !! desktopAlign || !! responsive }
					onDeselect={ () => {
						setDesktopAlign( undefined );
						setAttributes( { lumenaTextAlign: undefined } );
					} }
					resetAllFilter={ ( next ) => ( {
						...next,
						lumenaTextAlign: undefined,
					} ) }
					isShownByDefault
					panelId={ clientId }
				>
					<div
						className={
							isInherited
								? 'lumena-text-align-inherited'
								: undefined
						}
						style={ { display: 'grid', gap: '8px' } }
					>
						{ isInherited && (
							<style>
								{
									'.lumena-text-align-inherited [aria-pressed="true"]{opacity:.5}'
								}
							</style>
						) }
						<DeviceLabel
							label={ __( 'Text alignment', 'lumena-blocks' ) }
							value={ device }
							onChange={ setDevice }
						/>
						<ToggleGroupControl
							label={ __( 'Text alignment', 'lumena-blocks' ) }
							hideLabelFromVision
							value={ shownValue }
							onChange={ changeAlign }
							help={ isInherited ? inheritedFrom : undefined }
							isDeselectable
							isBlock
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						>
							{ ALIGNMENTS.map( ( { value, icon, label } ) => (
								<ToggleGroupControlOptionIcon
									key={ value }
									value={ value }
									icon={ icon }
									label={ label }
								/>
							) ) }
						</ToggleGroupControl>
					</div>
				</ToolsPanelItem>
			</InspectorControls>
		</>
	);
}

/**
 * Adds the responsive text alignment to the blocks of Lumena Blocks that
 * support it.
 */
const withResponsiveTextAlign = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const blockType = useSelect(
			( select ) => select( 'core/blocks' ).getBlockType( props.name ),
			[ props.name ]
		);

		if ( ! isOwnBlock( props.name ) || ! isSupported( blockType ) ) {
			return <BlockEdit { ...props } />;
		}

		return (
			<ResponsiveTextAlignEdit
				{ ...props }
				blockType={ blockType }
				BlockEdit={ BlockEdit }
			/>
		);
	},
	'withLumenaResponsiveTextAlign'
);

addFilter(
	'editor.BlockEdit',
	'lumena-blocks/responsive-text-align/edit',
	withResponsiveTextAlign
);
