( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	var registerBlockType = wp.blocks.registerBlockType;
	var createBlock = wp.blocks.createBlock;
	var be = wp.blockEditor;
	var c = wp.components;
	var useSelect = wp.data.useSelect;
	var useDispatch = wp.data.useDispatch;

	var UnitControl = c.UnitControl || c.__experimentalUnitControl;

	var metadata = {
		name: 'lumena/slider',
	};

	var EASINGS = {
		ease: 'ease',
		linear: 'linear',
		'ease-in-out': 'ease-in-out',
		smooth: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
		bounce: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
	};

	var RATIO_PATTERN = /^\s*\d+(\.\d+)?\s*(\/\s*\d+(\.\d+)?\s*)?$/;

	/** Returns a valid CSS aspect-ratio value ("16/9", "1.5") or ''. */
	function ratioValue( value, custom ) {
		var v = value === 'custom' ? custom : value;
		return v && RATIO_PATTERN.test( v ) ? v.replace( /\s+/g, '' ) : '';
	}

	/**
	 * Height settings as a class suffix and custom properties. Everything is
	 * left undefined in the default "auto" mode without per-device values, so
	 * the saved markup of existing blocks stays identical. The minimum height
	 * applies to both auto modes ("tallest slide" and "each slide").
	 */
	function heightProps( a ) {
		var mode = a.heightMode || 'auto';
		var isAuto = mode === 'auto' || mode === 'slide';
		var ratio = mode === 'ratio' ? ratioValue( a.aspectRatio, a.aspectRatioCustom ) || '16/9' : '';
		var tabletRatio = mode === 'ratio' ? ratioValue( a.tabletAspectRatio, '' ) : '';
		var mobileRatio = mode === 'ratio' ? ratioValue( a.mobileAspectRatio, '' ) : '';
		return {
			className: mode === 'auto' ? '' : ' is-height-' + mode,
			style: {
				'--lumena-min-height-tablet': isAuto && a.tabletMinHeight ? a.tabletMinHeight : undefined,
				'--lumena-min-height-mobile': isAuto && a.mobileMinHeight ? a.mobileMinHeight : undefined,
				'--lumena-ratio': ratio || undefined,
				'--lumena-ratio-mobile': mobileRatio || undefined,
				'--lumena-ratio-tablet': tabletRatio || undefined,
				'--lumena-screen-offset': mode === 'screen' && a.screenOffset ? a.screenOffset : undefined,
				'--lumena-screen-offset-tablet': mode === 'screen' && a.tabletScreenOffset ? a.tabletScreenOffset : undefined,
				'--lumena-screen-offset-mobile': mode === 'screen' && a.mobileScreenOffset ? a.mobileScreenOffset : undefined,
			},
		};
	}

	/* -------------------------------------------------------------------------
	 * Navigation (arrows + dots) placement. Same logic as view.js.
	 * ---------------------------------------------------------------------- */

	/**
	 * Navigation settings. Arrows outside the slides: when not set, carousels
	 * have them outside and sliders inside.
	 */
	function navSettings( a ) {
		return {
			aH: a.arrowsH || 'apart',
			aV: a.arrowsV || 'center',
			aOut: a.arrowsOutside === undefined ? a.mode === 'carousel' : !! a.arrowsOutside,
			dH: a.dotsH || 'center',
			dV: a.dotsV || 'bottom',
		};
	}

	function navPlan( s, o ) {
		var list = [];
		var map = {};
		function arrowsWhere() {
			if ( ! s.aOut ) {
				return 'inside';
			}
			if ( s.aH === 'apart' || ( s.aV === 'center' && s.aH !== 'center' ) ) {
				return 'gutter';
			}
			if ( s.aV === 'top' ) {
				return 'before';
			}
			if ( s.aV === 'bottom' ) {
				return 'after';
			}
			return 'inside';
		}
		var grouped = o.arrows && o.dots && s.aH !== 'apart' && s.aH === s.dH && s.aV === s.dV;
		var aw = arrowsWhere();
		var dw = grouped ? aw : o.carousel ? ( s.dV === 'top' ? 'before' : 'after' ) : 'inside';
		function put( where, h, v, item ) {
			var key = where + '|' + h + '|' + v;
			if ( ! map[ key ] ) {
				map[ key ] = { where: where, h: h, v: v, items: [] };
				list.push( map[ key ] );
			}
			map[ key ].items.push( item );
		}
		if ( o.arrows ) {
			put( aw, s.aH === 'apart' ? 'left' : s.aH, s.aV, 'prev' );
		}
		if ( o.dots ) {
			put( dw, s.dH, s.dV, 'dots' );
		}
		if ( o.arrows ) {
			put( aw, s.aH === 'apart' ? 'right' : s.aH, s.aV, 'next' );
		}
		return { containers: list, grouped: grouped };
	}

	/* -------------------------------------------------------------------------
	 * Small UI helpers.
	 * ---------------------------------------------------------------------- */

	var ToggleGroup = c.ToggleGroupControl || c.__experimentalToggleGroupControl;
	var ToggleGroupOption = c.ToggleGroupControlOption || c.__experimentalToggleGroupControlOption;

	/** Segmented control (falls back to a select). */
	function segmented( label, value, options, onChange ) {
		if ( ToggleGroup && ToggleGroupOption ) {
			return el(
				ToggleGroup,
				{
					label: label,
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

	var MODE_ICONS = {
		slider: el(
			'svg',
			{ width: 56, height: 36, viewBox: '0 0 56 36', 'aria-hidden': 'true' },
			el( 'rect', { x: 4, y: 3, width: 48, height: 24, rx: 3, fill: 'currentColor', opacity: 0.85 } ),
			el( 'circle', { cx: 22, cy: 32, r: 2, fill: 'currentColor' } ),
			el( 'circle', { cx: 28, cy: 32, r: 2, fill: 'currentColor', opacity: 0.4 } ),
			el( 'circle', { cx: 34, cy: 32, r: 2, fill: 'currentColor', opacity: 0.4 } )
		),
		carousel: el(
			'svg',
			{ width: 56, height: 36, viewBox: '0 0 56 36', 'aria-hidden': 'true' },
			el( 'rect', { x: 2, y: 6, width: 15, height: 20, rx: 2, fill: 'currentColor', opacity: 0.85 } ),
			el( 'rect', { x: 20.5, y: 6, width: 15, height: 20, rx: 2, fill: 'currentColor', opacity: 0.85 } ),
			el( 'rect', { x: 39, y: 6, width: 15, height: 20, rx: 2, fill: 'currentColor', opacity: 0.85 } ),
			el( 'circle', { cx: 25, cy: 32, r: 2, fill: 'currentColor' } ),
			el( 'circle', { cx: 31, cy: 32, r: 2, fill: 'currentColor', opacity: 0.4 } )
		),
	};

	/* -------------------------------------------------------------------------
	 * Transition preview: a small slider in the sidebar that keeps replaying
	 * the selected effect, duration, easing and content entrance, using the
	 * same classes and stylesheet as the frontend.
	 * ---------------------------------------------------------------------- */

	var PREVIEW_COLORS = [ '#1e3a8a', '#047857', '#b45309' ];

	function TransitionPreview( p ) {
		var a = p.attributes;
		var effect = a.mode === 'carousel' ? 'slide' : a.effect || 'slide';
		var speed = a.speed || 500;
		var hasContent = a.contentAnimation && a.contentAnimation !== 'none';
		var state = useState( { index: 0, leaving: -1 } );
		var current = state[ 0 ];
		var setCurrent = state[ 1 ];

		useEffect(
			function () {
				setCurrent( { index: 0, leaving: -1 } );
				var leaveTimer = null;
				var pause = speed + 1300 + ( hasContent ? ( a.contentAnimDuration || 700 ) : 0 );
				var timer = window.setInterval( function () {
					setCurrent( function ( c0 ) {
						return { index: ( c0.index + 1 ) % 3, leaving: c0.index };
					} );
					window.clearTimeout( leaveTimer );
					leaveTimer = window.setTimeout( function () {
						setCurrent( function ( c0 ) {
							return { index: c0.index, leaving: -1 };
						} );
					}, speed + 50 );
				}, pause );
				return function () {
					window.clearInterval( timer );
					window.clearTimeout( leaveTimer );
				};
			},
			[ effect, speed, a.easing, a.contentAnimation, a.contentAnimDuration, a.contentAnimStagger ]
		);

		var className =
			'lumena-slider lumena-transition-preview is-ready is-effect-' +
			effect +
			( hasContent ? ' has-content-anim has-content-anim-' + a.contentAnimation : '' );

		return el(
			'div',
			{ className: 'lumena-transition-preview-wrap' },
			el(
				'style',
				null,
				'.lumena-transition-preview{margin:0 0 16px;border-radius:4px;overflow:hidden}' +
					'.lumena-transition-preview .lumena-slide{min-height:96px;padding:14px 16px;color:#fff;justify-content:center}' +
					'.lumena-transition-preview .lumena-tp-title{font-size:13px;font-weight:600;line-height:1.3}' +
					'.lumena-transition-preview .lumena-tp-line{height:6px;margin-top:8px;border-radius:3px;background:rgba(255,255,255,.7);width:70%}' +
					'.lumena-transition-preview .lumena-tp-line.is-short{width:45%}'
			),
			el(
				'div',
				{
					className: className,
					'data-direction': 'next',
					'aria-hidden': 'true',
					style: {
						'--lumena-speed': speed + 'ms',
						'--lumena-easing': EASINGS[ a.easing ] || 'ease',
						'--lumena-anim-duration': ( a.contentAnimDuration || 700 ) + 'ms',
						'--lumena-anim-stagger': ( a.contentAnimStagger === undefined ? 100 : a.contentAnimStagger ) + 'ms',
					},
				},
				el(
					'div',
					{ className: 'lumena-slider__viewport' },
					el(
						'div',
						{
							className: 'lumena-slider__track',
							style: effect === 'slide' ? { transform: 'translateX(' + -current.index * 100 + '%)' } : undefined,
						},
						[ 0, 1, 2 ].map( function ( i ) {
							return el(
								'div',
								{
									key: i,
									className:
										'lumena-slide' +
										( i === current.index ? ' is-active' : '' ) +
										( i === current.leaving ? ' is-leaving' : '' ),
									style: { background: PREVIEW_COLORS[ i ] },
								},
								el(
									'div',
									{ className: 'lumena-slide__inner' },
									el( 'div', { className: 'lumena-anim-item lumena-tp-title', style: { '--lumena-i': 0 } }, 'Slide ' + ( i + 1 ) ),
									el( 'div', { className: 'lumena-anim-item lumena-tp-line', style: { '--lumena-i': 1 } } ),
									el( 'div', { className: 'lumena-anim-item lumena-tp-line is-short', style: { '--lumena-i': 2 } } )
								)
							);
						} )
					)
				)
			)
		);
	}

	/** Arrow / dot size and opacity custom properties (only when changed). */
	function navSizeVars( a ) {
		return {
			'--lumena-arrow-size': a.arrowsSize ? a.arrowsSize + 'px' : undefined,
			'--lumena-arrow-opacity': a.arrowsOpacity !== undefined && a.arrowsOpacity < 100 ? String( a.arrowsOpacity / 100 ) : undefined,
			'--lumena-dot-size': a.dotsSize ? a.dotsSize + 'px' : undefined,
			'--lumena-dot-opacity': a.dotsOpacity !== undefined && a.dotsOpacity < 100 ? String( a.dotsOpacity / 100 ) : undefined,
		};
	}

	/** Controls color custom properties, as written by save(). */
	function controlColorVars( a ) {
		return {
			'--lumena-arrow-bg': a.arrowBg || undefined,
			'--lumena-arrow-color': a.arrowColor || undefined,
			'--lumena-arrow-hover-bg': a.arrowHoverBg || undefined,
			'--lumena-arrow-hover-color': a.arrowHoverColor || undefined,
			'--lumena-dot-color': a.dotColor || undefined,
			'--lumena-dot-active-color': a.dotActiveColor || undefined,
			'--lumena-arrow-bg-dark': a.arrowBgDark || undefined,
			'--lumena-arrow-color-dark': a.arrowColorDark || undefined,
			'--lumena-arrow-hover-bg-dark': a.arrowHoverBgDark || undefined,
			'--lumena-arrow-hover-color-dark': a.arrowHoverColorDark || undefined,
			'--lumena-dot-color-dark': a.dotColorDark || undefined,
			'--lumena-dot-active-color-dark': a.dotActiveColorDark || undefined,
		};
	}

	/**
	 * Custom maximum width. Ignored when the block uses the native wide/full
	 * alignment, which always wins (it is also set from the block toolbar).
	 */
	function customWidthOf( a ) {
		if ( a.align === 'wide' || a.align === 'full' ) {
			return '';
		}
		return a.customWidth || '';
	}

	var HEIGHT_UNITS = [
		{ value: 'px', label: 'px', default: 400 },
		{ value: 'vh', label: 'vh', default: 60 },
		{ value: 'svh', label: 'svh', default: 60 },
		{ value: 'rem', label: 'rem', default: 25 },
	];
	var OFFSET_UNITS = [
		{ value: 'px', label: 'px', default: 80 },
		{ value: 'rem', label: 'rem', default: 5 },
		{ value: 'svh', label: 'svh', default: 10 },
	];
	var RATIO_OPTIONS = [
		{ label: '16:9', value: '16/9' },
		{ label: '21:9', value: '21/9' },
		{ label: '3:2', value: '3/2' },
		{ label: '4:3', value: '4/3' },
		{ label: '1:1', value: '1/1' },
		{ label: '4:5', value: '4/5' },
		{ label: '9:16', value: '9/16' },
	];

	var ResponsiveField = window.lumenaSlider.ResponsiveField;

	function Edit( props ) {
		var attributes = props.attributes;
		var setAttributes = props.setAttributes;
		var clientId = props.clientId;

		var activeState = useState( 0 );
		var active = activeState[ 0 ];
		var setActive = activeState[ 1 ];

		var data = useSelect(
			function ( select ) {
				var store = select( be.store );
				var order = store.getBlockOrder( clientId );
				var selected = store.getSelectedBlockClientId();
				var selectedIndex = -1;
				if ( selected ) {
					var chain = [ selected ].concat( store.getBlockParents( selected ) );
					for ( var i = 0; i < order.length; i++ ) {
						if ( chain.indexOf( order[ i ] ) !== -1 ) {
							selectedIndex = i;
							break;
						}
					}
				}
				return {
					slides: store.getBlocks( clientId ),
					selectedIndex: selectedIndex,
				};
			},
			[ clientId ]
		);

		var slides = data.slides;
		var count = slides.length;

		var dispatch = useDispatch( be.store );

		// When a block inside a slide gets selected, show that slide.
		useEffect(
			function () {
				if ( data.selectedIndex >= 0 && data.selectedIndex !== active ) {
					setActive( data.selectedIndex );
				}
			},
			[ data.selectedIndex ]
		);

		// Keep the active index in range when slides change.
		useEffect(
			function () {
				if ( count > 0 && active > count - 1 ) {
					setActive( count - 1 );
				}
			},
			[ count ]
		);

		function goTo( index ) {
			if ( ! count ) {
				return;
			}
			var i = ( index + count ) % count;
			setActive( i );
			dispatch.selectBlock( slides[ i ].clientId );
		}

		function addSlide() {
			var block = createBlock( 'lumena/slide' );
			dispatch.insertBlock( block, active + 1, clientId );
			setActive( active + 1 );
		}

		function duplicateSlide() {
			if ( slides[ active ] ) {
				dispatch.duplicateBlocks( [ slides[ active ].clientId ] );
			}
		}

		function removeSlide() {
			if ( count <= 1 || ! slides[ active ] ) {
				return;
			}
			dispatch.removeBlock( slides[ active ].clientId, false );
			setActive( Math.max( 0, active - 1 ) );
		}

		function moveSlide( dir ) {
			var target = active + dir;
			if ( target < 0 || target >= count ) {
				return;
			}
			dispatch.moveBlockToPosition( slides[ active ].clientId, clientId, clientId, target );
			setActive( target );
		}

		var customWidth = customWidthOf( attributes );

		// Choosing wide/full from the toolbar drops a stale custom width.
		useEffect(
			function () {
				if ( ( attributes.align === 'wide' || attributes.align === 'full' ) && attributes.customWidth ) {
					setAttributes( { customWidth: '' } );
				}
			},
			[ attributes.align ]
		);

		var height = heightProps( attributes );
		var activeIsDark = !! ( slides[ active ] && slides[ active ].attributes.isDark );
		var navCfg = navSettings( attributes );
		var plan = navPlan( navCfg, {
			arrows: attributes.showArrows && count > 1,
			dots: attributes.showDots && count > 1,
			carousel: attributes.mode === 'carousel',
		} );
		var hasGutters = plan.containers.some( function ( p0 ) {
			return p0.where === 'gutter';
		} );

		var blockProps = be.useBlockProps( {
			className:
				'lumena-slider is-editor' +
				( customWidth ? ' has-custom-width' : '' ) +
				height.className +
				( attributes.dotStyle === 'pills' ? ' has-dots-pills' : '' ) +
				( activeIsDark ? ' is-dark' : '' ) +
				( hasGutters ? ' has-nav-gutters' : '' ),
			style: Object.assign(
				{
					'--lumena-min-height': attributes.minHeight || undefined,
					maxWidth: customWidth || undefined,
				},
				height.style,
				controlColorVars( attributes ),
				navSizeVars( attributes )
			),
		} );

		// Preview of the frontend controls: same markup, classes and colors as
		// view.js builds, so the editor shows what visitors will see.
		var showArrowsPreview = attributes.showArrows && count > 1;
		var showDotsPreview = attributes.showDots && count > 1;
		var previewPrev =
			showArrowsPreview &&
			el(
				'button',
				{
					type: 'button',
					className: 'lumena-slider__arrow lumena-slider__arrow--prev',
					'aria-label': __( 'Previous slide', 'lumena-slider' ),
					onClick: function () {
						goTo( active - 1 );
					},
				},
				el( 'svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, el( 'path', { d: 'M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z' } ) )
			);
		var previewNext =
			showArrowsPreview &&
			el(
				'button',
				{
					type: 'button',
					className: 'lumena-slider__arrow lumena-slider__arrow--next',
					'aria-label': __( 'Next slide', 'lumena-slider' ),
					onClick: function () {
						goTo( active + 1 );
					},
				},
				el( 'svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, el( 'path', { d: 'M8.6 5.4 10 4l8 8-8 8-1.4-1.4 6.6-6.6z' } ) )
			);
		var previewDots =
			showDotsPreview &&
			el(
				'div',
				{ className: 'lumena-slider__dots' },
				slides.map( function ( slide, i ) {
					return el( 'button', {
						key: slide.clientId,
						type: 'button',
						className: 'lumena-slider__dot' + ( i === active ? ' is-active' : '' ),
						'aria-label': sprintf( __( 'Go to slide %d', 'lumena-slider' ), i + 1 ),
						onClick: function () {
							goTo( i );
						},
					} );
				} )
			);
		function navBoxes( where ) {
			return plan.containers
				.filter( function ( p0 ) {
					return where === 'outside-end' ? p0.where === 'after' || p0.where === 'gutter' : p0.where === where;
				} )
				.map( function ( p0 ) {
					return el(
						'div',
						{
							key: p0.where + p0.h + p0.v,
							className: 'lumena-slider__nav is-' + p0.where + ' is-h-' + p0.h + ' is-v-' + p0.v,
						},
						p0.items.map( function ( item ) {
							var node = item === 'prev' ? previewPrev : item === 'next' ? previewNext : previewDots;
							return node ? el( Fragment, { key: item }, node ) : null;
						} )
					);
				} );
		}

		var innerBlocksProps = be.useInnerBlocksProps(
			{ className: 'lumena-slider__track' },
			{
				allowedBlocks: [ 'lumena/slide' ],
				template: [ [ 'lumena/slide' ], [ 'lumena/slide' ] ],
				renderAppender: false,
				orientation: 'horizontal',
			}
		);

		// Only the active slide is visible in the editor.
		var hideCss =
			'#block-' + clientId + ' > .lumena-slider__viewport > .lumena-slider__track > .lumena-slide:not(:nth-child(' +
			( active + 1 ) +
			')){display:none !important;}';

		var tabs = slides.map( function ( slide, i ) {
			var label = String( i + 1 );
			return el(
				'button',
				{
					key: slide.clientId,
					type: 'button',
					className: 'lumena-editor-nav__tab' + ( i === active ? ' is-active' : '' ),
					onClick: function () {
						goTo( i );
					},
					title: sprintf( __( 'Slide %d', 'lumena-slider' ), i + 1 ),
				},
				label
			);
		} );

		function navIcon( d ) {
			return el( 'svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, el( 'path', { d: d } ) );
		}

		// Floating toolbar below the slider: previous/next, one button per
		// slide, add slide and (in carousel mode) the slides per view.
		var nav = el(
			'div',
			{ className: 'lumena-editor-nav', role: 'toolbar', 'aria-label': __( 'Slides', 'lumena-slider' ) },
			el(
				'button',
				{
					type: 'button',
					className: 'lumena-editor-nav__btn',
					'aria-label': __( 'Previous slide', 'lumena-slider' ),
					title: __( 'Previous slide', 'lumena-slider' ),
					disabled: count < 2,
					onClick: function () {
						goTo( active - 1 );
					},
				},
				navIcon( 'M14.6 7 9.6 12l5 5-1.1 1.1L7.4 12l6.1-6.1z' )
			),
			el( 'div', { className: 'lumena-editor-nav__tabs' }, tabs ),
			el(
				'button',
				{
					type: 'button',
					className: 'lumena-editor-nav__btn',
					'aria-label': __( 'Next slide', 'lumena-slider' ),
					title: __( 'Next slide', 'lumena-slider' ),
					disabled: count < 2,
					onClick: function () {
						goTo( active + 1 );
					},
				},
				navIcon( 'M9.4 7 14.4 12l-5 5 1.1 1.1 6.1-6.1-6.1-6.1z' )
			),
			el( 'span', { className: 'lumena-editor-nav__sep', 'aria-hidden': 'true' } ),
			el(
				'button',
				{
					type: 'button',
					className: 'lumena-editor-nav__btn is-add',
					'aria-label': __( 'Add slide', 'lumena-slider' ),
					title: __( 'Add slide', 'lumena-slider' ),
					onClick: addSlide,
				},
				navIcon( 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z' )
			),
			attributes.mode === 'carousel' &&
				el(
					'span',
					{
						className: 'lumena-editor-nav__chip',
						title: __( 'Slides per view: desktop / tablet / mobile. The carousel layout is applied on the frontend.', 'lumena-slider' ),
					},
					sprintf(
						__( '%1$d / %2$d / %3$d per view', 'lumena-slider' ),
						attributes.slidesToShow,
						attributes.tabletSlidesToShow,
						attributes.mobileSlidesToShow
					)
				)
		);

		var toolbar = el(
			be.BlockControls,
			{ group: 'other' },
			el(
				c.ToolbarGroup,
				null,
				el( c.ToolbarButton, {
					icon: 'plus',
					label: __( 'Add slide after current', 'lumena-slider' ),
					onClick: addSlide,
				} ),
				el( c.ToolbarButton, {
					icon: 'admin-page',
					label: __( 'Duplicate slide', 'lumena-slider' ),
					onClick: duplicateSlide,
					disabled: ! count,
				} ),
				el( c.ToolbarButton, {
					icon: 'arrow-left-alt',
					label: __( 'Move slide left', 'lumena-slider' ),
					onClick: function () {
						moveSlide( -1 );
					},
					disabled: active === 0,
				} ),
				el( c.ToolbarButton, {
					icon: 'arrow-right-alt',
					label: __( 'Move slide right', 'lumena-slider' ),
					onClick: function () {
						moveSlide( 1 );
					},
					disabled: active >= count - 1,
				} ),
				el( c.ToolbarButton, {
					icon: 'trash',
					label: __( 'Delete current slide', 'lumena-slider' ),
					onClick: removeSlide,
					disabled: count <= 1,
				} )
			)
		);

		var heightMode = attributes.heightMode || 'auto';
		var customRatioInvalid =
			heightMode === 'ratio' &&
			attributes.aspectRatio === 'custom' &&
			!! attributes.aspectRatioCustom &&
			! ratioValue( 'custom', attributes.aspectRatioCustom );

		function unitInput( units ) {
			return function ( value, onChange, placeholder ) {
				if ( ! UnitControl ) {
					return el( c.TextControl, {
						label: '',
						hideLabelFromVision: true,
						value: value,
						placeholder: placeholder,
						onChange: onChange,
						__nextHasNoMarginBottom: true,
					} );
				}
				return el( UnitControl, {
					label: '',
					hideLabelFromVision: true,
					value: value,
					placeholder: placeholder,
					units: units,
					onChange: function ( v ) {
						onChange( v || '' );
					},
					__next40pxDefaultSize: true,
				} );
			};
		}

		function responsive( fieldProps ) {
			return el( ResponsiveField, Object.assign( { attributes: attributes, setAttributes: setAttributes }, fieldProps ) );
		}

		var heightControls = el(
			Fragment,
			null,
			el( c.SelectControl, {
				label: __( 'Height mode', 'lumena-slider' ),
				help: {
					auto: __( 'All slides match the tallest one, with a minimum height per device.', 'lumena-slider' ),
					slide: __( 'The slider takes the height of the slide in view and resizes smoothly when the slide changes. The content below the slider moves.', 'lumena-slider' ),
					ratio: __( 'Height follows the width with a fixed proportion. Slides grow if the content does not fit.', 'lumena-slider' ),
					screen: __( 'Each slide fills the screen height (full-screen hero).', 'lumena-slider' ),
				}[ heightMode ],
				value: heightMode,
				options: [
					{ label: __( 'Auto (tallest slide)', 'lumena-slider' ), value: 'auto' },
					{ label: __( 'Auto (each slide)', 'lumena-slider' ), value: 'slide' },
					{ label: __( 'Aspect ratio', 'lumena-slider' ), value: 'ratio' },
					{ label: __( 'Screen height', 'lumena-slider' ), value: 'screen' },
				],
				onChange: function ( v ) {
					setAttributes( { heightMode: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			el( 'div', { style: { height: '16px' } } ),
			( heightMode === 'auto' || heightMode === 'slide' ) &&
				responsive( {
					label: __( 'Minimum height', 'lumena-slider' ),
					keys: { desktop: 'minHeight', tablet: 'tabletMinHeight', mobile: 'mobileMinHeight' },
					defaults: { desktop: '400px', tablet: '', mobile: '' },
					inherits: true,
					render: unitInput( HEIGHT_UNITS ),
				} ),
			heightMode === 'ratio' &&
				responsive( {
					label: __( 'Aspect ratio', 'lumena-slider' ),
					keys: { desktop: 'aspectRatio', tablet: 'tabletAspectRatio', mobile: 'mobileAspectRatio' },
					defaults: { desktop: '16/9', tablet: '', mobile: '' },
					resetExtra: { desktop: { aspectRatioCustom: '' } },
					inherits: true,
					help: { mobile: __( 'A taller ratio usually works better on phones.', 'lumena-slider' ) },
					render: function ( value, onChange, placeholder, device ) {
						var isDesktop = device === 'desktop';
						var options = isDesktop
							? RATIO_OPTIONS.concat( [ { label: __( 'Custom', 'lumena-slider' ), value: 'custom' } ] )
							: [ { label: __( 'Same as larger screen', 'lumena-slider' ), value: '' } ].concat( RATIO_OPTIONS );
						return el(
							Fragment,
							null,
							el( c.SelectControl, {
								label: '',
								hideLabelFromVision: true,
								value: value,
								options: options,
								onChange: onChange,
								__nextHasNoMarginBottom: true,
								__next40pxDefaultSize: true,
							} ),
							isDesktop &&
								value === 'custom' &&
								el(
									'div',
									{ style: { marginTop: '12px' } },
									el( c.TextControl, {
										label: __( 'Custom ratio (width/height)', 'lumena-slider' ),
										help: customRatioInvalid
											? __( 'Invalid value: use a format like 5/2 or 2.5. Falling back to 16:9.', 'lumena-slider' )
											: __( 'For example 5/2 or 2.5.', 'lumena-slider' ),
										value: attributes.aspectRatioCustom,
										placeholder: '5/2',
										onChange: function ( v ) {
											setAttributes( { aspectRatioCustom: v } );
										},
										__nextHasNoMarginBottom: true,
										__next40pxDefaultSize: true,
									} )
								)
						);
					},
				} ),
			heightMode === 'screen' &&
				responsive( {
					label: __( 'Subtract from screen height', 'lumena-slider' ),
					keys: { desktop: 'screenOffset', tablet: 'tabletScreenOffset', mobile: 'mobileScreenOffset' },
					defaults: { desktop: '', tablet: '', mobile: '' },
					inherits: true,
					placeholder: '0px',
					help: { desktop: __( 'For example the height of a sticky header. Leave empty for the full screen.', 'lumena-slider' ) },
					render: unitInput( OFFSET_UNITS ),
				} )
		);

		var isCarousel = attributes.mode === 'carousel';

		var perViewField =
			isCarousel &&
			responsive( {
				label: __( 'Slides per view', 'lumena-slider' ),
				keys: { desktop: 'slidesToShow', tablet: 'tabletSlidesToShow', mobile: 'mobileSlidesToShow' },
				defaults: { desktop: 3, tablet: 2, mobile: 1 },
				render: function ( value, onChange, placeholder, device ) {
					return el( c.RangeControl, {
						label: '',
						hideLabelFromVision: true,
						value: value,
						min: 1,
						max: { desktop: 8, tablet: 6, mobile: 4 }[ device ],
						onChange: function ( v ) {
							onChange( v || 1 );
						},
						__nextHasNoMarginBottom: true,
					} );
				},
			} );

		var widthValue = customWidth ? 'custom' : attributes.align === 'wide' || attributes.align === 'full' ? attributes.align : 'default';
		var widthHelp = {
			default: __( 'Same width as the page content.', 'lumena-slider' ),
			wide: __( 'Wide width defined by the theme.', 'lumena-slider' ),
			full: __( 'Edge to edge, the whole screen width.', 'lumena-slider' ),
			custom: __( 'Maximum width, centered. On smaller screens the slider shrinks to fit.', 'lumena-slider' ),
		};

		function onWidthChange( v ) {
			if ( v === 'custom' ) {
				setAttributes( { align: undefined, customWidth: attributes.customWidth || '1000px' } );
			} else {
				setAttributes( { align: v === 'default' ? undefined : v, customWidth: '' } );
			}
		}

		var widthControls = el(
			Fragment,
			null,
			el( c.SelectControl, {
				label: __( 'Width', 'lumena-slider' ),
				help: widthHelp[ widthValue ],
				value: widthValue,
				options: [
					{ label: __( 'Default', 'lumena-slider' ), value: 'default' },
					{ label: __( 'Wide', 'lumena-slider' ), value: 'wide' },
					{ label: __( 'Full width', 'lumena-slider' ), value: 'full' },
					{ label: __( 'Custom', 'lumena-slider' ), value: 'custom' },
				],
				onChange: onWidthChange,
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			widthValue === 'custom' &&
				el(
					'div',
					{ style: { marginTop: '12px' } },
					UnitControl
						? el( UnitControl, {
								label: __( 'Custom width', 'lumena-slider' ),
								value: attributes.customWidth,
								units: [
									{ value: 'px', label: 'px', default: 1000 },
									{ value: '%', label: '%', default: 80 },
									{ value: 'vw', label: 'vw', default: 80 },
									{ value: 'rem', label: 'rem', default: 60 },
								],
								onChange: function ( v ) {
									setAttributes( { customWidth: v || '' } );
								},
								__next40pxDefaultSize: true,
						  } )
						: el( c.TextControl, {
								label: __( 'Custom width (e.g. 1000px, 80%)', 'lumena-slider' ),
								value: attributes.customWidth,
								onChange: function ( v ) {
									setAttributes( { customWidth: v } );
								},
						  } )
				),
			el( 'div', { style: { height: '16px' } } )
		);

		/* Mode ---------------------------------------------------------------- */

		function modeOption( value, label ) {
			var selected = ( attributes.mode || 'slider' ) === value;
			return el(
				c.Button,
				{
					className: 'lumena-mode-option' + ( selected ? ' is-selected' : '' ),
					'aria-pressed': selected,
					onClick: function () {
						setAttributes( { mode: value } );
					},
					style: {
						flex: '1 1 0',
						height: 'auto',
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: '6px',
						padding: '12px 8px',
						borderRadius: '4px',
						boxShadow: selected ? 'inset 0 0 0 2px var(--wp-admin-theme-color, #3858e9)' : 'inset 0 0 0 1px #ddd',
						color: selected ? 'var(--wp-admin-theme-color, #3858e9)' : '#1e1e1e',
						background: selected ? 'rgba(56, 88, 233, 0.06)' : '#fff',
					},
				},
				MODE_ICONS[ value ],
				el( 'span', { style: { fontSize: '12px', fontWeight: 500 } }, label )
			);
		}

		var modePanel = el(
			c.PanelBody,
			{ title: __( 'Mode', 'lumena-slider' ), initialOpen: true },
			el(
				'div',
				{ role: 'group', 'aria-label': __( 'Mode', 'lumena-slider' ), style: { display: 'flex', gap: '8px' } },
				modeOption( 'slider', __( 'Slider', 'lumena-slider' ) ),
				modeOption( 'carousel', __( 'Carousel', 'lumena-slider' ) )
			),
			el(
				'p',
				{ className: 'components-base-control__help', style: { margin: '8px 0 0' } },
				isCarousel
					? __( 'Several slides at once. The editor shows one slide at a time; the carousel layout is applied on the frontend.', 'lumena-slider' )
					: __( 'One slide at a time.', 'lumena-slider' )
			),
			isCarousel && gap(),
			perViewField,
			isCarousel &&
				el( c.RangeControl, {
					label: __( 'Slides to scroll', 'lumena-slider' ),
					help: __( 'How many slides move with each step.', 'lumena-slider' ),
					value: attributes.slidesToScroll,
					min: 1,
					max: 8,
					onChange: function ( v ) {
						setAttributes( { slidesToScroll: v || 1 } );
					},
					__nextHasNoMarginBottom: true,
				} ),
			isCarousel && gap(),
			isCarousel &&
				el( c.RangeControl, {
					label: __( 'Gap between slides (px)', 'lumena-slider' ),
					value: attributes.gap,
					min: 0,
					max: 100,
					onChange: function ( v ) {
						setAttributes( { gap: v === undefined ? 20 : v } );
					},
					__nextHasNoMarginBottom: true,
				} )
		);

		/* Layout -------------------------------------------------------------- */

		var layoutPanel = el(
			c.PanelBody,
			{ title: __( 'Layout', 'lumena-slider' ), initialOpen: true },
			widthControls,
			heightControls,
			el( 'div', { style: { height: '16px' } } ),
			el( c.ToggleControl, {
				label: __( 'Load images when needed', 'lumena-slider' ),
				help: __( 'The images of the other slides load shortly before they are shown, not all with the page. Best with many slides.', 'lumena-slider' ),
				checked: attributes.lazyImages !== false,
				onChange: function ( v ) {
					setAttributes( { lazyImages: v } );
				},
				__nextHasNoMarginBottom: true,
			} )
		);

		/* Transitions ---------------------------------------------------------- */

		var transitionsPanel = el(
			c.PanelBody,
			{ title: __( 'Transitions', 'lumena-slider' ), initialOpen: false },
			el( TransitionPreview, { attributes: attributes } ),
			el( c.SelectControl, {
				label: __( 'Effect', 'lumena-slider' ),
				help: isCarousel ? __( 'Carousel mode always uses the slide effect.', 'lumena-slider' ) : undefined,
				disabled: isCarousel,
				value: attributes.effect,
				options: [
					{ label: __( 'Slide', 'lumena-slider' ), value: 'slide' },
					{ label: __( 'Fade', 'lumena-slider' ), value: 'fade' },
					{ label: __( 'Zoom in', 'lumena-slider' ), value: 'zoom-in' },
					{ label: __( 'Zoom out', 'lumena-slider' ), value: 'zoom-out' },
					{ label: __( 'Vertical slide', 'lumena-slider' ), value: 'slide-vertical' },
					{ label: __( 'Cover (new slide slides over)', 'lumena-slider' ), value: 'cover' },
					{ label: __( 'Reveal (current slide slides away)', 'lumena-slider' ), value: 'reveal' },
					{ label: __( 'Wipe', 'lumena-slider' ), value: 'wipe' },
					{ label: __( 'Flip (3D)', 'lumena-slider' ), value: 'flip' },
				],
				onChange: function ( v ) {
					setAttributes( { effect: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			gap(),
			el( c.RangeControl, {
				label: __( 'Duration (ms)', 'lumena-slider' ),
				value: attributes.speed,
				min: 100,
				max: 2000,
				step: 50,
				onChange: function ( v ) {
					setAttributes( { speed: v || 500 } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			gap(),
			el( c.SelectControl, {
				label: __( 'Easing', 'lumena-slider' ),
				value: attributes.easing || 'ease',
				options: [
					{ label: __( 'Ease', 'lumena-slider' ), value: 'ease' },
					{ label: __( 'Linear', 'lumena-slider' ), value: 'linear' },
					{ label: __( 'Ease in-out', 'lumena-slider' ), value: 'ease-in-out' },
					{ label: __( 'Smooth', 'lumena-slider' ), value: 'smooth' },
					{ label: __( 'Slight bounce', 'lumena-slider' ), value: 'bounce' },
				],
				onChange: function ( v ) {
					setAttributes( { easing: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			gap(),
			el( c.SelectControl, {
				label: __( 'Content entrance', 'lumena-slider' ),
				help:
					attributes.contentAnimation !== 'none'
						? __( 'The blocks of a slide appear one after the other each time it becomes active. Disabled for visitors who prefer reduced motion.', 'lumena-slider' )
						: undefined,
				value: attributes.contentAnimation || 'none',
				options: [
					{ label: __( 'None', 'lumena-slider' ), value: 'none' },
					{ label: __( 'Fade up', 'lumena-slider' ), value: 'fade-up' },
					{ label: __( 'Fade', 'lumena-slider' ), value: 'fade' },
					{ label: __( 'Zoom', 'lumena-slider' ), value: 'zoom' },
				],
				onChange: function ( v ) {
					setAttributes( { contentAnimation: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			attributes.contentAnimation !== 'none' && gap(),
			attributes.contentAnimation !== 'none' &&
				el( c.RangeControl, {
					label: __( 'Content animation duration (ms)', 'lumena-slider' ),
					value: attributes.contentAnimDuration,
					min: 200,
					max: 2000,
					step: 50,
					onChange: function ( v ) {
						setAttributes( { contentAnimDuration: v || 700 } );
					},
					__nextHasNoMarginBottom: true,
				} ),
			attributes.contentAnimation !== 'none' && gap(),
			attributes.contentAnimation !== 'none' &&
				el( c.RangeControl, {
					label: __( 'Delay between blocks (ms)', 'lumena-slider' ),
					value: attributes.contentAnimStagger,
					min: 0,
					max: 500,
					step: 10,
					onChange: function ( v ) {
						setAttributes( { contentAnimStagger: v === undefined ? 100 : v } );
					},
					__nextHasNoMarginBottom: true,
				} ),
			gap(),
			sectionTitle( __( 'Autoplay & loop', 'lumena-slider' ) ),
			el( c.ToggleControl, {
				label: __( 'Loop', 'lumena-slider' ),
				help:
					isCarousel || attributes.effect === 'slide'
						? __( 'After the last slide comes the first one, moving on in the same direction.', 'lumena-slider' )
						: __( 'After the last slide, go back to the first one.', 'lumena-slider' ),
				checked: attributes.loop,
				onChange: function ( v ) {
					setAttributes( { loop: v } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			gap( 12 ),
			el( c.ToggleControl, {
				label: __( 'Mouse wheel', 'lumena-slider' ),
				help: __( 'The mouse wheel or the touchpad changes slide while the pointer is over the slider. At the first and last slide (without loop) the page scrolls.', 'lumena-slider' ),
				checked: !! attributes.wheel,
				onChange: function ( v ) {
					setAttributes( { wheel: v } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			gap( 12 ),
			el( c.ToggleControl, {
				label: __( 'Autoplay', 'lumena-slider' ),
				checked: attributes.autoplay,
				onChange: function ( v ) {
					setAttributes( { autoplay: v } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			attributes.autoplay && gap( 12 ),
			attributes.autoplay &&
				el( c.RangeControl, {
					label: __( 'Interval (ms)', 'lumena-slider' ),
					value: attributes.interval,
					min: 1000,
					max: 20000,
					step: 500,
					onChange: function ( v ) {
						setAttributes( { interval: v } );
					},
					__nextHasNoMarginBottom: true,
				} ),
			attributes.autoplay && gap( 12 ),
			attributes.autoplay &&
				el( c.ToggleControl, {
					label: __( 'Pause on hover', 'lumena-slider' ),
					checked: attributes.pauseOnHover,
					onChange: function ( v ) {
						setAttributes( { pauseOnHover: v } );
					},
					__nextHasNoMarginBottom: true,
				} )
		);

		/* Arrows & dots -------------------------------------------------------- */

		function setNav( update ) {
			setAttributes( update );
		}

		function colorSettings( items, suffix ) {
			return items.map( function ( item ) {
				var key = item[ 0 ] + suffix;
				return {
					value: attributes[ key ],
					label: item[ 1 ],
					onChange: function ( v ) {
						var update = {};
						update[ key ] = v || '';
						setAttributes( update );
					},
				};
			} );
		}

		function colorGroups( className, items ) {
			return el(
				'div',
				{ className: 'lumena-nav-colors', style: { margin: '16px -16px -16px' } },
				el( be.PanelColorSettings, {
					title: __( 'Colors', 'lumena-slider' ),
					className: className,
					initialOpen: false,
					colorSettings: colorSettings( items, '' ),
				} ),
				el( be.PanelColorSettings, {
					title: __( 'Colors on dark slides', 'lumena-slider' ),
					className: className + '-dark',
					initialOpen: false,
					colorSettings: colorSettings( items, 'Dark' ),
					children: el(
						'p',
						{ className: 'components-base-control__help', style: { gridColumn: '1 / -1', margin: 0 } },
						__( 'Used while a slide with "Dark background" is active. Empty colors fall back to light defaults.', 'lumena-slider' )
					),
				} )
			);
		}

		var groupedNote =
			plan.grouped &&
			el(
				'p',
				{ className: 'components-base-control__help', style: { margin: '12px 0 0' } },
				__( 'Arrows and dots share the same position, so they are grouped together.', 'lumena-slider' )
			);

		var arrowsPanel = el(
			c.PanelBody,
			{ title: __( 'Arrows', 'lumena-slider' ), initialOpen: false },
			el( c.ToggleControl, {
				label: __( 'Show arrows', 'lumena-slider' ),
				checked: attributes.showArrows,
				onChange: function ( v ) {
					setAttributes( { showArrows: v } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			attributes.showArrows &&
				el(
					Fragment,
					null,
					gap(),
					el( c.RangeControl, {
						label: __( 'Size (px)', 'lumena-slider' ),
						value: attributes.arrowsSize || 44,
						min: 24,
						max: 80,
						onChange: function ( v ) {
							setAttributes( { arrowsSize: ! v || v === 44 ? 0 : v } );
						},
						allowReset: true,
						resetFallbackValue: 44,
						__nextHasNoMarginBottom: true,
					} ),
					gap(),
					segmented(
						__( 'Horizontal position', 'lumena-slider' ),
						navCfg.aH,
						[
							{ label: __( 'Left', 'lumena-slider' ), value: 'left' },
							{ label: __( 'Center', 'lumena-slider' ), value: 'center' },
							{ label: __( 'Right', 'lumena-slider' ), value: 'right' },
							{ label: __( 'Apart', 'lumena-slider' ), value: 'apart' },
						],
						function ( v ) {
							setNav( { arrowsH: v } );
						}
					),
					gap(),
					segmented(
						__( 'Vertical position', 'lumena-slider' ),
						navCfg.aV,
						[
							{ label: __( 'Top', 'lumena-slider' ), value: 'top' },
							{ label: __( 'Center', 'lumena-slider' ), value: 'center' },
							{ label: __( 'Bottom', 'lumena-slider' ), value: 'bottom' },
						],
						function ( v ) {
							setNav( { arrowsV: v } );
						}
					),
					gap(),
					el( c.ToggleControl, {
						label: __( 'Outside the slides', 'lumena-slider' ),
						help: __( 'Place the arrows outside the slide content area (beside, above or below).', 'lumena-slider' ),
						checked: navCfg.aOut,
						onChange: function ( v ) {
							setNav( { arrowsOutside: v } );
						},
						__nextHasNoMarginBottom: true,
					} ),
					gap(),
					el( c.RangeControl, {
						label: __( 'Opacity (%)', 'lumena-slider' ),
						value: attributes.arrowsOpacity === undefined ? 100 : attributes.arrowsOpacity,
						min: 10,
						max: 100,
						onChange: function ( v ) {
							setAttributes( { arrowsOpacity: v === undefined ? 100 : v } );
						},
						help: __( 'Arrows become fully opaque on hover.', 'lumena-slider' ),
						__nextHasNoMarginBottom: true,
					} ),
					groupedNote,
					colorGroups( 'lumena-arrows-colors', [
						[ 'arrowBg', __( 'Background', 'lumena-slider' ) ],
						[ 'arrowColor', __( 'Icon', 'lumena-slider' ) ],
						[ 'arrowHoverBg', __( 'Background (hover)', 'lumena-slider' ) ],
						[ 'arrowHoverColor', __( 'Icon (hover)', 'lumena-slider' ) ],
					] )
				)
		);

		var dotsPanel = el(
			c.PanelBody,
			{ title: __( 'Dots', 'lumena-slider' ), initialOpen: false },
			el( c.ToggleControl, {
				label: __( 'Show dots', 'lumena-slider' ),
				checked: attributes.showDots,
				onChange: function ( v ) {
					setAttributes( { showDots: v } );
				},
				__nextHasNoMarginBottom: true,
			} ),
			attributes.showDots &&
				el(
					Fragment,
					null,
					gap(),
					segmented(
						__( 'Style', 'lumena-slider' ),
						attributes.dotStyle || 'dots',
						[
							{ label: __( 'Dots', 'lumena-slider' ), value: 'dots' },
							{ label: __( 'Pills', 'lumena-slider' ), value: 'pills' },
						],
						function ( v ) {
							setAttributes( { dotStyle: v } );
						}
					),
					gap(),
					el( c.RangeControl, {
						label: __( 'Size (px)', 'lumena-slider' ),
						value: attributes.dotsSize || ( attributes.dotStyle === 'pills' ? 10 : 12 ),
						min: 6,
						max: 24,
						onChange: function ( v ) {
							setAttributes( { dotsSize: v || 0 } );
						},
						allowReset: true,
						resetFallbackValue: attributes.dotStyle === 'pills' ? 10 : 12,
						__nextHasNoMarginBottom: true,
					} ),
					gap(),
					segmented(
						__( 'Horizontal position', 'lumena-slider' ),
						navCfg.dH,
						[
							{ label: __( 'Left', 'lumena-slider' ), value: 'left' },
							{ label: __( 'Center', 'lumena-slider' ), value: 'center' },
							{ label: __( 'Right', 'lumena-slider' ), value: 'right' },
						],
						function ( v ) {
							setNav( { dotsH: v } );
						}
					),
					gap(),
					segmented(
						__( 'Vertical position', 'lumena-slider' ),
						navCfg.dV,
						[
							{ label: __( 'Top', 'lumena-slider' ), value: 'top' },
							{ label: __( 'Bottom', 'lumena-slider' ), value: 'bottom' },
						],
						function ( v ) {
							setNav( { dotsV: v } );
						}
					),
					gap(),
					el( c.RangeControl, {
						label: __( 'Opacity (%)', 'lumena-slider' ),
						value: attributes.dotsOpacity === undefined ? 100 : attributes.dotsOpacity,
						min: 10,
						max: 100,
						onChange: function ( v ) {
							setAttributes( { dotsOpacity: v === undefined ? 100 : v } );
						},
						__nextHasNoMarginBottom: true,
					} ),
					groupedNote,
					colorGroups( 'lumena-dots-colors', [
						[ 'dotColor', __( 'Dot', 'lumena-slider' ) ],
						[ 'dotActiveColor', __( 'Active dot', 'lumena-slider' ) ],
					] )
				)
		);

		var inspector = el( be.InspectorControls, null, modePanel, layoutPanel, transitionsPanel, arrowsPanel, dotsPanel );

		return el(
			Fragment,
			null,
			toolbar,
			inspector,
			el(
				'div',
				blockProps,
				el( 'style', null, hideCss ),
				navBoxes( 'before' ),
				el( 'div', { className: 'lumena-slider__viewport' }, el( 'div', innerBlocksProps ), navBoxes( 'inside' ) ),
				navBoxes( 'outside-end' ),
				nav
			)
		);
	}

	function save( props ) {
		var a = props.attributes;
		var isCarousel = a.mode === 'carousel';
		var customWidth = customWidthOf( a );
		var height = heightProps( a );
		// Carousel, custom-width and height props are left undefined when unused
		// so that the saved markup of existing blocks stays identical.
		var blockProps = be.useBlockProps.save( {
			className:
				( isCarousel ? 'lumena-slider is-mode-carousel is-effect-slide' : 'lumena-slider is-effect-' + a.effect ) +
				( customWidth ? ' has-custom-width' : '' ) +
				height.className +
				( a.dotStyle === 'pills' ? ' has-dots-pills' : '' ) +
				( a.contentAnimation && a.contentAnimation !== 'none' ? ' has-content-anim has-content-anim-' + a.contentAnimation : '' ),
			style: {
				maxWidth: customWidth || undefined,
				'--lumena-speed': a.speed + 'ms',
				'--lumena-min-height': a.minHeight || undefined,
				'--lumena-per-view': isCarousel ? String( a.slidesToShow ) : undefined,
				'--lumena-per-view-tablet': isCarousel ? String( a.tabletSlidesToShow ) : undefined,
				'--lumena-per-view-mobile': isCarousel ? String( a.mobileSlidesToShow ) : undefined,
				'--lumena-gap': isCarousel ? a.gap + 'px' : undefined,
				'--lumena-min-height-tablet': height.style[ '--lumena-min-height-tablet' ],
				'--lumena-min-height-mobile': height.style[ '--lumena-min-height-mobile' ],
				'--lumena-ratio': height.style[ '--lumena-ratio' ],
				'--lumena-ratio-mobile': height.style[ '--lumena-ratio-mobile' ],
				'--lumena-screen-offset': height.style[ '--lumena-screen-offset' ],
				'--lumena-screen-offset-tablet': height.style[ '--lumena-screen-offset-tablet' ],
				'--lumena-screen-offset-mobile': height.style[ '--lumena-screen-offset-mobile' ],
				'--lumena-ratio-tablet': height.style[ '--lumena-ratio-tablet' ],
				'--lumena-easing': a.easing && a.easing !== 'ease' && EASINGS[ a.easing ] ? EASINGS[ a.easing ] : undefined,
				'--lumena-arrow-bg': a.arrowBg || undefined,
				'--lumena-arrow-color': a.arrowColor || undefined,
				'--lumena-arrow-hover-bg': a.arrowHoverBg || undefined,
				'--lumena-arrow-hover-color': a.arrowHoverColor || undefined,
				'--lumena-dot-color': a.dotColor || undefined,
				'--lumena-dot-active-color': a.dotActiveColor || undefined,
				'--lumena-arrow-bg-dark': a.arrowBgDark || undefined,
				'--lumena-arrow-color-dark': a.arrowColorDark || undefined,
				'--lumena-arrow-hover-bg-dark': a.arrowHoverBgDark || undefined,
				'--lumena-arrow-hover-color-dark': a.arrowHoverColorDark || undefined,
				'--lumena-dot-color-dark': a.dotColorDark || undefined,
				'--lumena-dot-active-color-dark': a.dotActiveColorDark || undefined,
				'--lumena-arrow-size': navSizeVars( a )[ '--lumena-arrow-size' ],
				'--lumena-arrow-opacity': navSizeVars( a )[ '--lumena-arrow-opacity' ],
				'--lumena-dot-size': navSizeVars( a )[ '--lumena-dot-size' ],
				'--lumena-dot-opacity': navSizeVars( a )[ '--lumena-dot-opacity' ],
				'--lumena-anim-duration':
					a.contentAnimation && a.contentAnimation !== 'none' && a.contentAnimDuration !== 700 ? a.contentAnimDuration + 'ms' : undefined,
				'--lumena-anim-stagger':
					a.contentAnimation && a.contentAnimation !== 'none' && a.contentAnimStagger !== 100 ? a.contentAnimStagger + 'ms' : undefined,
			},
			'data-mode': isCarousel ? 'carousel' : undefined,
			'data-nav': ( function ( n ) {
				return [ n.aH, n.aV, n.aOut ? 1 : 0, n.dH, n.dV ].join( ',' );
			} )( navSettings( a ) ),
			'data-scroll': isCarousel ? a.slidesToScroll : undefined,
			'data-effect': isCarousel ? 'slide' : a.effect,
			'data-speed': a.speed,
			'data-autoplay': a.autoplay ? 'true' : 'false',
			'data-interval': a.interval,
			'data-pause-on-hover': a.pauseOnHover ? 'true' : 'false',
			'data-loop': a.loop ? 'true' : 'false',
			'data-wheel': a.wheel ? 'true' : undefined,
			'data-arrows': a.showArrows ? 'true' : 'false',
			'data-dots': a.showDots ? 'true' : 'false',
		} );
		var innerBlocksProps = be.useInnerBlocksProps.save( { className: 'lumena-slider__track' } );

		return el(
			'div',
			blockProps,
			el( 'div', { className: 'lumena-slider__viewport' }, el( 'div', innerBlocksProps ) )
		);
	}

	registerBlockType( metadata.name, {
		edit: Edit,
		save: save,
	} );
} )( window.wp );
