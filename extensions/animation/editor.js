/**
 * Entrance animation: the "Entrance animation" panel of every block.
 *
 * Adds the lumenaAnimation attribute to the supported blocks and a panel in
 * the block settings, with a preview played on the block in the editor. The
 * attribute is applied on the frontend by inc/animation.php.
 */
( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var __ = wp.i18n.__;
	var c = wp.components;
	var InspectorControls = wp.blockEditor.InspectorControls;
	var useSelect = wp.data.useSelect;
	var helpers = window.lumenaSlider;
	var excluded = ( window.lumenaBlocksExtensions && window.lumenaBlocksExtensions.excluded ) || [];

	var DEFAULTS = { effect: 'none', duration: 700, delay: 0, easing: 'ease', repeat: false, stagger: false, staggerDelay: 100 };

	var EASINGS = {
		ease: 'ease',
		linear: 'linear',
		'ease-in-out': 'ease-in-out',
		smooth: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
		bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
	};

	/** Starting state of each effect (the same values as style.css). */
	var FROM = {
		fade: {},
		'fade-up': { translate: '0 2rem' },
		'fade-down': { translate: '0 -2rem' },
		'fade-from-left': { translate: '-2rem 0' },
		'fade-from-right': { translate: '2rem 0' },
		'zoom-in': { scale: '0.92' },
		'zoom-out': { scale: '1.08' },
	};

	function supports( name ) {
		return excluded.indexOf( name ) === -1;
	}

	wp.hooks.addFilter( 'blocks.registerBlockType', 'lumena-blocks/animation/attribute', function ( settings, name ) {
		if ( ! supports( name ) || ( settings.attributes && settings.attributes.lumenaAnimation ) ) {
			return settings;
		}
		return Object.assign( {}, settings, {
			attributes: Object.assign( {}, settings.attributes, { lumenaAnimation: { type: 'object' } } ),
		} );
	} );

	/* -------------------------------------------------------------------------
	 * Preview: plays the animation on the block in the editor canvas.
	 * ---------------------------------------------------------------------- */

	function blockElement( clientId ) {
		var frame = document.querySelector( 'iframe[name="editor-canvas"]' );
		var docs = frame && frame.contentDocument ? [ frame.contentDocument, document ] : [ document ];
		for ( var i = 0; i < docs.length; i++ ) {
			var found = docs[ i ].querySelector( '[data-block="' + clientId + '"]' );
			if ( found ) {
				return found;
			}
		}
		return null;
	}

	function isBlock( element ) {
		return element.hasAttribute( 'data-block' );
	}

	/**
	 * Inner blocks animated one after the other, as on the frontend: the inner
	 * blocks placed directly in the block or in its inner container. In the
	 * editor they are the elements with data-block, so appenders and the
	 * Cover background are left out.
	 */
	function staggerItems( root ) {
		var items = [];
		Array.prototype.forEach.call( root.children, function ( child ) {
			if ( isBlock( child ) ) {
				items.push( child );
			} else if ( ( child.getAttribute( 'class' ) || '' ).indexOf( '__inner-container' ) !== -1 ) {
				Array.prototype.push.apply( items, Array.prototype.filter.call( child.children, isBlock ) );
			}
		} );
		return items;
	}

	function preview( clientId, s ) {
		var root = blockElement( clientId );
		if ( ! root || ! root.animate || ! FROM[ s.effect ] ) {
			return;
		}
		var targets = s.stagger ? staggerItems( root ) : [ root ];
		targets.forEach( function ( target, i ) {
			if ( target.getAnimations ) {
				target.getAnimations().forEach( function ( animation ) {
					if ( animation.id === 'lumena-animate-preview' ) {
						animation.cancel();
					}
				} );
			}
			var from = Object.assign( { opacity: 0 }, FROM[ s.effect ] );
			var to = { opacity: 1 };
			if ( from.translate ) {
				to.translate = '0 0';
			}
			if ( from.scale ) {
				to.scale = '1';
			}
			var animation = target.animate( [ from, to ], {
				duration: s.duration,
				delay: s.delay + ( s.stagger ? i * s.staggerDelay : 0 ),
				easing: EASINGS[ s.easing ] || 'ease',
				fill: 'backwards',
			} );
			animation.id = 'lumena-animate-preview';
		} );
	}

	/* -------------------------------------------------------------------------
	 * Panel.
	 * ---------------------------------------------------------------------- */

	function AnimationPanel( props ) {
		var saved = props.attributes.lumenaAnimation;
		var s = Object.assign( {}, DEFAULTS, saved || {} );
		var active = !! saved && !! FROM[ s.effect ];
		var hasInnerBlocks = useSelect(
			function ( select ) {
				return select( 'core/block-editor' ).getBlockCount( props.clientId ) > 0;
			},
			[ props.clientId ]
		);

		function update( changes, play ) {
			var next = Object.assign( {}, s, changes );
			if ( ! FROM[ next.effect ] ) {
				props.setAttributes( { lumenaAnimation: undefined } );
				return;
			}
			// Store only the values changed from the default.
			var stored = { effect: next.effect };
			Object.keys( DEFAULTS ).forEach( function ( key ) {
				if ( key !== 'effect' && next[ key ] !== DEFAULTS[ key ] ) {
					stored[ key ] = next[ key ];
				}
			} );
			props.setAttributes( { lumenaAnimation: stored } );
			if ( play ) {
				window.setTimeout( function () {
					preview( props.clientId, next );
				}, 50 );
			}
		}

		function range( label, key, min, max, step, fallback ) {
			return el( c.RangeControl, {
				label: label,
				value: s[ key ],
				min: min,
				max: max,
				step: step,
				onChange: function ( v ) {
					var change = {};
					change[ key ] = v === undefined || v === null ? fallback : v;
					update( change );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} );
		}

		var controls = [
			el( c.SelectControl, {
				key: 'effect',
				label: __( 'Effect', 'lumena-blocks' ),
				help: active
					? __( 'Plays when the block scrolls into view. Disabled for visitors who prefer reduced motion.', 'lumena-blocks' )
					: undefined,
				value: active ? s.effect : 'none',
				options: [
					{ label: __( 'None', 'lumena-blocks' ), value: 'none' },
					{ label: __( 'Fade', 'lumena-blocks' ), value: 'fade' },
					{ label: __( 'Fade up', 'lumena-blocks' ), value: 'fade-up' },
					{ label: __( 'Fade down', 'lumena-blocks' ), value: 'fade-down' },
					{ label: __( 'Fade from left', 'lumena-blocks' ), value: 'fade-from-left' },
					{ label: __( 'Fade from right', 'lumena-blocks' ), value: 'fade-from-right' },
					{ label: __( 'Zoom in', 'lumena-blocks' ), value: 'zoom-in' },
					{ label: __( 'Zoom out', 'lumena-blocks' ), value: 'zoom-out' },
				],
				onChange: function ( v ) {
					update( { effect: v }, true );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
		];

		if ( active ) {
			controls.push(
				helpers.gap( 16 ),
				range( __( 'Duration (ms)', 'lumena-blocks' ), 'duration', 100, 3000, 50, DEFAULTS.duration ),
				helpers.gap( 16 ),
				range( __( 'Delay (ms)', 'lumena-blocks' ), 'delay', 0, 3000, 50, DEFAULTS.delay ),
				helpers.gap( 16 ),
				el( c.SelectControl, {
					label: __( 'Easing', 'lumena-blocks' ),
					value: s.easing,
					options: [
						{ label: __( 'Ease', 'lumena-blocks' ), value: 'ease' },
						{ label: __( 'Linear', 'lumena-blocks' ), value: 'linear' },
						{ label: __( 'Ease in-out', 'lumena-blocks' ), value: 'ease-in-out' },
						{ label: __( 'Smooth', 'lumena-blocks' ), value: 'smooth' },
						{ label: __( 'Slight bounce', 'lumena-blocks' ), value: 'bounce' },
					],
					onChange: function ( v ) {
						update( { easing: v }, true );
					},
					__nextHasNoMarginBottom: true,
					__next40pxDefaultSize: true,
				} )
			);
			if ( hasInnerBlocks || s.stagger ) {
				controls.push(
					helpers.gap( 16 ),
					el( c.ToggleControl, {
						label: __( 'Inner blocks one after the other', 'lumena-blocks' ),
						help: __( 'The blocks inside appear one by one, instead of the whole block at once.', 'lumena-blocks' ),
						checked: s.stagger,
						onChange: function ( v ) {
							update( { stagger: v }, true );
						},
						__nextHasNoMarginBottom: true,
					} )
				);
				if ( s.stagger ) {
					controls.push(
						helpers.gap( 16 ),
						range( __( 'Delay between blocks (ms)', 'lumena-blocks' ), 'staggerDelay', 0, 1000, 10, DEFAULTS.staggerDelay )
					);
				}
			}
			controls.push(
				helpers.gap( 16 ),
				el( c.ToggleControl, {
					label: __( 'Repeat', 'lumena-blocks' ),
					help: __( 'Plays again each time the block comes back into view.', 'lumena-blocks' ),
					checked: s.repeat,
					onChange: function ( v ) {
						update( { repeat: v } );
					},
					__nextHasNoMarginBottom: true,
				} ),
				helpers.gap( 16 ),
				el(
					c.Button,
					{
						variant: 'secondary',
						icon: 'controls-play',
						onClick: function () {
							preview( props.clientId, s );
						},
						__next40pxDefaultSize: true,
					},
					__( 'Preview', 'lumena-blocks' )
				)
			);
		}

		return el(
			InspectorControls,
			null,
			el(
				c.PanelBody,
				{ title: __( 'Entrance animation', 'lumena-blocks' ), initialOpen: active },
				controls.map( function ( control, i ) {
					return el( Fragment, { key: i }, control );
				} )
			)
		);
	}

	var withAnimationPanel = wp.compose.createHigherOrderComponent( function ( BlockEdit ) {
		return function ( props ) {
			if ( ! props.isSelected || ! supports( props.name ) ) {
				return el( BlockEdit, props );
			}
			return el( Fragment, null, el( BlockEdit, props ), el( AnimationPanel, props ) );
		};
	}, 'withLumenaAnimationPanel' );

	wp.hooks.addFilter( 'editor.BlockEdit', 'lumena-blocks/animation/panel', withAnimationPanel );
} )( window.wp );
