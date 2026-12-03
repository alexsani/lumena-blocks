/**
 * Lumena Slider: shared editor helpers.
 *
 * ResponsiveField renders one control per setting, bound to the device
 * previewed in the editor, with a device switcher, a "modified" indicator and
 * a reset button. Exposed as window.lumenaSlider for the block editor scripts.
 */
( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var useState = wp.element.useState;
	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	var c = wp.components;
	var useSelect = wp.data.useSelect;

	/* -------------------------------------------------------------------------
	 * Responsive fields: one control per setting, showing the value of the
	 * device currently previewed in the editor (Desktop / Tablet / Mobile).
	 * ---------------------------------------------------------------------- */

	var DEVICES = [ 'desktop', 'tablet', 'mobile' ];
	var DEVICE_INFO = {
		desktop: { name: 'Desktop', icon: 'desktop', short: __( 'Desktop', 'lumena-blocks' ), label: __( 'Desktop', 'lumena-blocks' ) },
		tablet: { name: 'Tablet', icon: 'tablet', short: __( 'Tablet', 'lumena-blocks' ), label: __( 'Tablet (≤ 1024px)', 'lumena-blocks' ) },
		mobile: { name: 'Mobile', icon: 'smartphone', short: __( 'Mobile', 'lumena-blocks' ), label: __( 'Mobile (≤ 600px)', 'lumena-blocks' ) },
	};

	/** Editor device preview ("Desktop" | "Tablet" | "Mobile"), or null if unavailable. */
	function readDevice( select ) {
		try {
			var editor = select( 'core/editor' );
			if ( editor && editor.getDeviceType ) {
				return editor.getDeviceType();
			}
		} catch ( e ) {}
		try {
			var editPost = select( 'core/edit-post' );
			if ( editPost && editPost.__experimentalGetPreviewDeviceType ) {
				return editPost.__experimentalGetPreviewDeviceType();
			}
		} catch ( e ) {}
		return null;
	}

	function writeDevice( name ) {
		try {
			var editor = wp.data.dispatch( 'core/editor' );
			if ( editor && editor.setDeviceType ) {
				editor.setDeviceType( name );
				return true;
			}
		} catch ( e ) {}
		try {
			var editPost = wp.data.dispatch( 'core/edit-post' );
			if ( editPost && editPost.__experimentalSetPreviewDeviceType ) {
				editPost.__experimentalSetPreviewDeviceType( name );
				return true;
			}
		} catch ( e ) {}
		return false;
	}

	/** Current device key and a setter that also switches the editor preview. */
	function useDevice() {
		var editorDevice = useSelect( readDevice, [] );
		var localState = useState( 'Desktop' );
		var key = String( editorDevice || localState[ 0 ] ).toLowerCase();
		if ( ! DEVICE_INFO[ key ] ) {
			key = 'desktop';
		}
		return [
			key,
			function ( device ) {
				if ( ! writeDevice( DEVICE_INFO[ device ].name ) ) {
					localState[ 1 ]( DEVICE_INFO[ device ].name );
				}
			},
		];
	}

	function isEmpty( v ) {
		return v === undefined || v === null || v === '';
	}

	function differsFromDefault( value, def ) {
		if ( isEmpty( value ) && isEmpty( def ) ) {
			return false;
		}
		if ( value && def && typeof value === 'object' && typeof def === 'object' ) {
			return JSON.stringify( value ) !== JSON.stringify( def );
		}
		return value !== def;
	}

	function modifiedDot( title, extraStyle ) {
		return el( 'span', {
			title: title,
			'aria-label': title,
			role: 'img',
			className: 'lumena-responsive-field__dot',
			style: Object.assign(
				{
					display: 'inline-block',
					width: '6px',
					height: '6px',
					borderRadius: '50%',
					background: 'var(--wp-admin-theme-color, #3858e9)',
					marginLeft: '6px',
					verticalAlign: 'middle',
				},
				extraStyle || {}
			),
		} );
	}

	/**
	 * Props:
	 * - label, keys {desktop, tablet, mobile} (attribute names), defaults (per device)
	 * - inherits: empty tablet/mobile values fall back to the larger screen
	 * - render( value, onChange, placeholder, device, inheritedValue ): the control, without label
	 * - placeholder, help {desktop|tablet|mobile}, resetExtra {device: attributes},
	 *   resetLabel {device: string}
	 */
	function ResponsiveField( p ) {
		var deviceState = useDevice();
		var device = deviceState[ 0 ];
		var setDevice = deviceState[ 1 ];
		var a = p.attributes;

		function modified( d ) {
			return differsFromDefault( a[ p.keys[ d ] ], p.defaults[ d ] );
		}

		function inheritedFrom( d ) {
			for ( var i = DEVICES.indexOf( d ) - 1; i >= 0; i-- ) {
				var v = a[ p.keys[ DEVICES[ i ] ] ];
				if ( ! isEmpty( v ) ) {
					return { value: v, from: DEVICES[ i ] };
				}
			}
			return null;
		}

		var isModified = modified( device );
		var othersModified = DEVICES.some( function ( d ) {
			return d !== device && modified( d );
		} );
		var inherited = p.inherits && device !== 'desktop' && isEmpty( a[ p.keys[ device ] ] ) ? inheritedFrom( device ) : null;

		function onChange( v ) {
			var update = {};
			update[ p.keys[ device ] ] = v;
			p.setAttributes( update );
		}

		function reset() {
			var update = {};
			update[ p.keys[ device ] ] = p.defaults[ device ];
			Object.assign( update, ( p.resetExtra && p.resetExtra[ device ] ) || {} );
			p.setAttributes( update );
		}

		var resetLabel =
			( p.resetLabel && p.resetLabel[ device ] ) ||
			( p.inherits && device !== 'desktop'
				? __( 'Clear: inherit from the larger screen', 'lumena-blocks' )
				: __( 'Reset to default', 'lumena-blocks' ) );

		var header = el(
			'div',
			{
				className: 'lumena-responsive-field__header',
				style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '32px', marginBottom: '4px' },
			},
			el(
				'span',
				{ style: { fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', lineHeight: 1.4 } },
				p.label,
				el(
					'span',
					{ style: { textTransform: 'none', fontWeight: 400, color: '#757575', marginLeft: '6px' } },
					DEVICE_INFO[ device ].short
				),
				isModified && modifiedDot( __( 'Modified for this device', 'lumena-blocks' ) )
			),
			el(
				'span',
				{ style: { display: 'inline-flex', alignItems: 'center', gap: '2px' } },
				isModified &&
					el( c.Button, {
						className: 'lumena-responsive-field__reset',
						icon: 'undo',
						size: 'small',
						label: resetLabel,
						showTooltip: true,
						onClick: reset,
					} ),
				el(
					'span',
					{ style: { position: 'relative', display: 'inline-flex' } },
					el( c.DropdownMenu, {
						className: 'lumena-responsive-field__devices',
						icon: DEVICE_INFO[ device ].icon,
						label: __( 'Switch device preview', 'lumena-blocks' ),
						toggleProps: { size: 'small' },
						controls: DEVICES.map( function ( d ) {
							return {
								title: DEVICE_INFO[ d ].label + ( modified( d ) ? ' · ' + __( 'modified', 'lumena-blocks' ) : '' ),
								icon: DEVICE_INFO[ d ].icon,
								isActive: d === device,
								onClick: function () {
									setDevice( d );
								},
							};
						} ),
					} ),
					othersModified &&
						modifiedDot( __( 'Other devices have their own value', 'lumena-blocks' ), {
							position: 'absolute',
							top: '3px',
							right: '3px',
							marginLeft: 0,
							pointerEvents: 'none',
						} )
				)
			)
		);

		var help = inherited
			? sprintf( __( 'Inherited from %s. Set a value to override it.', 'lumena-blocks' ), DEVICE_INFO[ inherited.from ].short )
			: p.help && p.help[ device ];

		return el(
			'div',
			{ className: 'lumena-responsive-field', style: { marginBottom: '16px' } },
			header,
			p.render(
				a[ p.keys[ device ] ],
				onChange,
				inherited && typeof inherited.value !== 'object' ? String( inherited.value ) : p.placeholder || '',
				device,
				inherited ? inherited.value : undefined
			),
			help &&
				el(
					'p',
					{
						className: 'components-base-control__help',
						style: { marginTop: '8px', marginBottom: 0, fontSize: '12px', fontStyle: 'normal', color: '#757575' },
					},
					help
				)
		);
	}

	/* -------------------------------------------------------------------------
	 * Small UI helpers shared by the block settings.
	 * ---------------------------------------------------------------------- */

	var ToggleGroup = c.ToggleGroupControl || c.__experimentalToggleGroupControl;
	var ToggleGroupOption = c.ToggleGroupControlOption || c.__experimentalToggleGroupControlOption;

	/** Segmented control (falls back to a select). hideLabel keeps it for screen readers only. */
	function segmented( label, value, options, onChange, help, hideLabel ) {
		if ( ToggleGroup && ToggleGroupOption ) {
			return el(
				ToggleGroup,
				{
					label: label,
					hideLabelFromVision: !! hideLabel,
					help: help,
					value: value,
					onChange: onChange,
					isBlock: true,
					__nextHasNoMarginBottom: true,
					__next40pxDefaultSize: true,
				},
				options.map( function ( o ) {
					return el( ToggleGroupOption, { key: o.value, value: o.value, label: o.label } );
				} )
			);
		}
		return el( c.SelectControl, {
			label: label,
			hideLabelFromVision: !! hideLabel,
			help: help,
			value: value,
			options: options,
			onChange: onChange,
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
		} );
	}

	function gap( h ) {
		return el( 'div', { style: { height: ( h || 16 ) + 'px' } } );
	}

	/** Small uppercase heading with a separator, to split a panel in sections. */
	function sectionTitle( text ) {
		return el(
			'h3',
			{
				style: {
					margin: '8px 0 12px',
					paddingTop: '16px',
					borderTop: '1px solid #e0e0e0',
					fontSize: '11px',
					fontWeight: 500,
					textTransform: 'uppercase',
				},
			},
			text
		);
	}

	window.lumenaSlider = Object.assign( window.lumenaSlider || {}, {
		ResponsiveField: ResponsiveField,
		useDevice: useDevice,
		segmented: segmented,
		gap: gap,
		sectionTitle: sectionTitle,
		DEVICES: DEVICES,
		DEVICE_INFO: DEVICE_INFO,
	} );
} )( window.wp );
