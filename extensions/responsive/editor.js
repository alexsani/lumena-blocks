/**
 * Responsive values: the "Responsive" panel of every block (Styles tab).
 *
 * Tablet and mobile values for padding, margin, block spacing, font size and
 * text alignment, shown for the device previewed in the editor; the desktop
 * values are the ones of the core panels. Stored in the lumenaResponsive
 * attribute and applied on the frontend by inc/responsive.php. In the editor
 * the same CSS is added to the canvas, with the same media queries, so the
 * Tablet and Mobile previews show the values.
 */
( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useEffect = wp.element.useEffect;
	var __ = wp.i18n.__;
	var c = wp.components;
	var be = wp.blockEditor;
	var blocks = wp.blocks;
	var helpers = window.lumenaSlider;
	var excluded = ( window.lumenaBlocksExtensions && window.lumenaBlocksExtensions.excluded ) || [];

	var BoxControl = c.BoxControl || c.__experimentalBoxControl;
	var UnitControl = c.UnitControl || c.__experimentalUnitControl;
	var useCustomUnits = c.useCustomUnits || c.__experimentalUseCustomUnits;
	var ToggleGroup = c.ToggleGroupControl || c.__experimentalToggleGroupControl;
	var ToggleGroupOption = c.ToggleGroupControlOption || c.__experimentalToggleGroupControlOption;

	var MEDIA = { tablet: '(max-width: 1024px)', mobile: '(max-width: 600px)' };
	var SIDES = [ 'top', 'right', 'bottom', 'left' ];
	var FONT_PRESET = 'var:preset|font-size|';

	function supports( name ) {
		return excluded.indexOf( name ) === -1;
	}

	/** Which responsive values a block type supports. */
	function features( name ) {
		var type = blocks.getBlockType( name );
		if ( ! type ) {
			return {};
		}
		var padding = blocks.getBlockSupport( name, 'spacing.padding' );
		var margin = blocks.getBlockSupport( name, 'spacing.margin' );
		return {
			padding: padding ? ( Array.isArray( padding ) ? padding : true ) : false,
			margin: margin ? ( Array.isArray( margin ) ? margin : true ) : false,
			blockGap: !! blocks.getBlockSupport( name, 'spacing.blockGap' ),
			fontSize: !! blocks.getBlockSupport( name, 'typography.fontSize' ),
			textAlign: !! blocks.getBlockSupport( name, 'typography.textAlign' ) || !! ( type.attributes && type.attributes.textAlign ),
		};
	}

	function hasAny( f ) {
		return f.padding || f.margin || f.blockGap || f.fontSize || f.textAlign;
	}

	function isEmpty( v ) {
		if ( v === undefined || v === null || v === '' ) {
			return true;
		}
		if ( typeof v === 'object' ) {
			return Object.keys( v ).every( function ( k ) {
				return isEmpty( v[ k ] );
			} );
		}
		return false;
	}

	/** Drops the empty values, or returns undefined when nothing is left. */
	function clean( value ) {
		var out = {};
		Object.keys( value || {} ).forEach( function ( k ) {
			var v = value[ k ];
			if ( v && typeof v === 'object' ) {
				v = clean( v );
			}
			if ( ! isEmpty( v ) ) {
				out[ k ] = v;
			}
		} );
		return Object.keys( out ).length ? out : undefined;
	}

	wp.hooks.addFilter( 'blocks.registerBlockType', 'lumena-blocks/responsive/attribute', function ( settings, name ) {
		if ( ! supports( name ) || ( settings.attributes && settings.attributes.lumenaResponsive ) ) {
			return settings;
		}
		return Object.assign( {}, settings, {
			attributes: Object.assign( {}, settings.attributes, { lumenaResponsive: { type: 'object' } } ),
		} );
	} );

	/* -------------------------------------------------------------------------
	 * CSS: the same rules as lumena_responsive_rules() in inc/responsive.php.
	 * ---------------------------------------------------------------------- */

	function cssValue( value ) {
		if ( typeof value === 'number' ) {
			value = String( value );
		}
		if ( typeof value !== 'string' ) {
			return '';
		}
		value = value.trim();
		if ( value.indexOf( 'var:' ) === 0 ) {
			value = 'var(--wp--' + value.slice( 4 ).split( '|' ).join( '--' ) + ')';
		}
		if ( ! value || /[;{}<>\\]|\/\*/.test( value ) || value.split( '(' ).length !== value.split( ')' ).length ) {
			return '';
		}
		return value;
	}

	function layoutType( name, attributes ) {
		if ( attributes.layout && attributes.layout.type ) {
			return attributes.layout.type;
		}
		var support = blocks.getBlockSupport( name, 'layout' );
		return ( support && support.default && support.default.type ) || 'default';
	}

	function cssFor( selector, values, name, layout ) {
		var inner = name === 'core/button' ? selector + ' .wp-block-button__link' : selector;
		var rules = {};
		function add( target, declaration ) {
			( rules[ target ] = rules[ target ] || [] ).push( declaration + ' !important' );
		}
		[ [ 'padding', inner ], [ 'margin', selector ] ].forEach( function ( pair ) {
			var box = values[ pair[ 0 ] ];
			if ( ! box || typeof box !== 'object' ) {
				return;
			}
			SIDES.forEach( function ( side ) {
				var v = cssValue( box[ side ] );
				if ( v ) {
					add( pair[ 1 ], pair[ 0 ] + '-' + side + ':' + v );
				}
			} );
		} );
		var gap = cssValue( values.blockGap );
		if ( gap ) {
			if ( layout === 'flex' || layout === 'grid' ) {
				add( selector, 'gap:' + gap );
			} else if ( name === 'core/cover' ) {
				add( selector + ' > .wp-block-cover__inner-container > * + *', 'margin-block-start:' + gap );
			} else {
				add( selector + ' > * + *', 'margin-block-start:' + gap );
			}
		}
		var fontSize = cssValue( values.fontSize );
		if ( fontSize ) {
			add( inner, 'font-size:' + fontSize );
		}
		if ( [ 'left', 'center', 'right', 'justify' ].indexOf( values.textAlign ) !== -1 ) {
			add( inner, 'text-align:' + values.textAlign );
		}
		return Object.keys( rules )
			.map( function ( target ) {
				return target + '{' + rules[ target ].join( ';' ) + '}';
			} )
			.join( '' );
	}

	function blockCss( clientId, name, attributes ) {
		var value = attributes.lumenaResponsive || {};
		var layout = layoutType( name, attributes );
		return [ 'tablet', 'mobile' ]
			.map( function ( device ) {
				if ( ! value[ device ] ) {
					return '';
				}
				var css = cssFor( '#block-' + clientId, value[ device ], name, layout );
				return css ? '@media ' + MEDIA[ device ] + '{' + css + '}' : '';
			} )
			.join( '' );
	}

	/* -------------------------------------------------------------------------
	 * Panel.
	 * ---------------------------------------------------------------------- */

	function useSetting( path ) {
		if ( be.useSettings ) {
			return be.useSettings( path )[ 0 ];
		}
		return be.useSetting ? be.useSetting( path ) : undefined;
	}

	function resetButton( onReset, style ) {
		return el( c.Button, {
			icon: 'undo',
			size: 'small',
			label: __( 'Clear: inherit from the larger screen', 'lumena-blocks' ),
			showTooltip: true,
			onClick: onReset,
			style: style,
		} );
	}

	function fieldHeader( label, onReset ) {
		return el(
			'div',
			{ style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '24px', marginBottom: '8px' } },
			el( 'span', { style: { fontSize: '11px', fontWeight: 500, textTransform: 'uppercase' } }, label ),
			onReset && resetButton( onReset )
		);
	}

	/**
	 * A core control that has its own header (label and a toggle on the
	 * right): the reset button is placed in that header, before the toggle.
	 */
	function withHeaderReset( key, control, onReset ) {
		return el(
			'div',
			{ key: key, style: { position: 'relative', marginBottom: '16px' } },
			control,
			onReset && resetButton( onReset, { position: 'absolute', top: '-2px', right: '32px' } )
		);
	}

	function ResponsivePanel( props ) {
		var f = features( props.name );
		var deviceState = helpers.useDevice();
		var device = deviceState[ 0 ];
		var stored = props.attributes.lumenaResponsive || {};
		var values = stored[ device ] || {};
		var fontSizes = useSetting( 'typography.fontSizes' ) || [];
		var spacingUnits = useSetting( 'spacing.units' );
		var units = useCustomUnits ? useCustomUnits( { availableUnits: spacingUnits || [ 'px', 'em', 'rem', '%', 'vw', 'vh' ] } ) : undefined;
		if ( fontSizes && ! Array.isArray( fontSizes ) ) {
			fontSizes = [].concat( fontSizes.custom || [], fontSizes.theme || [], fontSizes.default || [] );
		}

		if ( ! hasAny( f ) ) {
			return null;
		}

		function set( key, value ) {
			var next = Object.assign( {}, stored );
			next[ device ] = Object.assign( {}, next[ device ] );
			next[ device ][ key ] = value;
			props.setAttributes( { lumenaResponsive: clean( next ) } );
		}

		var deviceButtons = el(
			'div',
			{ style: { display: 'flex', gap: '4px', marginBottom: '16px' } },
			helpers.DEVICES.map( function ( d ) {
				var modified = d !== 'desktop' && ! isEmpty( stored[ d ] );
				return el(
					c.Button,
					{
						key: d,
						icon: helpers.DEVICE_INFO[ d ].icon,
						isPressed: d === device,
						size: 'compact',
						label: helpers.DEVICE_INFO[ d ].label + ( modified ? ' · ' + __( 'modified', 'lumena-blocks' ) : '' ),
						showTooltip: true,
						onClick: function () {
							deviceState[ 1 ]( d );
						},
						style: modified ? { boxShadow: 'inset 0 -2px 0 var(--wp-admin-theme-color, #3858e9)' } : undefined,
					}
				);
			} )
		);

		var body = [];
		if ( device === 'desktop' ) {
			body.push(
				el(
					'p',
					{ key: 'desktop', style: { margin: 0, color: '#757575', fontSize: '12px' } },
					__( 'The desktop values are set in the Typography and Dimensions panels. Choose tablet or mobile to give them their own values.', 'lumena-blocks' )
				)
			);
		} else {
			body.push(
				el(
					'p',
					{ key: 'help', style: { margin: '0 0 16px', color: '#757575', fontSize: '12px' } },
					device === 'tablet'
						? __( 'Values for screens up to 1024px. Empty values inherit from desktop.', 'lumena-blocks' )
						: __( 'Values for screens up to 600px. Empty values inherit from tablet, then desktop.', 'lumena-blocks' )
				)
			);

			if ( f.textAlign && ToggleGroup ) {
				body.push(
					el(
						'div',
						{ key: 'align', style: { marginBottom: '16px' } },
						fieldHeader( __( 'Text alignment', 'lumena-blocks' ), values.textAlign ? function () { set( 'textAlign', undefined ); } : null ),
						el(
							ToggleGroup,
							{
								label: __( 'Text alignment', 'lumena-blocks' ),
								hideLabelFromVision: true,
								value: values.textAlign,
								isDeselectable: true,
								isBlock: true,
								onChange: function ( v ) {
									set( 'textAlign', v );
								},
								__nextHasNoMarginBottom: true,
								__next40pxDefaultSize: true,
							},
							[
								[ 'left', __( 'Left', 'lumena-blocks' ), 'editor-alignleft' ],
								[ 'center', __( 'Center', 'lumena-blocks' ), 'editor-aligncenter' ],
								[ 'right', __( 'Right', 'lumena-blocks' ), 'editor-alignright' ],
								[ 'justify', __( 'Justify', 'lumena-blocks' ), 'editor-justify' ],
							].map( function ( o ) {
								return el( c.__experimentalToggleGroupControlOptionIcon || ToggleGroupOption, {
									key: o[ 0 ],
									value: o[ 0 ],
									label: o[ 1 ],
									icon: o[ 2 ],
								} );
							} )
						)
					)
				);
			}

			if ( f.fontSize && be.FontSizePicker ) {
				var fontValue = values.fontSize;
				if ( typeof fontValue === 'string' && fontValue.indexOf( FONT_PRESET ) === 0 ) {
					var slug = fontValue.slice( FONT_PRESET.length );
					var preset = fontSizes.find( function ( s ) {
						return s.slug === slug;
					} );
					fontValue = preset ? preset.size : undefined;
				}
				body.push(
					withHeaderReset(
						'font',
						el( be.FontSizePicker, {
							value: fontValue,
							withReset: false,
							__next40pxDefaultSize: true,
							onChange: function ( v ) {
								var match = fontSizes.find( function ( s ) {
									return s.size === v;
								} );
								set( 'fontSize', match ? FONT_PRESET + match.slug : v );
							},
						} ),
						values.fontSize ? function () { set( 'fontSize', undefined ); } : null
					)
				);
			}

			[
				[ 'padding', __( 'Padding', 'lumena-blocks' ) ],
				[ 'margin', __( 'Margin', 'lumena-blocks' ) ],
			].forEach( function ( pair ) {
				var key = pair[ 0 ];
				if ( ! f[ key ] || ! BoxControl ) {
					return;
				}
				body.push(
					withHeaderReset(
						key,
						el( BoxControl, {
							label: pair[ 1 ],
							values: values[ key ] || {},
							sides: Array.isArray( f[ key ] ) ? f[ key ] : undefined,
							units: units,
							allowReset: false,
							inputProps: { min: key === 'margin' ? undefined : 0 },
							onChange: function ( v ) {
								set( key, v );
							},
							__next40pxDefaultSize: true,
						} ),
						! isEmpty( values[ key ] ) ? function () { set( key, undefined ); } : null
					)
				);
			} );

			if ( f.blockGap && UnitControl ) {
				body.push(
					el(
						'div',
						{ key: 'gap', style: { marginBottom: '16px' } },
						fieldHeader( __( 'Block spacing', 'lumena-blocks' ), values.blockGap ? function () { set( 'blockGap', undefined ); } : null ),
						el( UnitControl, {
							label: __( 'Block spacing', 'lumena-blocks' ),
							hideLabelFromVision: true,
							value: values.blockGap || '',
							units: units,
							min: 0,
							onChange: function ( v ) {
								set( 'blockGap', v && parseFloat( v ) === parseFloat( v ) ? v : undefined );
							},
							__next40pxDefaultSize: true,
						} )
					)
				);
			}
		}

		return el(
			be.InspectorControls,
			{ group: 'styles' },
			el(
				c.PanelBody,
				{ title: __( 'Responsive', 'lumena-blocks' ), initialOpen: ! isEmpty( stored ) },
				deviceButtons,
				body
			)
		);
	}

	var withResponsivePanel = wp.compose.createHigherOrderComponent( function ( BlockEdit ) {
		return function ( props ) {
			if ( ! props.isSelected || ! supports( props.name ) ) {
				return el( BlockEdit, props );
			}
			return el( Fragment, null, el( BlockEdit, props ), el( ResponsivePanel, props ) );
		};
	}, 'withLumenaResponsivePanel' );

	wp.hooks.addFilter( 'editor.BlockEdit', 'lumena-blocks/responsive/panel', withResponsivePanel );

	/* -------------------------------------------------------------------------
	 * Canvas: the CSS of the block, in the document of the editor canvas.
	 * ---------------------------------------------------------------------- */

	function canvasDocument( clientId ) {
		var frames = document.querySelectorAll( 'iframe' );
		for ( var i = 0; i < frames.length; i++ ) {
			try {
				var doc = frames[ i ].contentDocument;
				if ( doc && doc.getElementById( 'block-' + clientId ) ) {
					return doc;
				}
			} catch ( e ) {}
		}
		return document.getElementById( 'block-' + clientId ) ? document : null;
	}

	function ResponsiveStyle( props ) {
		var css = props.css;
		var clientId = props.clientId;
		var device = helpers.useDevice()[ 0 ];
		useEffect(
			function () {
				var style = null;
				var frame = 0;
				var tries = 0;
				function attach() {
					var doc = canvasDocument( clientId );
					if ( ! doc ) {
						if ( tries++ < 20 ) {
							frame = window.requestAnimationFrame( attach );
						}
						return;
					}
					style = doc.createElement( 'style' );
					style.id = 'lumena-responsive-' + clientId;
					style.textContent = css;
					doc.head.appendChild( style );
				}
				attach();
				return function () {
					window.cancelAnimationFrame( frame );
					if ( style && style.parentNode ) {
						style.parentNode.removeChild( style );
					}
				};
			},
			[ css, clientId, device ]
		);
		return el( props.BlockListBlock, props.blockProps );
	}

	var withResponsiveStyle = wp.compose.createHigherOrderComponent( function ( BlockListBlock ) {
		return function ( props ) {
			var value = props.attributes && props.attributes.lumenaResponsive;
			var css = value ? blockCss( props.clientId, props.name, props.attributes ) : '';
			if ( ! css ) {
				return el( BlockListBlock, props );
			}
			return el( ResponsiveStyle, { BlockListBlock: BlockListBlock, blockProps: props, css: css, clientId: props.clientId } );
		};
	}, 'withLumenaResponsiveStyle' );

	wp.hooks.addFilter( 'editor.BlockListBlock', 'lumena-blocks/responsive/canvas', withResponsiveStyle );
} )( window.wp );
