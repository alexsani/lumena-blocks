/**
 * Pro: custom SVG icons for the Icon block.
 *
 * Adds the Custom SVG panel, where an SVG file is uploaded from the computer
 * or its markup is pasted, and the preview of the custom icon. The markup is
 * sanitized here and again on the server.
 */

import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import {
	Button,
	FormFileUpload,
	Notice,
	PanelBody,
	TextareaControl,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';

import ProBadge from '../../../shared/pro-badge';
import sanitizeSvg from './sanitize-svg';

/**
 * Largest SVG accepted, in bytes.
 */
const MAX_SIZE = 100 * 1024;

/**
 * Preview of a custom SVG icon.
 *
 * @param {Object} props             Component props.
 * @param {string} props.markup      Sanitized SVG markup.
 * @param {string} props.size        Width and height.
 * @param {number} props.strokeWidth Stroke width, when the SVG uses strokes.
 * @return {Element} Preview element.
 */
function CustomSvgPreview( { markup, size, strokeWidth } ) {
	const doc = new window.DOMParser().parseFromString(
		markup,
		'image/svg+xml'
	);
	const svg = doc.documentElement;
	svg.setAttribute( 'width', size );
	svg.setAttribute( 'height', size );
	svg.setAttribute( 'aria-hidden', 'true' );
	if ( svg.hasAttribute( 'fill' ) ) {
		svg.setAttribute( 'style', `fill:${ svg.getAttribute( 'fill' ) }` );
	}
	if ( strokeWidth && svg.hasAttribute( 'stroke-width' ) ) {
		svg.setAttribute( 'stroke-width', strokeWidth );
	}

	return (
		<span
			style={ { display: 'contents' } }
			// Sanitized by sanitizeSvg() when it was added.
			dangerouslySetInnerHTML={ {
				__html: new window.XMLSerializer().serializeToString( svg ),
			} }
		/>
	);
}

/**
 * Custom SVG panel of the Icon block.
 *
 * @param {Object}   props               Block edit props.
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Updates the attributes.
 * @return {Element} Inspector controls.
 */
export function CustomSvgControls( { attributes, setAttributes } ) {
	const { set, proSvg } = attributes;
	const [ error, setError ] = useState( '' );
	const isCustom = 'custom' === set && !! proSvg;

	const apply = ( markup ) => {
		if ( markup.length > MAX_SIZE ) {
			setError( __( 'The SVG is larger than 100 KB.', 'lumena-blocks' ) );
			return;
		}
		const clean = sanitizeSvg( markup );
		if ( ! clean ) {
			setError( __( 'This is not a valid SVG image.', 'lumena-blocks' ) );
			return;
		}
		setError( '' );
		setAttributes( {
			set: 'custom',
			icon: 'custom',
			proSvg: clean,
			strokeWidth: undefined,
		} );
	};

	return (
		<InspectorControls>
			<PanelBody
				title={
					<>
						{ __( 'Custom SVG', 'lumena-blocks' ) }
						<ProBadge />
					</>
				}
				initialOpen={ isCustom }
			>
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				<FormFileUpload
					accept=".svg,image/svg+xml"
					onChange={ ( event ) => {
						const file = event.currentTarget.files[ 0 ];
						if ( file ) {
							file.text().then( apply );
						}
					} }
					render={ ( { openFileDialog } ) => (
						<Button
							variant="secondary"
							onClick={ openFileDialog }
							__next40pxDefaultSize
						>
							{ __( 'Upload SVG file', 'lumena-blocks' ) }
						</Button>
					) }
				/>
				<TextareaControl
					label={ __( 'SVG code', 'lumena-blocks' ) }
					help={ __(
						'Paste the SVG markup. Scripts, links and unsupported elements are removed.',
						'lumena-blocks'
					) }
					value={ isCustom ? proSvg : '' }
					onChange={ ( value ) => value.trim() && apply( value ) }
					rows={ 6 }
					__nextHasNoMarginBottom
				/>
				{ isCustom && (
					<Button
						variant="link"
						isDestructive
						onClick={ () =>
							setAttributes( {
								set: 'lucide',
								icon: '',
								proSvg: '',
							} )
						}
					>
						{ __( 'Remove custom SVG', 'lumena-blocks' ) }
					</Button>
				) }
			</PanelBody>
		</InspectorControls>
	);
}

addFilter(
	'lumena-blocks.icon.preview',
	'lumena-blocks/pro-custom-svg',
	( preview, attributes ) =>
		'custom' === attributes.set && attributes.proSvg ? (
			<CustomSvgPreview
				markup={ attributes.proSvg }
				size={ attributes.size }
				strokeWidth={ attributes.strokeWidth }
			/>
		) : (
			preview
		)
);
