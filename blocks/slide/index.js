( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var __ = wp.i18n.__;
	var registerBlockType = wp.blocks.registerBlockType;
	var be = wp.blockEditor;
	var c = wp.components;

	var ALLOWED_MEDIA = [ 'image' ];
	var LinkControl = be.LinkControl || be.__experimentalLinkControl;
	var UnitControl = c.UnitControl || c.__experimentalUnitControl;
	var DEFAULT_FOCAL = { x: 0.5, y: 0.5 };
	var ResponsiveField = window.lumenaSlider.ResponsiveField;
	var segmented = window.lumenaSlider.segmented;
	var gap = window.lumenaSlider.gap;
	var sectionTitle = window.lumenaSlider.sectionTitle;

	/* -------------------------------------------------------------------------
	 * Helpers shared by edit and save.
	 * ---------------------------------------------------------------------- */

	function focalToPosition( fp ) {
		fp = fp || DEFAULT_FOCAL;
		return Math.round( fp.x * 100 ) + '% ' + Math.round( fp.y * 100 ) + '%';
	}

	function bgSizeValue( a ) {
		if ( a.bgSize === 'custom' ) {
			return a.bgSizeCustom || 'auto';
		}
		return a.bgSize && a.bgSize !== 'cover' ? a.bgSize : undefined;
	}

	/**
	 * Tablet/mobile size: emitted whenever set (even "cover"), because it
	 * overrides the value inherited from the larger screen.
	 */
	function bgSizeOverride( size, custom ) {
		if ( ! size ) {
			return undefined;
		}
		return size === 'custom' ? custom || 'auto' : size;
	}

	/**
	 * Background layer: a dedicated element so that zoom and parallax never
	 * affect the slide content. Values are passed as custom properties so the
	 * stylesheet can swap image and focal point on mobile.
	 */
	function backgroundLayer( a, child ) {
		if ( ! a.bgImageUrl ) {
			return null;
		}
		return el( 'div', {
			className: 'lumena-slide__bg',
			'aria-hidden': 'true',
			style: {
				'--lumena-bg-image': 'url(' + a.bgImageUrl + ')',
				'--lumena-bg-image-tablet': a.bgTabletImageUrl ? 'url(' + a.bgTabletImageUrl + ')' : undefined,
				'--lumena-bg-image-mobile': a.bgMobileImageUrl ? 'url(' + a.bgMobileImageUrl + ')' : undefined,
				'--lumena-bg-pos': focalToPosition( a.focalPoint ),
				'--lumena-bg-pos-tablet': a.focalPointTablet ? focalToPosition( a.focalPointTablet ) : undefined,
				'--lumena-bg-pos-mobile': a.focalPointMobile ? focalToPosition( a.focalPointMobile ) : undefined,
				'--lumena-bg-size': bgSizeValue( a ),
				'--lumena-bg-size-tablet': bgSizeOverride( a.bgSizeTablet, a.bgSizeCustomTablet ),
				'--lumena-bg-size-mobile': bgSizeOverride( a.bgSizeMobile, a.bgSizeCustomMobile ),
				'--lumena-bg-area': hasPartialImage( a ) ? a.bgArea || '60%' : undefined,
				'--lumena-bg-area-tablet': hasPartialImage( a ) && a.bgAreaTablet ? a.bgAreaTablet : undefined,
				'--lumena-bg-area-mobile': hasPartialImage( a ) && a.bgAreaMobile ? a.bgAreaMobile : undefined,
				'--lumena-bg-fade': hasPartialImage( a ) && a.bgFade !== undefined && a.bgFade !== 50 ? a.bgFade + '%' : undefined,
				'--lumena-bg-repeat': a.bgRepeat && a.bgRepeat !== 'no-repeat' ? a.bgRepeat : undefined,
				'--lumena-bg-repeat-tablet': a.bgRepeatTablet || undefined,
				'--lumena-bg-repeat-mobile': a.bgRepeatMobile || undefined,
				'--lumena-parallax': [ a.bgScrollEffect, a.bgScrollEffectTablet, a.bgScrollEffectMobile ].indexOf( 'parallax' ) !== -1 ? String( a.bgParallax ) : undefined,
				'--lumena-zoom-duration': [ a.bgZoom, a.bgZoomTablet, a.bgZoomMobile ].some( function ( z ) {
					return z === 'in' || z === 'out';
				} )
					? a.bgZoomDuration + 's'
					: undefined,
			},
		}, child || null );
	}

	/**
	 * Background + overlay. With an image, the overlay lives inside the image
	 * layer so it follows its area, fade, parallax and zoom and never covers
	 * the content area; without an image it covers the slide background.
	 */
	function backgroundWithOverlay( a ) {
		if ( a.bgImageUrl ) {
			return [ el( Fragment, { key: 'bg' }, backgroundLayer( a, overlay( a ) ) ) ];
		}
		return [ el( Fragment, { key: 'ov' }, overlay( a ) ) ];
	}

	function overlay( a ) {
		if ( ! a.overlayOpacity ) {
			return null;
		}
		var style = a.overlayGradient
			? { background: a.overlayGradient, opacity: a.overlayOpacity / 100 }
			: { backgroundColor: a.overlayColor, opacity: a.overlayOpacity / 100 };
		return el( 'span', { className: 'lumena-slide__overlay', 'aria-hidden': 'true', style: style } );
	}

	/** True when the image covers only part of the slide on some device. */
	function hasPartialImage( a ) {
		return [ a.bgLayout, a.bgLayoutTablet, a.bgLayoutMobile ].some( function ( v ) {
			return v && v !== 'full';
		} );
	}

	function classes( a ) {
		var list = [ 'lumena-slide', 'is-valign-' + ( a.verticalAlign || 'center' ) ];
		if ( a.bgImageUrl ) {
			list.push( 'has-bg-image' );
			if ( a.bgLayout && a.bgLayout !== 'full' ) {
				list.push( 'has-bg-layout-' + a.bgLayout );
			}
			if ( a.bgLayoutTablet ) {
				list.push( 'has-bg-layout-tablet-' + a.bgLayoutTablet );
			}
			if ( a.bgLayoutMobile ) {
				list.push( 'has-bg-layout-mobile-' + a.bgLayoutMobile );
			}
			if ( a.bgScrollEffect === 'fixed' ) {
				list.push( 'has-bg-fixed' );
			} else if ( a.bgScrollEffect === 'parallax' ) {
				list.push( 'has-bg-parallax' );
			}
			if ( a.bgZoom === 'in' || a.bgZoom === 'out' ) {
				list.push( 'has-bg-zoom-' + a.bgZoom );
			}
			// Per-device effects: only output when set, empty values inherit.
			[ 'Tablet', 'Mobile' ].forEach( function ( dev ) {
				var device = dev.toLowerCase();
				if ( a[ 'bgScrollEffect' + dev ] ) {
					list.push( 'has-bg-scroll-' + device + '-' + a[ 'bgScrollEffect' + dev ] );
				}
				if ( a[ 'bgZoom' + dev ] ) {
					list.push( 'has-bg-zoom-' + device + '-' + a[ 'bgZoom' + dev ] );
				}
			} );
		}
		if ( a.link ) {
			list.push( 'has-link' );
		}
		if ( a.isDark ) {
			list.push( 'is-dark-slide' );
		}
		return list.join( ' ' );
	}

	/**
	 * Props for the inner content wrapper. With a content width other than
	 * "full", the content is centered with that maximum width while the slide
	 * background stays full width. Nothing extra is output for "full".
	 */
	function innerProps( a ) {
		var widths = {
			content: 'var(--wp--style--global--content-size, 800px)',
			wide: 'var(--wp--style--global--wide-size, 1200px)',
			custom: a.contentWidthCustom || '1180px',
		};
		var width = widths[ a.contentWidth ];
		if ( ! width ) {
			return { className: 'lumena-slide__inner' };
		}
		return {
			className: 'lumena-slide__inner has-content-width',
			style: { '--lumena-content-width': width },
		};
	}

	/**
	 * Full-slide link: an empty anchor stretched over the whole slide, placed
	 * below the content. Interactive blocks inside the slide stay clickable.
	 * The text read by screen readers is the custom label or the URL.
	 */
	function slideLink( a ) {
		if ( ! a.link ) {
			return null;
		}
		return el(
			'a',
			{
				className: 'lumena-slide__link',
				href: a.link,
				target: a.linkOpensInNewTab ? '_blank' : undefined,
				rel: a.linkOpensInNewTab ? 'noopener noreferrer' : undefined,
			},
			el( 'span', { className: 'lumena-slide__link-text' }, a.linkLabel || a.link )
		);
	}

	/* -------------------------------------------------------------------------
	 * Small UI helpers.
	 * ---------------------------------------------------------------------- */

	function range( label, value, min, max, step, onChange, help ) {
		return el( c.RangeControl, {
			label: label,
			help: help,
			value: value,
			min: min,
			max: max,
			step: step || 1,
			onChange: onChange,
			__nextHasNoMarginBottom: true,
		} );
	}

	function select( label, value, options, onChange, help ) {
		return el( c.SelectControl, {
			label: label,
			help: help,
			value: value,
			options: options,
			onChange: onChange,
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
		} );
	}

	function spacer() {
		return el( 'div', { style: { height: '16px' } } );
	}

	function mediaButton( value, onSelect, hasImage, labels ) {
		return el(
			be.MediaUploadCheck,
			null,
			el( be.MediaUpload, {
				onSelect: onSelect,
				allowedTypes: ALLOWED_MEDIA,
				value: value,
				render: function ( obj ) {
					return el(
						c.Button,
						{ variant: 'secondary', onClick: obj.open },
						hasImage ? labels.change : labels.select
					);
				},
			} )
		);
	}

	function pickUrl( media ) {
		if ( media.sizes && media.sizes.full && media.sizes.full.url ) {
			return media.sizes.full.url;
		}
		return media.url;
	}

	/* -------------------------------------------------------------------------
	 * Edit.
	 * ---------------------------------------------------------------------- */

	function Edit( props ) {
		var a = props.attributes;
		var setAttributes = props.setAttributes;
		var isSelected = props.isSelected;

		var linkOpenState = useState( false );
		var isLinkOpen = linkOpenState[ 0 ];
		var setLinkOpen = linkOpenState[ 1 ];
		var anchorState = useState( null );
		var linkAnchor = anchorState[ 0 ];
		var setLinkAnchor = anchorState[ 1 ];

		useEffect(
			function () {
				if ( ! isSelected ) {
					setLinkOpen( false );
				}
			},
			[ isSelected ]
		);

		function removeLink() {
			setAttributes( { link: '', linkOpensInNewTab: false } );
			setLinkOpen( false );
		}

		function onSelectImage( media ) {
			if ( ! media || ! media.url ) {
				setAttributes( { bgImageId: undefined, bgImageUrl: undefined } );
				return;
			}
			setAttributes( { bgImageId: media.id, bgImageUrl: pickUrl( media ) } );
		}

		// Removing the desktop image removes the whole background layer.
		var REMOVE_IMAGE = {
			bgImageId: undefined,
			bgImageUrl: undefined,
			focalPoint: DEFAULT_FOCAL,
			bgTabletImageId: undefined,
			bgTabletImageUrl: undefined,
			focalPointTablet: undefined,
			bgMobileImageId: undefined,
			bgMobileImageUrl: undefined,
			focalPointMobile: undefined,
		};

		function removeImage() {
			setAttributes( REMOVE_IMAGE );
		}

		var IMAGE_KEYS = {
			desktop: { id: 'bgImageId', url: 'bgImageUrl' },
			tablet: { id: 'bgTabletImageId', url: 'bgTabletImageUrl' },
			mobile: { id: 'bgMobileImageId', url: 'bgMobileImageUrl' },
		};

		/** Image actually shown on a device (own value or inherited). */
		function effectiveImage( device ) {
			if ( device === 'mobile' && a.bgMobileImageUrl ) {
				return a.bgMobileImageUrl;
			}
			if ( device !== 'desktop' && a.bgTabletImageUrl ) {
				return a.bgTabletImageUrl;
			}
			return a.bgImageUrl;
		}

		var blockProps = be.useBlockProps( { className: classes( a ) } );

		var innerBlocksProps = be.useInnerBlocksProps(
			innerProps( a ),
			{
				template: [
					[ 'core/heading', { placeholder: __( 'Slide title', 'lumena-blocks' ) } ],
					[ 'core/paragraph', { placeholder: __( 'Type or add blocks…', 'lumena-blocks' ) } ],
				],
				templateLock: false,
			}
		);

		/* Toolbar ------------------------------------------------------------ */

		var toolbar = el(
			be.BlockControls,
			null,
			el( be.BlockVerticalAlignmentToolbar, {
				value: a.verticalAlign,
				onChange: function ( v ) {
					setAttributes( { verticalAlign: v || 'center' } );
				},
			} ),
			el( be.MediaReplaceFlow, {
				mediaId: a.bgImageId,
				mediaURL: a.bgImageUrl,
				allowedTypes: ALLOWED_MEDIA,
				accept: 'image/*',
				onSelect: onSelectImage,
				name: a.bgImageUrl ? __( 'Replace background', 'lumena-blocks' ) : __( 'Background image', 'lumena-blocks' ),
				onReset: a.bgImageUrl ? removeImage : undefined,
			} ),
			el(
				c.ToolbarGroup,
				null,
				el( c.ToolbarButton, {
					ref: setLinkAnchor,
					icon: 'admin-links',
					label: a.link ? __( 'Edit slide link', 'lumena-blocks' ) : __( 'Link the whole slide', 'lumena-blocks' ),
					isPressed: !! a.link,
					onClick: function () {
						setLinkOpen( ! isLinkOpen );
					},
				} ),
				a.link &&
					el( c.ToolbarButton, {
						icon: 'editor-unlink',
						label: __( 'Remove slide link', 'lumena-blocks' ),
						onClick: removeLink,
					} )
			)
		);

		var linkPopover =
			isLinkOpen &&
			el(
				c.Popover,
				{
					anchor: linkAnchor,
					placement: 'bottom',
					focusOnMount: 'firstElement',
					onClose: function () {
						setLinkOpen( false );
					},
				},
				LinkControl
					? el( LinkControl, {
							value: { url: a.link, opensInNewTab: a.linkOpensInNewTab },
							onChange: function ( next ) {
								setAttributes( {
									link: ( next && next.url ) || '',
									linkOpensInNewTab: !! ( next && next.opensInNewTab ),
								} );
							},
							onRemove: removeLink,
							forceIsEditingLink: ! a.link,
					  } )
					: el(
							'div',
							{ style: { padding: '12px', minWidth: '260px' } },
							el( c.TextControl, {
								label: __( 'URL', 'lumena-blocks' ),
								type: 'url',
								value: a.link,
								onChange: function ( v ) {
									setAttributes( { link: v } );
								},
								__nextHasNoMarginBottom: true,
							} )
					  )
			);

		/* Inspector: link ---------------------------------------------------- */

		var linkPanel = el(
			c.PanelBody,
			{ title: __( 'Link', 'lumena-blocks' ), initialOpen: !! a.link },
			el( c.TextControl, {
				label: __( 'URL', 'lumena-blocks' ),
				type: 'url',
				value: a.link,
				placeholder: 'https://',
				onChange: function ( v ) {
					setAttributes( { link: v.trim() } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			a.link &&
				el( c.ToggleControl, {
					label: __( 'Open in new tab', 'lumena-blocks' ),
					checked: a.linkOpensInNewTab,
					onChange: function ( v ) {
						setAttributes( { linkOpensInNewTab: v } );
					},
					__nextHasNoMarginBottom: true,
				} ),
			a.link &&
				el( c.TextControl, {
					label: __( 'Accessible label', 'lumena-blocks' ),
					help: __( 'Read by screen readers instead of the URL, e.g. "Discover the new collection".', 'lumena-blocks' ),
					value: a.linkLabel,
					onChange: function ( v ) {
						setAttributes( { linkLabel: v } );
					},
					__nextHasNoMarginBottom: true,
					__next40pxDefaultSize: true,
				} )
		);

		/* Inspector: background image ---------------------------------------- */

		var hasImage = !! a.bgImageUrl;

		function thumbnail( url, inherited ) {
			return el( 'img', {
				src: url,
				alt: '',
				style: {
					display: 'block',
					width: '100%',
					height: '96px',
					objectFit: 'cover',
					borderRadius: '2px',
					marginBottom: '8px',
					opacity: inherited ? 0.55 : 1,
				},
			} );
		}

		var imageField = el( ResponsiveField, {
			attributes: a,
			setAttributes: setAttributes,
			label: __( 'Image', 'lumena-blocks' ),
			keys: { desktop: 'bgImageUrl', tablet: 'bgTabletImageUrl', mobile: 'bgMobileImageUrl' },
			defaults: { desktop: undefined, tablet: undefined, mobile: undefined },
			inherits: true,
			resetExtra: {
				desktop: REMOVE_IMAGE,
				tablet: { bgTabletImageId: undefined },
				mobile: { bgMobileImageId: undefined },
			},
			resetLabel: { desktop: __( 'Remove image', 'lumena-blocks' ) },
			render: function ( value, onChange, placeholder, device, inheritedValue ) {
				if ( device !== 'desktop' && ! hasImage ) {
					return el(
						'p',
						{ className: 'components-base-control__help', style: { margin: 0 } },
						__( 'Select a desktop image first.', 'lumena-blocks' )
					);
				}
				var keys = IMAGE_KEYS[ device ];
				var shown = value || inheritedValue;
				return el(
					Fragment,
					null,
					shown && thumbnail( shown, ! value ),
					mediaButton(
						a[ keys.id ],
						function ( media ) {
							if ( ! media || ! media.url ) {
								return;
							}
							var update = {};
							update[ keys.id ] = media.id;
							update[ keys.url ] = pickUrl( media );
							setAttributes( update );
						},
						!! value,
						{
							change: __( 'Change image', 'lumena-blocks' ),
							select:
								device === 'desktop'
									? __( 'Select image', 'lumena-blocks' )
									: __( 'Use a different image', 'lumena-blocks' ),
						}
					)
				);
			},
		} );

		var focalField =
			hasImage &&
			el( ResponsiveField, {
				attributes: a,
				setAttributes: setAttributes,
				label: __( 'Focal point', 'lumena-blocks' ),
				keys: { desktop: 'focalPoint', tablet: 'focalPointTablet', mobile: 'focalPointMobile' },
				defaults: { desktop: DEFAULT_FOCAL, tablet: undefined, mobile: undefined },
				inherits: true,
				render: function ( value, onChange, placeholder, device, inheritedValue ) {
					return el( c.FocalPointPicker, {
						label: '',
						hideLabelFromVision: true,
						url: effectiveImage( device ),
						value: value || inheritedValue || DEFAULT_FOCAL,
						onChange: onChange,
						__nextHasNoMarginBottom: true,
					} );
				},
			} );

		var LAYOUT_OPTIONS = [
			{ label: __( 'Whole slide', 'lumena-blocks' ), value: 'full' },
			{ label: __( 'Right side', 'lumena-blocks' ), value: 'right' },
			{ label: __( 'Left side', 'lumena-blocks' ), value: 'left' },
			{ label: __( 'Bottom', 'lumena-blocks' ), value: 'bottom' },
			{ label: __( 'Top', 'lumena-blocks' ), value: 'top' },
		];

		var layoutField =
			hasImage &&
			el( ResponsiveField, {
				attributes: a,
				setAttributes: setAttributes,
				label: __( 'Position', 'lumena-blocks' ),
				keys: { desktop: 'bgLayout', tablet: 'bgLayoutTablet', mobile: 'bgLayoutMobile' },
				defaults: { desktop: 'full', tablet: '', mobile: '' },
				inherits: true,
				help: {
					desktop: __( 'Place the image on one part of the slide, fading towards the content.', 'lumena-blocks' ),
				},
				render: function ( value, onChange, placeholder, device ) {
					var options = device === 'desktop'
						? LAYOUT_OPTIONS
						: [ { label: __( 'Same as larger screen', 'lumena-blocks' ), value: '' } ].concat( LAYOUT_OPTIONS );
					return el( c.SelectControl, {
						label: '',
						hideLabelFromVision: true,
						value: value || '',
						options: options,
						onChange: onChange,
						__nextHasNoMarginBottom: true,
						__next40pxDefaultSize: true,
					} );
				},
			} );

		var areaFields =
			hasImage &&
			hasPartialImage( a ) &&
			el(
				Fragment,
				null,
				el( ResponsiveField, {
					attributes: a,
					setAttributes: setAttributes,
					label: __( 'Area size', 'lumena-blocks' ),
					keys: { desktop: 'bgArea', tablet: 'bgAreaTablet', mobile: 'bgAreaMobile' },
					defaults: { desktop: '60%', tablet: '', mobile: '' },
					inherits: true,
					help: { desktop: __( 'Width for left/right, height for top/bottom.', 'lumena-blocks' ) },
					render: function ( value, onChange, placeholder ) {
						if ( ! UnitControl ) {
							return el( c.TextControl, {
								label: '',
								hideLabelFromVision: true,
								value: value,
								placeholder: placeholder,
								onChange: onChange,
							} );
						}
						return el( UnitControl, {
							label: '',
							hideLabelFromVision: true,
							value: value,
							placeholder: placeholder,
							units: [
								{ value: '%', label: '%', default: 60 },
								{ value: 'px', label: 'px', default: 600 },
								{ value: 'vw', label: 'vw', default: 50 },
							],
							onChange: function ( v ) {
								onChange( v || '' );
							},
							__next40pxDefaultSize: true,
						} );
					},
				} ),
				range( __( 'Fade length (%)', 'lumena-blocks' ), a.bgFade, 0, 100, 1, function ( v ) {
					setAttributes( { bgFade: v === undefined ? 50 : v } );
				}, __( 'How much of the image area fades towards the content. 0 = hard edge.', 'lumena-blocks' ) ),
				spacer()
			);

		var sizeField =
			hasImage &&
			el( ResponsiveField, {
				attributes: a,
				setAttributes: setAttributes,
				label: __( 'Size', 'lumena-blocks' ),
				keys: { desktop: 'bgSize', tablet: 'bgSizeTablet', mobile: 'bgSizeMobile' },
				defaults: { desktop: 'cover', tablet: '', mobile: '' },
				inherits: true,
				resetExtra: {
					desktop: { bgSizeCustom: '100%' },
					tablet: { bgSizeCustomTablet: '' },
					mobile: { bgSizeCustomMobile: '' },
				},
				render: function ( value, onChange, placeholder, device ) {
					var customKey = { desktop: 'bgSizeCustom', tablet: 'bgSizeCustomTablet', mobile: 'bgSizeCustomMobile' }[ device ];
					var options = [
						{ label: __( 'Cover (fill the slide)', 'lumena-blocks' ), value: 'cover' },
						{ label: __( 'Contain (whole image visible)', 'lumena-blocks' ), value: 'contain' },
						{ label: __( 'Original size', 'lumena-blocks' ), value: 'auto' },
						{ label: __( 'Custom', 'lumena-blocks' ), value: 'custom' },
					];
					if ( device !== 'desktop' ) {
						options.unshift( { label: __( 'Same as larger screen', 'lumena-blocks' ), value: '' } );
					}
					function setCustom( v ) {
						var update = {};
						update[ customKey ] = v;
						setAttributes( update );
					}
					return el(
						Fragment,
						null,
						el( c.SelectControl, {
							label: '',
							hideLabelFromVision: true,
							value: value || '',
							options: options,
							onChange: function ( v ) {
								var update = {};
								update[ { desktop: 'bgSize', tablet: 'bgSizeTablet', mobile: 'bgSizeMobile' }[ device ] ] = v;
								if ( v === 'custom' && ! a[ customKey ] ) {
									update[ customKey ] = '100%';
								}
								setAttributes( update );
							},
							__nextHasNoMarginBottom: true,
							__next40pxDefaultSize: true,
						} ),
						value === 'custom' &&
							el(
								'div',
								{ style: { marginTop: '12px' } },
								UnitControl
									? el( UnitControl, {
											label: __( 'Custom width', 'lumena-blocks' ),
											help: __( 'Height follows the image ratio.', 'lumena-blocks' ),
											value: a[ customKey ],
											units: [
												{ value: '%', label: '%', default: 100 },
												{ value: 'px', label: 'px', default: 800 },
												{ value: 'vw', label: 'vw', default: 100 },
											],
											onChange: function ( v ) {
												setCustom( v || '100%' );
											},
											__next40pxDefaultSize: true,
									  } )
									: el( c.TextControl, {
											label: __( 'Custom width (e.g. 50%, 600px)', 'lumena-blocks' ),
											value: a[ customKey ],
											onChange: setCustom,
									  } )
							)
					);
				},
			} );

		/* Content -------------------------------------------------------------- */

		var contentPanel = el(
			c.PanelBody,
			{ title: __( 'Content', 'lumena-blocks' ), initialOpen: true },
			el( c.SelectControl, {
				label: __( 'Content width', 'lumena-blocks' ),
				help: {
					full: __( 'The content uses the whole slide width.', 'lumena-blocks' ),
					content: __( 'Content centered at the theme content width; the background stays full width.', 'lumena-blocks' ),
					wide: __( 'Content centered at the theme wide width; the background stays full width.', 'lumena-blocks' ),
					custom: __( 'Content centered at a custom maximum width; the background stays full width.', 'lumena-blocks' ),
				}[ a.contentWidth || 'full' ],
				value: a.contentWidth || 'full',
				options: [
					{ label: __( 'Full', 'lumena-blocks' ), value: 'full' },
					{ label: __( 'Theme content width', 'lumena-blocks' ), value: 'content' },
					{ label: __( 'Theme wide width', 'lumena-blocks' ), value: 'wide' },
					{ label: __( 'Custom', 'lumena-blocks' ), value: 'custom' },
				],
				onChange: function ( v ) {
					setAttributes( { contentWidth: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			a.contentWidth === 'custom' &&
				el(
					'div',
					{ style: { marginTop: '12px' } },
					UnitControl
						? el( UnitControl, {
								label: __( 'Maximum content width', 'lumena-blocks' ),
								value: a.contentWidthCustom,
								units: [
									{ value: 'px', label: 'px', default: 1180 },
									{ value: '%', label: '%', default: 90 },
									{ value: 'rem', label: 'rem', default: 75 },
									{ value: 'vw', label: 'vw', default: 80 },
								],
								onChange: function ( v ) {
									setAttributes( { contentWidthCustom: v || '1180px' } );
								},
								__next40pxDefaultSize: true,
						  } )
						: el( c.TextControl, {
								label: __( 'Maximum content width (e.g. 1180px)', 'lumena-blocks' ),
								value: a.contentWidthCustom,
								onChange: function ( v ) {
									setAttributes( { contentWidthCustom: v } );
								},
						  } )
				),
			gap(),
			segmented(
				__( 'Vertical alignment', 'lumena-blocks' ),
				a.verticalAlign || 'center',
				[
					{ label: __( 'Top', 'lumena-blocks' ), value: 'top' },
					{ label: __( 'Center', 'lumena-blocks' ), value: 'center' },
					{ label: __( 'Bottom', 'lumena-blocks' ), value: 'bottom' },
				],
				function ( v ) {
					setAttributes( { verticalAlign: v || 'center' } );
				}
			),
			el(
				'p',
				{ className: 'components-base-control__help', style: { margin: '12px 0 0' } },
				__( 'Background image, overlay, effects, colors and padding are in the Styles tab.', 'lumena-blocks' )
			)
		);

		/* Background ------------------------------------------------------------ */

		var darkContent = el( c.ToggleControl, {
			label: __( 'Dark background', 'lumena-blocks' ),
			help: __( 'While this slide is active, the slider arrows and dots use their "on dark slides" colors.', 'lumena-blocks' ),
			checked: !! a.isDark,
			onChange: function ( v ) {
				setAttributes( { isDark: v } );
			},
			__nextHasNoMarginBottom: true,
		} );

		var backgroundContent = el(
			Fragment,
			null,
			imageField,
			focalField,
			sizeField,
			hasImage &&
				el( ResponsiveField, {
					attributes: a,
					setAttributes: setAttributes,
					label: __( 'Repeat', 'lumena-blocks' ),
					keys: { desktop: 'bgRepeat', tablet: 'bgRepeatTablet', mobile: 'bgRepeatMobile' },
					defaults: { desktop: 'no-repeat', tablet: '', mobile: '' },
					inherits: true,
					render: function ( value, onChange, placeholder, device ) {
						var options = [
							{ label: __( 'No repeat', 'lumena-blocks' ), value: 'no-repeat' },
							{ label: __( 'Repeat', 'lumena-blocks' ), value: 'repeat' },
							{ label: __( 'Repeat horizontally', 'lumena-blocks' ), value: 'repeat-x' },
							{ label: __( 'Repeat vertically', 'lumena-blocks' ), value: 'repeat-y' },
						];
						if ( device !== 'desktop' ) {
							options.unshift( { label: __( 'Same as larger screen', 'lumena-blocks' ), value: '' } );
						}
						return el( c.SelectControl, {
							label: '',
							hideLabelFromVision: true,
							value: value || '',
							options: options,
							onChange: onChange,
							__nextHasNoMarginBottom: true,
							__next40pxDefaultSize: true,
						} );
					},
				} ),
			hasImage && gap(),
			hasImage && sectionTitle( __( 'Image area', 'lumena-blocks' ) ),
			layoutField,
			areaFields
		);

		/* Overlay ---------------------------------------------------------------- */

		var overlayType = a.overlayGradient ? 'gradient' : 'color';
		var overlayContent = el(
			Fragment,
			null,
			segmented(
				__( 'Type', 'lumena-blocks' ),
				overlayType,
				[
					{ label: __( 'Color', 'lumena-blocks' ), value: 'color' },
					{ label: __( 'Gradient', 'lumena-blocks' ), value: 'gradient' },
				],
				function ( v ) {
					if ( v === 'gradient' ) {
						setAttributes( {
							overlayGradient: a.overlayGradient || 'linear-gradient(90deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)',
						} );
					} else {
						setAttributes( { overlayGradient: '' } );
					}
				}
			),
			gap(),
			overlayType === 'color'
				? el( c.ColorPalette, {
						value: a.overlayColor,
						onChange: function ( v ) {
							setAttributes( { overlayColor: v || '#000000' } );
						},
						clearable: false,
				  } )
				: c.GradientPicker &&
				  el( c.GradientPicker, {
						value: a.overlayGradient || null,
						onChange: function ( v ) {
							setAttributes( { overlayGradient: v || '' } );
						},
						clearable: false,
						__nextHasNoMargin: true,
				  } ),
			gap(),
			range( __( 'Opacity (%)', 'lumena-blocks' ), a.overlayOpacity, 0, 100, 1, function ( v ) {
				setAttributes( { overlayOpacity: v || 0 } );
			}, ! a.overlayOpacity ? __( 'Set an opacity above 0 to show the overlay.', 'lumena-blocks' ) : undefined )
		);

		/* Effects ---------------------------------------------------------------- */

		/** Responsive segmented field; tablet/mobile get an "Inherit" option. */
		function responsiveSegmented( label, keys, desktopDefault, options, help ) {
			return el( ResponsiveField, {
				attributes: a,
				setAttributes: setAttributes,
				label: label,
				keys: keys,
				defaults: { desktop: desktopDefault, tablet: '', mobile: '' },
				inherits: true,
				help: help,
				render: function ( value, onChange, placeholder, device ) {
					var opts = device === 'desktop' ? options : [ { label: __( 'Inherit', 'lumena-blocks' ), value: 'inherit' } ].concat( options );
					return segmented(
						label,
						device === 'desktop' ? value || desktopDefault : value || 'inherit',
						opts,
						function ( v ) {
							onChange( v === 'inherit' ? '' : v );
						},
						undefined,
						true
					);
				},
			} );
		}

		var effectsContent =
			hasImage &&
			el(
				Fragment,
				null,
				responsiveSegmented(
					__( 'On scroll', 'lumena-blocks' ),
					{ desktop: 'bgScrollEffect', tablet: 'bgScrollEffectTablet', mobile: 'bgScrollEffectMobile' },
					'none',
					[
						{ label: __( 'None', 'lumena-blocks' ), value: 'none' },
						{ label: __( 'Fixed', 'lumena-blocks' ), value: 'fixed' },
						{ label: __( 'Parallax', 'lumena-blocks' ), value: 'parallax' },
					],
					{
						desktop: __( 'Fixed: the image stays still while the page scrolls (not supported by every mobile browser). Parallax: the image moves slower than the page. Frontend only.', 'lumena-blocks' ),
					}
				),
				[ a.bgScrollEffect, a.bgScrollEffectTablet, a.bgScrollEffectMobile ].indexOf( 'parallax' ) !== -1 &&
					range( __( 'Parallax intensity (%)', 'lumena-blocks' ), a.bgParallax, 5, 50, 5, function ( v ) {
						setAttributes( { bgParallax: v || 30 } );
					} ),
				gap(),
				responsiveSegmented(
					__( 'Zoom on active slide', 'lumena-blocks' ),
					{ desktop: 'bgZoom', tablet: 'bgZoomTablet', mobile: 'bgZoomMobile' },
					'none',
					[
						{ label: __( 'None', 'lumena-blocks' ), value: 'none' },
						{ label: __( 'Zoom in', 'lumena-blocks' ), value: 'in' },
						{ label: __( 'Zoom out', 'lumena-blocks' ), value: 'out' },
					],
					{
						desktop: __( 'Slow zoom while the slide is visible. Frontend only; disabled for visitors who prefer reduced motion.', 'lumena-blocks' ),
					}
				),
				[ a.bgZoom, a.bgZoomTablet, a.bgZoomMobile ].some( function ( z ) {
					return z === 'in' || z === 'out';
				} ) &&
					range( __( 'Zoom duration (s)', 'lumena-blocks' ), a.bgZoomDuration, 2, 30, 1, function ( v ) {
						setAttributes( { bgZoomDuration: v || 8 } );
					} )
			);

		/* Styles tab: the background settings join the core "Background" panel
		 * (next to the background color) as tools panel items, so they can be
		 * shown, hidden and reset from the panel menu like core settings. */
		var ToolsPanelItem = c.ToolsPanelItem || c.__experimentalToolsPanelItem;
		var OVERLAY_RESET = { overlayOpacity: 0, overlayGradient: '', overlayColor: '#000000' };
		var EFFECTS_RESET = {
			bgScrollEffect: 'none',
			bgScrollEffectTablet: '',
			bgScrollEffectMobile: '',
			bgZoom: 'none',
			bgZoomTablet: '',
			bgZoomMobile: '',
		};
		var hasEffects =
			[ a.bgScrollEffect, a.bgScrollEffectTablet, a.bgScrollEffectMobile ].some( function ( v ) {
				return v && v !== 'none';
			} ) ||
			[ a.bgZoom, a.bgZoomTablet, a.bgZoomMobile ].some( function ( v ) {
				return v && v !== 'none';
			} );

		function toolsItem( key, label, hasValue, reset, content, first ) {
			return el(
				ToolsPanelItem,
				{
					key: key,
					label: label,
					hasValue: function () {
						return hasValue;
					},
					onDeselect: function () {
						setAttributes( reset );
					},
					resetAllFilter: function ( attrs ) {
						return Object.assign( {}, attrs, reset );
					},
					isShownByDefault: true,
					panelId: props.clientId,
					className: 'lumena-bg-tools-item',
				},
				// The image group starts with its own "Image" field: a separator is enough.
				first ? el( 'div', { className: 'lumena-bg-tools-item__sep', style: { borderTop: '1px solid #e0e0e0', margin: '8px 0 16px' } } ) : sectionTitle( label ),
				content
			);
		}

		var stylesControls = ToolsPanelItem
			? el(
					be.InspectorControls,
					{ group: 'background' },
					toolsItem( 'image', __( 'Image', 'lumena-blocks' ), hasImage, REMOVE_IMAGE, backgroundContent, true ),
					toolsItem( 'overlay', __( 'Overlay', 'lumena-blocks' ), !! a.overlayOpacity, OVERLAY_RESET, overlayContent ),
					hasImage && toolsItem( 'effects', __( 'Effects', 'lumena-blocks' ), hasEffects, EFFECTS_RESET, effectsContent ),
					toolsItem( 'dark', __( 'Dark background', 'lumena-blocks' ), !! a.isDark, { isDark: false }, darkContent )
			  )
			: el(
					be.InspectorControls,
					{ group: 'styles' },
					el( c.PanelBody, { title: __( 'Background image', 'lumena-blocks' ), initialOpen: hasImage }, darkContent, gap(), backgroundContent ),
					el( c.PanelBody, { title: __( 'Overlay', 'lumena-blocks' ), initialOpen: false }, overlayContent ),
					hasImage && el( c.PanelBody, { title: __( 'Effects', 'lumena-blocks' ), initialOpen: false }, effectsContent )
			  );

		// Settings tab: content and link. Styles tab: background (see above).
		var inspector = el( Fragment, null, el( be.InspectorControls, null, contentPanel, linkPanel ), stylesControls );

		return el(
			Fragment,
			null,
			toolbar,
			inspector,
			linkPopover,
			el(
				'div',
				blockProps,
				backgroundWithOverlay( a ),
				// In the editor the link is only signalled, so the content stays editable.
				a.link &&
					el(
						'span',
						{ className: 'lumena-slide__link-badge', title: a.link, 'aria-hidden': 'true' },
						'🔗 ' + a.link
					),
				el( 'div', innerBlocksProps )
			)
		);
	}

	/* -------------------------------------------------------------------------
	 * Save.
	 * ---------------------------------------------------------------------- */

	function save( props ) {
		var a = props.attributes;
		var blockProps = be.useBlockProps.save( { className: classes( a ) } );
		var innerBlocksProps = be.useInnerBlocksProps.save( innerProps( a ) );

		return el(
			'div',
			blockProps,
			backgroundWithOverlay( a ),
			slideLink( a ),
			el( 'div', innerBlocksProps )
		);
	}

	registerBlockType( 'lumena/slide', {
		edit: Edit,
		save: save,
	} );
} )( window.wp );
