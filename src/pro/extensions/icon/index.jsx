/**
 * Pro: custom icons for the Icon block, from SVG files of the Media Library.
 *
 * Adds the Upload icon button to the placeholder and the toolbar. It opens
 * the Media Library, where an SVG file is chosen or
 * uploaded; the server sanitizes it when it is uploaded and prints it inline.
 * The preview fetches the file and sanitizes it again.
 */

import { __ } from '@wordpress/i18n';
import {
	BlockControls,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import { Button, Spinner, ToolbarButton } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';

import { isSafeCssValue } from '../../../shared/css-value';
import sanitizeSvg from './sanitize-svg';

/**
 * File types offered by the Media Library.
 */
const ALLOWED_TYPES = [ 'image/svg+xml' ];

/**
 * Sanitized markup of the SVG files already fetched, by URL.
 *
 * @type {Map<string, Promise<string>>}
 */
const files = new Map();

/**
 * Fetches and sanitizes an SVG file once.
 *
 * @param {string} url File URL.
 * @return {Promise<string>} Sanitized markup, empty if not valid.
 */
function fetchSvg( url ) {
	if ( ! files.has( url ) ) {
		files.set(
			url,
			window
				.fetch( url )
				.then( ( response ) => {
					if ( ! response.ok ) {
						throw new Error( response.statusText );
					}
					return response.text();
				} )
				.then( sanitizeSvg )
				.catch( ( error ) => {
					files.delete( url );
					throw error;
				} )
		);
	}
	return files.get( url );
}

/**
 * Attributes that make an attachment the icon of the block.
 *
 * @param {Object} media Attachment chosen in the Media Library.
 * @return {Object} Block attributes.
 */
const mediaAttributes = ( media ) => ( {
	set: 'media',
	icon: 'media',
	proMediaId: media.id,
	proSvg: '',
	strokeWidth: undefined,
} );

/**
 * Button that opens the Media Library to choose or upload an SVG file.
 *
 * @param {Object}   props          Component props.
 * @param {Function} props.onSelect Called with the attachment chosen.
 * @param {?number}  props.value    Current attachment ID.
 * @param {Function} props.render   Renders the button: receives `open`.
 * @return {?Element} Media Library button, or null if the user cannot upload.
 */
function MediaIconUpload( { onSelect, value, render } ) {
	return (
		<MediaUploadCheck>
			<MediaUpload
				title={ __( 'Upload icon', 'lumena-blocks' ) }
				allowedTypes={ ALLOWED_TYPES }
				value={ value }
				onSelect={ onSelect }
				render={ render }
			/>
		</MediaUploadCheck>
	);
}

/**
 * Preview of a custom icon.
 *
 * @param {Object} props             Component props.
 * @param {string} props.markup      Sanitized SVG markup.
 * @param {string} props.size        Width and height.
 * @param {number} props.rotation    Rotation in degrees.
 * @param {number} props.strokeWidth Stroke width, when the SVG uses strokes.
 * @return {Element} Preview element.
 */
function SvgPreview( { markup, size, rotation, strokeWidth } ) {
	const doc = new window.DOMParser().parseFromString(
		markup,
		'image/svg+xml'
	);
	const svg = doc.documentElement;
	svg.setAttribute( 'width', size );
	svg.setAttribute( 'height', size );
	svg.setAttribute( 'aria-hidden', 'true' );
	const style = [];
	if ( isSafeCssValue( svg.getAttribute( 'fill' ) ) ) {
		style.push( `fill:${ svg.getAttribute( 'fill' ) }` );
	}
	if ( Number( rotation ) ) {
		style.push( `transform:rotate(${ Number( rotation ) }deg)` );
	}
	if ( style.length ) {
		svg.setAttribute( 'style', style.join( ';' ) );
	}
	if ( strokeWidth && svg.hasAttribute( 'stroke-width' ) ) {
		svg.setAttribute( 'stroke-width', strokeWidth );
	}

	return (
		<span
			style={ { display: 'contents' } }
			// Sanitized by sanitizeSvg().
			dangerouslySetInnerHTML={ {
				__html: new window.XMLSerializer().serializeToString( svg ),
			} }
		/>
	);
}

/**
 * Preview of an SVG file of the Media Library.
 *
 * @param {Object} props             Component props.
 * @param {number} props.id          Attachment ID.
 * @param {string} props.size        Width and height.
 * @param {number} props.rotation    Rotation in degrees.
 * @param {number} props.strokeWidth Stroke width.
 * @return {Element} Preview element.
 */
function MediaIconPreview( { id, size, rotation, strokeWidth } ) {
	const url = useSelect(
		( select ) => select( 'core' ).getMedia( id )?.source_url,
		[ id ]
	);
	const [ state, setState ] = useState( { status: 'loading', markup: '' } );

	useEffect( () => {
		if ( ! url ) {
			return;
		}
		let active = true;
		setState( { status: 'loading', markup: '' } );
		fetchSvg( url ).then(
			( markup ) =>
				active &&
				setState( { status: markup ? 'ready' : 'error', markup } ),
			() => active && setState( { status: 'error', markup: '' } )
		);
		return () => {
			active = false;
		};
	}, [ url ] );

	if ( 'ready' === state.status ) {
		return (
			<SvgPreview
				markup={ state.markup }
				size={ size }
				rotation={ rotation }
				strokeWidth={ strokeWidth }
			/>
		);
	}
	if ( 'error' === state.status ) {
		return (
			<p>{ __( 'This icon file is not available.', 'lumena-blocks' ) }</p>
		);
	}
	return <Spinner />;
}

/**
 * Toolbar button of the Icon block that opens the Media Library.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Updates the attributes.
 * @return {Element} Block controls.
 */
export function CustomIconControls( { attributes, setAttributes } ) {
	return (
		<BlockControls group="other">
			<MediaIconUpload
				onSelect={ ( media ) =>
					setAttributes( mediaAttributes( media ) )
				}
				value={ attributes.proMediaId }
				render={ ( { open } ) => (
					<ToolbarButton onClick={ open }>
						{ __( 'Upload', 'lumena-blocks' ) }
					</ToolbarButton>
				) }
			/>
		</BlockControls>
	);
}

addFilter(
	'lumena-blocks.icon.placeholderActions',
	'lumena-blocks/pro-custom-icon',
	( actions, { attributes, setAttributes } ) => (
		<>
			{ actions }
			<MediaIconUpload
				onSelect={ ( media ) =>
					setAttributes( mediaAttributes( media ) )
				}
				value={ attributes.proMediaId }
				render={ ( { open } ) => (
					<Button variant="secondary" onClick={ open }>
						{ __( 'Upload icon', 'lumena-blocks' ) }
					</Button>
				) }
			/>
		</>
	)
);

addFilter(
	'lumena-blocks.icon.preview',
	'lumena-blocks/pro-custom-icon',
	( preview, attributes ) => {
		if ( 'media' === attributes.set && attributes.proMediaId ) {
			return (
				<MediaIconPreview
					id={ attributes.proMediaId }
					size={ attributes.size }
					rotation={ attributes.rotation }
					strokeWidth={ attributes.strokeWidth }
				/>
			);
		}
		// Pasted markup of the blocks made before the Media Library was supported.
		if ( 'custom' === attributes.set && attributes.proSvg ) {
			return (
				<SvgPreview
					markup={ sanitizeSvg( attributes.proSvg ) }
					size={ attributes.size }
					rotation={ attributes.rotation }
					strokeWidth={ attributes.strokeWidth }
				/>
			);
		}
		return preview;
	}
);

/*
 * Accordion block: the Upload button next to the Change button of each icon,
 * which makes an SVG file of the Media Library the icon of that state.
 */
addFilter(
	'lumena-blocks.accordion.iconActions',
	'lumena-blocks/pro-custom-icon',
	( actions, { choice, onChange } ) => (
		<>
			{ actions }
			<MediaIconUpload
				onSelect={ ( media ) =>
					onChange( { set: 'media', icon: 'media', id: media.id } )
				}
				value={ 'media' === choice?.set ? choice.id : undefined }
				render={ ( { open } ) => (
					<Button variant="secondary" size="compact" onClick={ open }>
						{ __( 'Upload', 'lumena-blocks' ) }
					</Button>
				) }
			/>
		</>
	)
);
