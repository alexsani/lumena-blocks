/**
 * Visibility: hide the blocks of Lumena Blocks on desktop, tablet or mobile,
 * or show them only to logged-in users or only to logged-out visitors.
 *
 * The control is the Visibility panel of the Styles tab: the audience and one
 * toggle per device. In the editor a block hidden on the previewed device stays
 * editable: it is dimmed, with a dashed outline. On the front end
 * includes/extensions/visibility.php hides it with CSS, or does not render it
 * when it is hidden on every device.
 */

import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';

import { isOwnBlock } from '../../shared/blocks';
import { useCanvasStyle } from '../../shared/canvas-style';
import { DEVICES, getDevice, useDevice } from '../../shared/devices';

/**
 * Editor style of a block hidden on the previewed device.
 */
const HIDDEN_STYLE =
	'opacity:.35 !important;outline:1px dashed currentColor !important;outline-offset:2px !important;';

/**
 * Labels of the toggles, by device key.
 */
const TOGGLE_LABELS = {
	desktop: __( 'Hide on desktop', 'lumena-blocks' ),
	tablet: __( 'Hide on tablet', 'lumena-blocks' ),
	mobile: __( 'Hide on mobile', 'lumena-blocks' ),
};

/**
 * Options of the audience control: who the block is shown to.
 */
const AUDIENCES = [
	{ value: '', label: __( 'Everyone', 'lumena-blocks' ) },
	{ value: 'logged-in', label: __( 'Logged-in users', 'lumena-blocks' ) },
	{
		value: 'logged-out',
		label: __( 'Logged-out visitors', 'lumena-blocks' ),
	},
];

/**
 * Adds the `lumenaVisibility` attribute to the blocks of Lumena Blocks.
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
 * @param {?Object}  props.visibility    Hidden devices and audience: `{ desktop, tablet, mobile, audience }`.
 * @param {Function} props.setAttributes Updates the attributes.
 * @return {Element} Panel.
 */
function VisibilityPanel( { visibility, setAttributes } ) {
	const update = ( key, value ) => {
		const next = { ...visibility, [ key ]: value || undefined };
		const isEmpty = Object.values( next ).every( ( item ) => ! item );
		setAttributes( { lumenaVisibility: isEmpty ? undefined : next } );
	};

	return (
		<PanelBody
			title={ __( 'Visibility', 'lumena-blocks' ) }
			initialOpen={ !! visibility }
		>
			<div style={ { display: 'grid', gap: '12px' } }>
				<SelectControl
					label={ __( 'Show to', 'lumena-blocks' ) }
					value={ visibility?.audience || '' }
					options={ AUDIENCES }
					onChange={ ( audience ) => update( 'audience', audience ) }
					help={
						visibility?.audience
							? __(
									'The block is not sent to the other visitors at all.',
									'lumena-blocks'
								)
							: undefined
					}
					__next40pxDefaultSize
					__nextHasNoMarginBottom
				/>
				{ DEVICES.map( ( item ) => (
					<ToggleControl
						key={ item.key }
						label={ TOGGLE_LABELS[ item.key ] }
						checked={ !! visibility?.[ item.key ] }
						onChange={ ( hidden ) => update( item.key, hidden ) }
						__nextHasNoMarginBottom
					/>
				) ) }
			</div>
		</PanelBody>
	);
}

/**
 * Block edit with the visibility panel and the hidden state in the editor.
 *
 * @param {Object}   props           Block edit props.
 * @param {Function} props.BlockEdit Original block edit component.
 * @return {Element} Block edit.
 */
function VisibilityEdit( { BlockEdit, ...props } ) {
	const { clientId, attributes, setAttributes, isSelected } = props;
	const visibility = attributes.lumenaVisibility;
	const [ device ] = useDevice();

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
					/>
				</InspectorControls>
			) }
		</>
	);
}

/**
 * Adds the visibility panel to the blocks of Lumena Blocks.
 */
const withVisibility = createHigherOrderComponent(
	( BlockEdit ) => ( props ) =>
		isOwnBlock( props.name ) ? (
			<VisibilityEdit { ...props } BlockEdit={ BlockEdit } />
		) : (
			<BlockEdit { ...props } />
		),
	'withLumenaVisibility'
);

addFilter(
	'editor.BlockEdit',
	'lumena-blocks/visibility/edit',
	withVisibility
);
