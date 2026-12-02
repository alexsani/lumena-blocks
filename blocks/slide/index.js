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

	// Image filters existed in 1.2.0 only; kept to reproduce that markup.
	function imageFilter( a ) {
		var parts = [];
		if ( a.bgBlur ) {
			parts.push( 'blur(' + a.bgBlur + 'px)' );
		}
		if ( a.bgGrayscale ) {
			parts.push( 'grayscale(' + a.bgGrayscale + '%)' );
		}
		if ( a.bgBrightness !== undefined && a.bgBrightness !== 100 ) {
			parts.push( 'brightness(' + a.bgBrightness + '%)' );
		}
		if ( a.bgContrast !== undefined && a.bgContrast !== 100 ) {
			parts.push( 'contrast(' + a.bgContrast + '%)' );
		}
		return parts.length ? parts.join( ' ' ) : undefined;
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
	 * `withFilters` reproduces the 1.2.0 markup, used by the deprecation only.
	 */
	function backgroundLayer( a, withFilters, child ) {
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
				'--lumena-bg-blur': withFilters && a.bgBlur ? a.bgBlur + 'px' : undefined,
				'--lumena-parallax': [ a.bgScrollEffect, a.bgScrollEffectTablet, a.bgScrollEffectMobile ].indexOf( 'parallax' ) !== -1 ? String( a.bgParallax ) : undefined,
				'--lumena-zoom-duration': [ a.bgZoom, a.bgZoomTablet, a.bgZoomMobile ].some( function ( z ) {
					return z === 'in' || z === 'out';
				} )
					? a.bgZoomDuration + 's'
					: undefined,
				opacity: withFilters && a.bgOpacity !== undefined && a.bgOpacity < 100 ? a.bgOpacity / 100 : undefined,
				filter: withFilters ? imageFilter( a ) : undefined,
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
			return [ el( Fragment, { key: 'bg' }, backgroundLayer( a, false, overlay( a ) ) ) ];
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
					[ 'core/heading', { placeholder: __( 'Slide title', 'lumena-slider' ) } ],
					[ 'core/paragraph', { placeholder: __( 'Type or add blocks…', 'lumena-slider' ) } ],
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
				name: a.bgImageUrl ? __( 'Replace background', 'lumena-slider' ) : __( 'Background image', 'lumena-slider' ),
				onReset: a.bgImageUrl ? removeImage : undefined,
			} ),
			el(
				c.ToolbarGroup,
				null,
				el( c.ToolbarButton, {
					ref: setLinkAnchor,
					icon: 'admin-links',
					label: a.link ? __( 'Edit slide link', 'lumena-slider' ) : __( 'Link the whole slide', 'lumena-slider' ),
					isPressed: !! a.link,
					onClick: function () {
						setLinkOpen( ! isLinkOpen );
					},
				} ),
				a.link &&
					el( c.ToolbarButton, {
						icon: 'editor-unlink',
						label: __( 'Remove slide link', 'lumena-slider' ),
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
								label: __( 'URL', 'lumena-slider' ),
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
			{ title: __( 'Link', 'lumena-slider' ), initialOpen: !! a.link },
			el( c.TextControl, {
				label: __( 'URL', 'lumena-slider' ),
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
					label: __( 'Open in new tab', 'lumena-slider' ),
					checked: a.linkOpensInNewTab,
					onChange: function ( v ) {
						setAttributes( { linkOpensInNewTab: v } );
					},
					__nextHasNoMarginBottom: true,
				} ),
			a.link &&
				el( c.TextControl, {
					label: __( 'Accessible label', 'lumena-slider' ),
					help: __( 'Read by screen readers instead of the URL, e.g. "Discover the new collection".', 'lumena-slider' ),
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
			label: __( 'Image', 'lumena-slider' ),
			keys: { desktop: 'bgImageUrl', tablet: 'bgTabletImageUrl', mobile: 'bgMobileImageUrl' },
			defaults: { desktop: undefined, tablet: undefined, mobile: undefined },
			inherits: true,
			resetExtra: {
				desktop: REMOVE_IMAGE,
				tablet: { bgTabletImageId: undefined },
				mobile: { bgMobileImageId: undefined },
			},
			resetLabel: { desktop: __( 'Remove image', 'lumena-slider' ) },
			render: function ( value, onChange, placeholder, device, inheritedValue ) {
				if ( device !== 'desktop' && ! hasImage ) {
					return el(
						'p',
						{ className: 'components-base-control__help', style: { margin: 0 } },
						__( 'Select a desktop image first.', 'lumena-slider' )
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
							change: __( 'Change image', 'lumena-slider' ),
							select:
								device === 'desktop'
									? __( 'Select image', 'lumena-slider' )
									: __( 'Use a different image', 'lumena-slider' ),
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
				label: __( 'Focal point', 'lumena-slider' ),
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
			{ label: __( 'Whole slide', 'lumena-slider' ), value: 'full' },
			{ label: __( 'Right side', 'lumena-slider' ), value: 'right' },
			{ label: __( 'Left side', 'lumena-slider' ), value: 'left' },
			{ label: __( 'Bottom', 'lumena-slider' ), value: 'bottom' },
			{ label: __( 'Top', 'lumena-slider' ), value: 'top' },
		];

		var layoutField =
			hasImage &&
			el( ResponsiveField, {
				attributes: a,
				setAttributes: setAttributes,
				label: __( 'Position', 'lumena-slider' ),
				keys: { desktop: 'bgLayout', tablet: 'bgLayoutTablet', mobile: 'bgLayoutMobile' },
				defaults: { desktop: 'full', tablet: '', mobile: '' },
				inherits: true,
				help: {
					desktop: __( 'Place the image on one part of the slide, fading towards the content.', 'lumena-slider' ),
				},
				render: function ( value, onChange, placeholder, device ) {
					var options = device === 'desktop'
						? LAYOUT_OPTIONS
						: [ { label: __( 'Same as larger screen', 'lumena-slider' ), value: '' } ].concat( LAYOUT_OPTIONS );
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
					label: __( 'Area size', 'lumena-slider' ),
					keys: { desktop: 'bgArea', tablet: 'bgAreaTablet', mobile: 'bgAreaMobile' },
					defaults: { desktop: '60%', tablet: '', mobile: '' },
					inherits: true,
					help: { desktop: __( 'Width for left/right, height for top/bottom.', 'lumena-slider' ) },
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
				range( __( 'Fade length (%)', 'lumena-slider' ), a.bgFade, 0, 100, 1, function ( v ) {
					setAttributes( { bgFade: v === undefined ? 50 : v } );
				}, __( 'How much of the image area fades towards the content. 0 = hard edge.', 'lumena-slider' ) ),
				spacer()
			);

		var sizeField =
			hasImage &&
			el( ResponsiveField, {
				attributes: a,
				setAttributes: setAttributes,
				label: __( 'Size', 'lumena-slider' ),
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
						{ label: __( 'Cover (fill the slide)', 'lumena-slider' ), value: 'cover' },
						{ label: __( 'Contain (whole image visible)', 'lumena-slider' ), value: 'contain' },
						{ label: __( 'Original size', 'lumena-slider' ), value: 'auto' },
						{ label: __( 'Custom', 'lumena-slider' ), value: 'custom' },
					];
					if ( device !== 'desktop' ) {
						options.unshift( { label: __( 'Same as larger screen', 'lumena-slider' ), value: '' } );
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
											label: __( 'Custom width', 'lumena-slider' ),
											help: __( 'Height follows the image ratio.', 'lumena-slider' ),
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
											label: __( 'Custom width (e.g. 50%, 600px)', 'lumena-slider' ),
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
			{ title: __( 'Content', 'lumena-slider' ), initialOpen: true },
			el( c.SelectControl, {
				label: __( 'Content width', 'lumena-slider' ),
				help: {
					full: __( 'The content uses the whole slide width.', 'lumena-slider' ),
					content: __( 'Content centered at the theme content width; the background stays full width.', 'lumena-slider' ),
					wide: __( 'Content centered at the theme wide width; the background stays full width.', 'lumena-slider' ),
					custom: __( 'Content centered at a custom maximum width; the background stays full width.', 'lumena-slider' ),
				}[ a.contentWidth || 'full' ],
				value: a.contentWidth || 'full',
				options: [
					{ label: __( 'Full', 'lumena-slider' ), value: 'full' },
					{ label: __( 'Theme content width', 'lumena-slider' ), value: 'content' },
					{ label: __( 'Theme wide width', 'lumena-slider' ), value: 'wide' },
					{ label: __( 'Custom', 'lumena-slider' ), value: 'custom' },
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
								label: __( 'Maximum content width', 'lumena-slider' ),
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
								label: __( 'Maximum content width (e.g. 1180px)', 'lumena-slider' ),
								value: a.contentWidthCustom,
								onChange: function ( v ) {
									setAttributes( { contentWidthCustom: v } );
								},
						  } )
				),
			gap(),
			segmented(
				__( 'Vertical alignment', 'lumena-slider' ),
				a.verticalAlign || 'center',
				[
					{ label: __( 'Top', 'lumena-slider' ), value: 'top' },
					{ label: __( 'Center', 'lumena-slider' ), value: 'center' },
					{ label: __( 'Bottom', 'lumena-slider' ), value: 'bottom' },
				],
				function ( v ) {
					setAttributes( { verticalAlign: v || 'center' } );
				}
			),
			el(
				'p',
				{ className: 'components-base-control__help', style: { margin: '12px 0 0' } },
				__( 'Background image, overlay, effects, colors and padding are in the Styles tab.', 'lumena-slider' )
			)
		);

		/* Background ------------------------------------------------------------ */

		var darkContent = el( c.ToggleControl, {
			label: __( 'Dark background', 'lumena-slider' ),
			help: __( 'While this slide is active, the slider arrows and dots use their "on dark slides" colors.', 'lumena-slider' ),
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
					label: __( 'Repeat', 'lumena-slider' ),
					keys: { desktop: 'bgRepeat', tablet: 'bgRepeatTablet', mobile: 'bgRepeatMobile' },
					defaults: { desktop: 'no-repeat', tablet: '', mobile: '' },
					inherits: true,
					render: function ( value, onChange, placeholder, device ) {
						var options = [
							{ label: __( 'No repeat', 'lumena-slider' ), value: 'no-repeat' },
							{ label: __( 'Repeat', 'lumena-slider' ), value: 'repeat' },
							{ label: __( 'Repeat horizontally', 'lumena-slider' ), value: 'repeat-x' },
							{ label: __( 'Repeat vertically', 'lumena-slider' ), value: 'repeat-y' },
						];
						if ( device !== 'desktop' ) {
							options.unshift( { label: __( 'Same as larger screen', 'lumena-slider' ), value: '' } );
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
			hasImage && sectionTitle( __( 'Image area', 'lumena-slider' ) ),
			layoutField,
			areaFields
		);

		/* Overlay ---------------------------------------------------------------- */

		var overlayType = a.overlayGradient ? 'gradient' : 'color';
		var overlayContent = el(
			Fragment,
			null,
			segmented(
				__( 'Type', 'lumena-slider' ),
				overlayType,
				[
					{ label: __( 'Color', 'lumena-slider' ), value: 'color' },
					{ label: __( 'Gradient', 'lumena-slider' ), value: 'gradient' },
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
			range( __( 'Opacity (%)', 'lumena-slider' ), a.overlayOpacity, 0, 100, 1, function ( v ) {
				setAttributes( { overlayOpacity: v || 0 } );
			}, ! a.overlayOpacity ? __( 'Set an opacity above 0 to show the overlay.', 'lumena-slider' ) : undefined )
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
					var opts = device === 'desktop' ? options : [ { label: __( 'Inherit', 'lumena-slider' ), value: 'inherit' } ].concat( options );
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
					__( 'On scroll', 'lumena-slider' ),
					{ desktop: 'bgScrollEffect', tablet: 'bgScrollEffectTablet', mobile: 'bgScrollEffectMobile' },
					'none',
					[
						{ label: __( 'None', 'lumena-slider' ), value: 'none' },
						{ label: __( 'Fixed', 'lumena-slider' ), value: 'fixed' },
						{ label: __( 'Parallax', 'lumena-slider' ), value: 'parallax' },
					],
					{
						desktop: __( 'Fixed: the image stays still while the page scrolls (not supported by every mobile browser). Parallax: the image moves slower than the page. Frontend only.', 'lumena-slider' ),
					}
				),
				[ a.bgScrollEffect, a.bgScrollEffectTablet, a.bgScrollEffectMobile ].indexOf( 'parallax' ) !== -1 &&
					range( __( 'Parallax intensity (%)', 'lumena-slider' ), a.bgParallax, 5, 50, 5, function ( v ) {
						setAttributes( { bgParallax: v || 30 } );
					} ),
				gap(),
				responsiveSegmented(
					__( 'Zoom on active slide', 'lumena-slider' ),
					{ desktop: 'bgZoom', tablet: 'bgZoomTablet', mobile: 'bgZoomMobile' },
					'none',
					[
						{ label: __( 'None', 'lumena-slider' ), value: 'none' },
						{ label: __( 'Zoom in', 'lumena-slider' ), value: 'in' },
						{ label: __( 'Zoom out', 'lumena-slider' ), value: 'out' },
					],
					{
						desktop: __( 'Slow zoom while the slide is visible. Frontend only; disabled for visitors who prefer reduced motion.', 'lumena-slider' ),
					}
				),
				[ a.bgZoom, a.bgZoomTablet, a.bgZoomMobile ].some( function ( z ) {
					return z === 'in' || z === 'out';
				} ) &&
					range( __( 'Zoom duration (s)', 'lumena-slider' ), a.bgZoomDuration, 2, 30, 1, function ( v ) {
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
					toolsItem( 'image', __( 'Image', 'lumena-slider' ), hasImage, REMOVE_IMAGE, backgroundContent, true ),
					toolsItem( 'overlay', __( 'Overlay', 'lumena-slider' ), !! a.overlayOpacity, OVERLAY_RESET, overlayContent ),
					hasImage && toolsItem( 'effects', __( 'Effects', 'lumena-slider' ), hasEffects, EFFECTS_RESET, effectsContent ),
					toolsItem( 'dark', __( 'Dark background', 'lumena-slider' ), !! a.isDark, { isDark: false }, darkContent )
			  )
			: el(
					be.InspectorControls,
					{ group: 'styles' },
					el( c.PanelBody, { title: __( 'Background image', 'lumena-slider' ), initialOpen: hasImage }, darkContent, gap(), backgroundContent ),
					el( c.PanelBody, { title: __( 'Overlay', 'lumena-slider' ), initialOpen: false }, overlayContent ),
					hasImage && el( c.PanelBody, { title: __( 'Effects', 'lumena-slider' ), initialOpen: false }, effectsContent )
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

	/* -------------------------------------------------------------------------
	 * Deprecations.
	 * ---------------------------------------------------------------------- */

	/**
	 * Version 1.0–1.1: the background image was an inline style on the slide
	 * wrapper. Blocks saved that way are migrated to the background layer the
	 * next time the post is saved; all attributes keep their meaning.
	 */
	var v1 = {
		attributes: {
			label: { type: 'string', default: '' },
			bgImageId: { type: 'number' },
			bgImageUrl: { type: 'string' },
			focalPoint: { type: 'object', default: { x: 0.5, y: 0.5 } },
			overlayColor: { type: 'string', default: '#000000' },
			overlayOpacity: { type: 'number', default: 0 },
			verticalAlign: { type: 'string', default: 'center' },
			link: { type: 'string', default: '' },
			linkOpensInNewTab: { type: 'boolean', default: false },
			linkLabel: { type: 'string', default: '' },
		},
		supports: {
			html: false,
			reusable: false,
			color: { background: true, text: true, gradients: true, link: true },
			spacing: { padding: true },
		},
		save: function ( props ) {
			var a = props.attributes;
			var style = {};
			if ( a.bgImageUrl ) {
				style = {
					backgroundImage: 'url(' + a.bgImageUrl + ')',
					backgroundPosition: focalToPosition( a.focalPoint ),
				};
			}
			var blockProps = be.useBlockProps.save( {
				className:
					'lumena-slide is-valign-' +
					( a.verticalAlign || 'center' ) +
					( a.bgImageUrl ? ' has-bg-image' : '' ) +
					( a.link ? ' has-link' : '' ),
				style: style,
			} );
			var innerBlocksProps = be.useInnerBlocksProps.save( { className: 'lumena-slide__inner' } );
			var ov = a.overlayOpacity
				? el( 'span', {
						className: 'lumena-slide__overlay',
						'aria-hidden': 'true',
						style: { backgroundColor: a.overlayColor, opacity: a.overlayOpacity / 100 },
				  } )
				: null;
			return el( 'div', blockProps, ov, slideLink( a ), el( 'div', innerBlocksProps ) );
		},
	};

	/**
	 * Version 1.2: background layer with image filters (opacity, blur,
	 * grayscale, brightness, contrast). Filters were removed in 1.3; the
	 * migration drops them and keeps every other attribute.
	 */
	var FILTER_ATTRIBUTES = [ 'bgOpacity', 'bgBlur', 'bgGrayscale', 'bgBrightness', 'bgContrast' ];
	/**
	 * Version 1.3–1.17: the overlay was a sibling of the background layer and
	 * covered the whole slide. Same attributes as the current version.
	 */
	var v3 = {
		save: function ( props ) {
			var a = props.attributes;
			var blockProps = be.useBlockProps.save( { className: classes( a ) } );
			var innerBlocksProps = be.useInnerBlocksProps.save( innerProps( a ) );
			return el( 'div', blockProps, backgroundLayer( a ), overlay( a ), slideLink( a ), el( 'div', innerBlocksProps ) );
		},
	};

	var v2 = {
		attributes: Object.assign( {}, v1.attributes, {
			bgSize: { type: 'string', default: 'cover', enum: [ 'cover', 'contain', 'auto', 'custom' ] },
			bgSizeCustom: { type: 'string', default: '100%' },
			bgRepeat: { type: 'string', default: 'no-repeat', enum: [ 'no-repeat', 'repeat', 'repeat-x', 'repeat-y' ] },
			bgScrollEffect: { type: 'string', default: 'none', enum: [ 'none', 'fixed', 'parallax' ] },
			bgParallax: { type: 'number', default: 30 },
			bgZoom: { type: 'string', default: 'none', enum: [ 'none', 'in', 'out' ] },
			bgZoomDuration: { type: 'number', default: 8 },
			bgOpacity: { type: 'number', default: 100 },
			bgBlur: { type: 'number', default: 0 },
			bgGrayscale: { type: 'number', default: 0 },
			bgBrightness: { type: 'number', default: 100 },
			bgContrast: { type: 'number', default: 100 },
			bgMobileImageId: { type: 'number' },
			bgMobileImageUrl: { type: 'string' },
			focalPointMobile: { type: 'object' },
			overlayGradient: { type: 'string', default: '' },
		} ),
		supports: v1.supports,
		save: function ( props ) {
			var a = props.attributes;
			var blockProps = be.useBlockProps.save( { className: classes( a ) } );
			var innerBlocksProps = be.useInnerBlocksProps.save( { className: 'lumena-slide__inner' } );
			return el(
				'div',
				blockProps,
				backgroundLayer( a, true ),
				overlay( a ),
				slideLink( a ),
				el( 'div', innerBlocksProps )
			);
		},
		migrate: function ( attributes ) {
			var next = Object.assign( {}, attributes );
			FILTER_ATTRIBUTES.forEach( function ( key ) {
				delete next[ key ];
			} );
			return next;
		},
	};

	registerBlockType( 'lumena/slide', {
		edit: Edit,
		save: save,
		deprecated: [ v3, v2, v1 ],
	} );
} )( window.wp );
