/**
 * Icon block: editor interface.
 *
 * The icon picker and its styles are a separate chunk, downloaded the first
 * time the picker is opened. The icon set is fetched only when an Icon block
 * is shown.
 */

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
import { Suspense, lazy, useState } from '@wordpress/element';
import { applyFilters } from '@wordpress/hooks';
import { link, linkOff } from '@wordpress/icons';

import IconSvg from './icon-svg';
import { useIconSet } from './use-icon-set';
import './editor.scss';

const IconPicker = lazy( () =>
	import( /* webpackChunkName: "icon/picker" */ './icon-picker' )
);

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
	const { set, icon, size, strokeWidth, label, url, opensInNewTab } =
		attributes;
	const [ isPickerOpen, setIsPickerOpen ] = useState( false );
	const [ isLinkOpen, setIsLinkOpen ] = useState( false );
	const [ popoverAnchor, setPopoverAnchor ] = useState( null );
	const { status, data } = useIconSet( set );
	const blockProps = useBlockProps( { ref: setPopoverAnchor } );

	const openPicker = () => setIsPickerOpen( true );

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
				</Placeholder>
				{ picker }
			</div>
		);
	}

	const isStroke = 'ready' === status && !! data.attributes[ 'stroke-width' ];

	/**
	 * Filters the preview of the icon in the editor. The Pro version uses it
	 * for custom SVG icons; null keeps the icon of the set.
	 *
	 * @param {?Element} preview    Preview element, or null.
	 * @param {Object}   attributes Block attributes.
	 */
	let preview = applyFilters( 'lumena-blocks.icon.preview', null, attributes );
	if ( preview ) {
		// Keep the preview of the extension.
	} else if ( 'loading' === status ) {
		preview = <Spinner />;
	} else if ( 'ready' === status && data.icons[ icon ] ) {
		preview = (
			<IconSvg
				set={ data }
				name={ icon }
				size={ size }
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
					<UnitControl
						label={ __( 'Size', 'lumena-blocks' ) }
						value={ size }
						units={ SIZE_UNITS }
						min={ 0 }
						onChange={ ( value ) =>
							setAttributes( { size: value || '48px' } )
						}
						__next40pxDefaultSize
					/>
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
						help={ __(
							'Describes the icon to screen readers. Leave empty if the icon is decorative.',
							'lumena-blocks'
						) }
						value={ label }
						onChange={ ( value ) =>
							setAttributes( { label: value } )
						}
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
				</PanelBody>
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
						value={ { url, opensInNewTab } }
						onChange={ ( next ) =>
							setAttributes( {
								url: next.url || '',
								opensInNewTab: !! next.opensInNewTab,
							} )
						}
						onRemove={ () => {
							setAttributes( { url: '', opensInNewTab: false } );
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
