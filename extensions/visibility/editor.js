/**
 * Device visibility: the "Visibility" panel of every block.
 *
 * Adds the lumenaVisibility attribute to the supported blocks and a panel in
 * the block settings. In the editor the block stays visible: when it is
 * hidden on the device previewed, it is dimmed (see editor.css). The
 * attribute is applied on the frontend by inc/visibility.php.
 */
( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var __ = wp.i18n.__;
	var c = wp.components;
	var InspectorControls = wp.blockEditor.InspectorControls;
	var helpers = window.lumenaSlider;
	var excluded = ( window.lumenaBlocksExtensions && window.lumenaBlocksExtensions.excluded ) || [];

	var LABELS = {
		desktop: __( 'Hide on desktop', 'lumena-blocks' ),
		tablet: __( 'Hide on tablet (≤ 1024px)', 'lumena-blocks' ),
		mobile: __( 'Hide on mobile (≤ 600px)', 'lumena-blocks' ),
	};

	function supports( name ) {
		return excluded.indexOf( name ) === -1;
	}

	function hiddenDevices( value ) {
		return helpers.DEVICES.filter( function ( d ) {
			return !! ( value && value[ d ] );
		} );
	}

	wp.hooks.addFilter( 'blocks.registerBlockType', 'lumena-blocks/visibility/attribute', function ( settings, name ) {
		if ( ! supports( name ) || ( settings.attributes && settings.attributes.lumenaVisibility ) ) {
			return settings;
		}
		return Object.assign( {}, settings, {
			attributes: Object.assign( {}, settings.attributes, { lumenaVisibility: { type: 'object' } } ),
		} );
	} );

	function VisibilityPanel( props ) {
		var value = props.attributes.lumenaVisibility || {};
		var hidden = hiddenDevices( value );
		var deviceState = helpers.useDevice();

		function toggle( device, checked ) {
			var next = {};
			helpers.DEVICES.forEach( function ( d ) {
				if ( d === device ? checked : value[ d ] ) {
					next[ d ] = true;
				}
			} );
			props.setAttributes( { lumenaVisibility: Object.keys( next ).length ? next : undefined } );
		}

		var controls = helpers.DEVICES.map( function ( d ) {
			return el(
				'div',
				{ key: d, style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' } },
				el( c.ToggleControl, {
					label: LABELS[ d ],
					checked: !! value[ d ],
					onChange: function ( checked ) {
						toggle( d, checked );
					},
					__nextHasNoMarginBottom: true,
				} ),
				el( c.Button, {
					icon: helpers.DEVICE_INFO[ d ].icon,
					size: 'small',
					isPressed: deviceState[ 0 ] === d,
					label: __( 'Preview this device', 'lumena-blocks' ) + ': ' + helpers.DEVICE_INFO[ d ].short,
					showTooltip: true,
					onClick: function () {
						deviceState[ 1 ]( d );
					},
				} )
			);
		} );

		var help =
			hidden.length === 3
				? el(
						c.Notice,
						{ key: 'all', status: 'warning', isDismissible: false },
						__( 'Hidden on every device: the block is not shown on the site.', 'lumena-blocks' )
				  )
				: el(
						'p',
						{ key: 'help', className: 'components-base-control__help', style: { margin: 0, fontSize: '12px', color: '#757575' } },
						__( 'The block stays in the page and is hidden with CSS, from screen readers too. In the editor it is dimmed on the devices where it is hidden.', 'lumena-blocks' )
				  );

		return el(
			InspectorControls,
			null,
			el( c.PanelBody, { title: __( 'Visibility', 'lumena-blocks' ), initialOpen: hidden.length > 0 }, controls, help )
		);
	}

	var withVisibilityPanel = wp.compose.createHigherOrderComponent( function ( BlockEdit ) {
		return function ( props ) {
			if ( ! props.isSelected || ! supports( props.name ) ) {
				return el( BlockEdit, props );
			}
			return el( Fragment, null, el( BlockEdit, props ), el( VisibilityPanel, props ) );
		};
	}, 'withLumenaVisibilityPanel' );

	wp.hooks.addFilter( 'editor.BlockEdit', 'lumena-blocks/visibility/panel', withVisibilityPanel );

	/* -------------------------------------------------------------------------
	 * Canvas: dims the blocks hidden on the device previewed.
	 * ---------------------------------------------------------------------- */

	function HiddenBlock( props ) {
		var device = helpers.useDevice()[ 0 ];
		var hidden = hiddenDevices( props.attributes.lumenaVisibility );
		var isHidden = hidden.indexOf( device ) !== -1;
		return el(
			props.BlockListBlock,
			Object.assign( {}, props.blockProps, {
				className: [ props.blockProps.className, isHidden ? 'lumena-is-hidden-here' : '' ].filter( Boolean ).join( ' ' ),
			} )
		);
	}

	var withHiddenClass = wp.compose.createHigherOrderComponent( function ( BlockListBlock ) {
		return function ( props ) {
			if ( ! props.attributes || ! hiddenDevices( props.attributes.lumenaVisibility ).length ) {
				return el( BlockListBlock, props );
			}
			return el( HiddenBlock, { BlockListBlock: BlockListBlock, blockProps: props, attributes: props.attributes } );
		};
	}, 'withLumenaHiddenClass' );

	wp.hooks.addFilter( 'editor.BlockListBlock', 'lumena-blocks/visibility/canvas', withHiddenClass );
} )( window.wp );
