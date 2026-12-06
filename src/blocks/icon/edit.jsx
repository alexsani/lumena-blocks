/**
 * Icon block: editor interface.
 *
 * The icon picker and its styles are a separate chunk, downloaded the first
 * time the picker is opened. The icon set is fetched only when an Icon block
 * is shown.
 */

/*
 * The link and unit controls are the ones the core blocks use: both are
 * still experimental in WordPress.
 */
/* eslint-disable @wordpress/no-unsafe-wp-apis */
import { __ } from '@wordpress/i18n';
import {
	BlockControls,
	InspectorControls,
	useBlockProps,
	__experimentalLinkControl as LinkControl,
} from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	Placeholder,
	Popover,
	RangeControl,
	Spinner,
	TextControl,
	ToolbarButton,
	ToolbarGroup,
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
/* eslint-enable @wordpress/no-unsafe-wp-apis */
import { Suspense, lazy, useState } from '@wordpress/element';
import { applyFilters } from '@wordpress/hooks';
import { link, linkOff } from '@wordpress/icons';

import { useDevice } from '../../shared/devices';
import LinkPanel from '../../shared/link-panel';
import { ResponsiveField, responsiveValue } from '../../shared/responsive-value';
import IconSvg from './icon-svg';
import { useIconSet } from './use-icon-set';
import './editor.scss';

const IconPicker = lazy( () =>
	import( /* webpackChunkName: "icon/picker" */ './icon-picker' )
);

/**
 * Options of the link popover, as in the core Button block.
 */
const LINK_SETTINGS = [
	{ id: 'opensInNewTab', title: __( 'Open in new tab', 'lumena-blocks' ) },
	{ id: 'noFollow', title: __( 'Mark as nofollow', 'lumena-blocks' ) },
];

const SIZE_UNITS = [
	{ value: 'px', label: 'px', default: 48 },
	{ value: 'em', label: 'em', default: 3 },
	{ value: 'rem', label: 'rem', default: 3 },
];

/**
 * Renders the block in the editor.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Updates the attributes.
 * @param {boolean}  props.isSelected    Whether the block is selected.
 * @return {Element} Block element.
 */
export default function Edit( { attributes, setAttributes, isSelected } ) {
	const {
		set,
		icon,
		size,
		strokeWidth,
		label,
		url,
		opensInNewTab,
		noFollow,
	} = attributes;
	const [ isPickerOpen, setIsPickerOpen ] = useState( false );
	const [ isLinkOpen, setIsLinkOpen ] = useState( false );
	const [ popoverAnchor, setPopoverAnchor ] = useState( null );
	const { status, data } = useIconSet( set );
	const blockProps = useBlockProps( { ref: setPopoverAnchor } );
	const [ device, setDevice ] = useDevice();

	const sizeValue = responsiveValue( {
		device,
		desktop: size,
		responsive: attributes.sizeResponsive,
		setDesktop: ( value ) => setAttributes( { size: value || '48px' } ),
		setResponsive: ( value ) => setAttributes( { sizeResponsive: value } ),
	} );
	const rotationValue = responsiveValue( {
		device,
		desktop: attributes.rotation,
		responsive: attributes.rotationResponsive,
		setDesktop: ( value ) => setAttributes( { rotation: value } ),
		setResponsive: ( value ) =>
			setAttributes( { rotationResponsive: value } ),
	} );

	// The preview uses the size and rotation of the previewed device.
	const previewAttributes = {
		...attributes,
		size: sizeValue.shown || size,
		rotation: rotationValue.shown,
	};

	const openPicker = () => setIsPickerOpen( true );

	/**
	 * Filters the actions of the placeholder, after the button that opens the
	 * icon picker. The Pro version adds the button that chooses an SVG file
	 * of the Media Library.
	 *
	 * @param {?Element} actions       Extra actions, or null.
	 * @param {Object}   props         Block attributes and setter.
	 * @param {Object}   props.attributes    Block attributes.
	 * @param {Function} props.setAttributes Updates the attributes.
	 */
	const extraActions = applyFilters(
		'lumena-blocks.icon.placeholderActions',
		null,
		{ attributes, setAttributes }
	);

	const picker = isPickerOpen && (
		<Suspense fallback={ null }>
			<IconPicker
				set={ set }
				icon={ icon }
				onSelect={ ( next ) => {
					setAttributes( next );
					setIsPickerOpen( false );
				} }
				onClose={ () => setIsPickerOpen( false ) }
			/>
		</Suspense>
	);

	if ( ! icon ) {
		return (
			<div { ...blockProps }>
				<Placeholder
					label={ __( 'Icon', 'lumena-blocks' ) }
					instructions={ __(
						'Choose an icon from the library.',
						'lumena-blocks'
					) }
				>
					<Button variant="primary" onClick={ openPicker }>
						{ __( 'Choose icon', 'lumena-blocks' ) }
					</Button>
					{ extraActions }
				</Placeholder>
				{ picker }
			</div>
		);
	}

	const isStroke = 'ready' === status && !! data.attributes[ 'stroke-width' ];

	/**
	 * Filters the preview of the icon in the editor. The Pro version uses it
	 * for custom icons from the Media Library; null keeps the icon of the set.
	 *
	 * @param {?Element} preview    Preview element, or null.
	 * @param {Object}   attributes Block attributes.
	 */
	let preview = applyFilters(
		'lumena-blocks.icon.preview',
		null,
		previewAttributes
	);
	if ( preview ) {
		// Keep the preview of the extension.
	} else if ( 'loading' === status ) {
		preview = <Spinner />;
	} else if ( 'ready' === status && data.icons[ icon ] ) {
		preview = (
			<IconSvg
				set={ data }
				name={ icon }
				size={ previewAttributes.size }
				rotation={ previewAttributes.rotation }
				strokeWidth={ strokeWidth }
			/>
		);
	} else {
		preview = (
			<Placeholder
				label={ __( 'Icon', 'lumena-blocks' ) }
				instructions={ __(
					'This icon is not available. Choose another one.',
					'lumena-blocks'
				) }
			>
				<Button variant="primary" onClick={ openPicker }>
					{ __( 'Replace icon', 'lumena-blocks' ) }
				</Button>
				{ extraActions }
			</Placeholder>
		);
	}

	return (
		<>
			<BlockControls group="block">
				<ToolbarGroup>
					<ToolbarButton
						icon={ url ? linkOff : link }
						label={
							url
								? __( 'Unlink', 'lumena-blocks' )
								: __( 'Link', 'lumena-blocks' )
						}
						onClick={ () =>
							url
								? setAttributes( {
										url: '',
										opensInNewTab: false,
										noFollow: false,
								  } )
								: setIsLinkOpen( true )
						}
						isActive={ !! url }
					/>
				</ToolbarGroup>
			</BlockControls>
			<BlockControls group="other">
				<ToolbarButton onClick={ openPicker }>
					{ __( 'Replace', 'lumena-blocks' ) }
				</ToolbarButton>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Settings', 'lumena-blocks' ) }>
					<ResponsiveField
						label={ __( 'Size', 'lumena-blocks' ) }
						device={ device }
						setDevice={ setDevice }
						value={ sizeValue }
					>
						<UnitControl
							label={ __( 'Size', 'lumena-blocks' ) }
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
					<ResponsiveField
						label={ __( 'Rotation', 'lumena-blocks' ) }
						device={ device }
						setDevice={ setDevice }
						value={ rotationValue }
					>
						<RangeControl
							label={ __( 'Rotation', 'lumena-blocks' ) }
							hideLabelFromVision
							value={ rotationValue.shown }
							initialPosition={ 0 }
							min={ 0 }
							max={ 360 }
							step={ 1 }
							allowReset
							resetFallbackValue={ undefined }
							renderTooltipContent={ ( value ) => `${ value }°` }
							onChange={ ( value ) =>
								rotationValue.set(
									'number' === typeof value ? value : undefined
								)
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
					</ResponsiveField>
					{ isStroke && (
						<RangeControl
							label={ __( 'Stroke width', 'lumena-blocks' ) }
							value={ strokeWidth }
							initialPosition={ Number(
								data.attributes[ 'stroke-width' ]
							) }
							min={ 0.25 }
							max={ 4 }
							step={ 0.25 }
							allowReset
							onChange={ ( value ) =>
								setAttributes( { strokeWidth: value } )
							}
							__next40pxDefaultSize
							__nextHasNoMarginBottom
						/>
					) }
					<TextControl
						label={ __( 'Label', 'lumena-blocks' ) }
						help={
							url
								? __(
										'Names the link for screen readers, such as "Follow us on Instagram". Without it, the icon name is used.',
										'lumena-blocks'
								  )
								: __(
										'Describes the icon to screen readers. Leave empty if the icon is decorative.',
										'lumena-blocks'
								  )
						}
						value={ label }
						onChange={ ( value ) =>
							setAttributes( { label: value } )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
				</PanelBody>
				<LinkPanel
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
			</InspectorControls>
			<div { ...blockProps }>{ preview }</div>
			{ isSelected && ( isLinkOpen || url ) && (
				<Popover
					placement="bottom"
					anchor={ popoverAnchor }
					focusOnMount={ isLinkOpen ? 'firstElement' : false }
					onClose={ () => setIsLinkOpen( false ) }
					shift
				>
					<LinkControl
						value={ { url, opensInNewTab, noFollow } }
						settings={ LINK_SETTINGS }
						onChange={ ( next ) =>
							setAttributes( {
								url: next.url || '',
								opensInNewTab: !! next.opensInNewTab,
								noFollow: !! next.noFollow,
							} )
						}
						onRemove={ () => {
							setAttributes( {
								url: '',
								opensInNewTab: false,
								noFollow: false,
							} );
							setIsLinkOpen( false );
						} }
						forceIsEditingLink={ isLinkOpen && ! url }
					/>
				</Popover>
			) }
			{ picker }
		</>
	);
}
