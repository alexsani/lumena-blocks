/**
 * Responsive visibility: hide any block on desktop, tablet or mobile.
 *
 * The control is the Visibility panel of the Styles tab, with the device
 * switch that changes the preview of the whole editor. In the editor a block
 * hidden on the previewed device stays editable: it is dimmed, with a dashed
 * outline. On the front end includes/extensions/visibility.php hides it with
 * CSS, or does not render it when it is hidden on every device.
 */

import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

import { useCanvasStyle } from '../../shared/canvas-style';
import {
	DEVICES,
	DeviceLabel,
	getDevice,
	useDevice,
} from '../../shared/devices';

/**
 * Editor style of a block hidden on the previewed device.
 */
const HIDDEN_STYLE =
	'opacity:.35 !important;outline:1px dashed currentColor !important;outline-offset:2px !important;';

/**
 * Adds the `lumenaVisibility` attribute to every block.
 *
 * @param {Object} settings Block settings.
 * @return {Object} Block settings.
 */
function addAttribute( settings ) {
	return {
		...settings,
		attributes: {
			...settings.attributes,
			lumenaVisibility: { type: 'object' },
		},
	};
}

addFilter(
	'blocks.registerBlockType',
	'lumena-blocks/visibility/attribute',
	addAttribute
);

/**
 * Visibility panel.
 *
 * @param {Object}   props               Component props.
 * @param {?Object}  props.visibility    Hidden devices: `{ desktop, tablet, mobile }`.
 * @param {Function} props.setAttributes Updates the attributes.
 * @param {string}   props.device        Previewed device.
 * @param {Function} props.setDevice     Changes the previewed device.
 * @return {Element} Panel.
 */
function VisibilityPanel( { visibility, setAttributes, device, setDevice } ) {
	const toggle = ( key, hidden ) => {
		const next = { ...visibility, [ key ]: hidden || undefined };
		const isEmpty = DEVICES.every( ( item ) => ! next[ item.key ] );
		setAttributes( { lumenaVisibility: isEmpty ? undefined : next } );
	};

	return (
		<PanelBody
			title={ __( 'Visibility', 'lumena-blocks' ) }
			initialOpen={ !! visibility }
		>
			<div style={ { display: 'grid', gap: '12px' } }>
				<DeviceLabel
					label={ __( 'Hide on', 'lumena-blocks' ) }
					value={ device }
					onChange={ setDevice }
				/>
				{ DEVICES.map( ( item ) => (
					<ToggleControl
						key={ item.key }
						label={ item.label }
						checked={ !! visibility?.[ item.key ] }
						onChange={ ( hidden ) => toggle( item.key, hidden ) }
						__nextHasNoMarginBottom
					/>
				) ) }
			</div>
		</PanelBody>
	);
}

/**
 * Adds the visibility panel and the hidden state in the editor to every
 * block.
 */
const withVisibility = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const { clientId, attributes, setAttributes, isSelected } = props;
		const visibility = attributes.lumenaVisibility;
		const [ device, setDevice ] = useDevice();

		useCanvasStyle(
			clientId,
			visibility?.[ getDevice( device ).key ] ? HIDDEN_STYLE : ''
		);

		return (
			<>
				<BlockEdit { ...props } />
				{ isSelected && (
					<InspectorControls group="styles">
						<VisibilityPanel
							visibility={ visibility }
							setAttributes={ setAttributes }
							device={ device }
							setDevice={ setDevice }
						/>
					</InspectorControls>
				) }
			</>
		);
	},
	'withLumenaVisibility'
);

addFilter(
	'editor.BlockEdit',
	'lumena-blocks/visibility/edit',
	withVisibility
);
