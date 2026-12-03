/**
 * Mega Menu block, editor.
 *
 * The item is edited like a Navigation Link (label typed in place). The
 * panel content is a template part of the "Menu" area: it is chosen or
 * created in the block settings and edited in the Site Editor. While the item
 * is selected, a preview of the panel is shown below it.
 */
( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useState = wp.element.useState;
	var useMemo = wp.element.useMemo;
	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	var be = wp.blockEditor;
	var c = wp.components;
	var useSelect = wp.data.useSelect;
	var useDispatch = wp.data.useDispatch;

	var AREA = 'menu';
	var PATTERN_BLOCK_TYPE = 'core/template-part/menu';

	var WIDTHS = {
		content: { label: __( 'Content width', 'lumena-blocks' ), preview: 760 },
		wide: { label: __( 'Wide width', 'lumena-blocks' ), preview: 1200 },
		full: { label: __( 'Full width', 'lumena-blocks' ), preview: 1400 },
		auto: { label: __( 'Fit content, below the item', 'lumena-blocks' ), preview: 600 },
	};

	function chevron() {
		return el(
			'span',
			{ className: 'lumena-mega-menu__icon', 'aria-hidden': 'true' },
			el(
				'svg',
				{ xmlns: 'http://www.w3.org/2000/svg', width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none' },
				el( 'path', { d: 'M1.5 4L6 8l4.5-4', strokeWidth: 1.5 } )
			)
		);
	}

	function stripTags( html ) {
		var div = document.createElement( 'div' );
		div.innerHTML = html || '';
		return ( div.textContent || '' ).trim();
	}

	/** Template parts of the "Menu" area and the patterns made for it. */
	function useMenuData() {
		return useSelect( function ( select ) {
			var core = select( 'core' );
			var parts = core.getEntityRecords( 'postType', 'wp_template_part', { per_page: -1 } );
			var patterns = core.getBlockPatterns ? core.getBlockPatterns() : [];
			return {
				slugs: ( parts || [] ).map( function ( p ) {
					return p.slug;
				} ),
				parts: parts
					? parts.filter( function ( p ) {
							return p.area === AREA;
					  } )
					: null,
				patterns: ( patterns || [] ).filter( function ( p ) {
					return ( p.blockTypes || [] ).indexOf( PATTERN_BLOCK_TYPE ) !== -1;
				} ),
			};
		}, [] );
	}

	function partTitle( part ) {
		return ( part.title && ( part.title.rendered || part.title.raw ) ) || part.slug;
	}

	function siteEditorLink( part ) {
		return 'site-editor.php?p=' + encodeURIComponent( '/wp_template_part/' + part.id ) + '&canvas=edit';
	}

	/** Window to create a new menu template part from a pattern, or blank. */
	function CreateModal( props ) {
		var parsed = useMemo(
			function () {
				return props.patterns.map( function ( p ) {
					return Object.assign( {}, p, { blocks: wp.blocks.parse( p.content ) } );
				} );
			},
			[ props.patterns ]
		);
		var List = be.__experimentalBlockPatternsList;

		return el(
			c.Modal,
			{
				title: __( 'Create mega menu content', 'lumena-blocks' ),
				onRequestClose: props.onClose,
				size: 'large',
				className: 'lumena-mega-menu-create',
			},
			el(
				'p',
				null,
				__( 'Start from a layout and change it in the Site Editor, or start blank.', 'lumena-blocks' )
			),
			props.busy && el( c.Spinner ),
			List && parsed.length
				? el( List, {
						blockPatterns: parsed,
						shownPatterns: parsed,
						label: __( 'Mega menu layouts', 'lumena-blocks' ),
						onClickPattern: function ( pattern ) {
							props.onCreate( pattern.content );
						},
				  } )
				: null,
			el(
				'div',
				{ className: 'lumena-mega-menu-create__actions' },
				el(
					c.Button,
					{
						variant: 'secondary',
						disabled: props.busy,
						onClick: function () {
							props.onCreate( '' );
						},
					},
					__( 'Start blank', 'lumena-blocks' )
				)
			)
		);
	}

	function Edit( props ) {
		var a = props.attributes;
		var setAttributes = props.setAttributes;
		var anchorState = useState( null );
		var anchor = anchorState[ 0 ];
		var modalState = useState( false );
		var busyState = useState( false );
		var data = useMenuData();
		var saveEntityRecord = useDispatch( 'core' ).saveEntityRecord;
		var createErrorNotice = useDispatch( 'core/notices' ).createErrorNotice;

		var part =
			data.parts && a.menuSlug
				? data.parts.filter( function ( p ) {
						return p.slug === a.menuSlug;
				  } )[ 0 ]
				: null;
		var raw = part && part.content ? ( typeof part.content === 'string' ? part.content : part.content.raw ) : '';
		var previewBlocks = useMemo(
			function () {
				return raw ? wp.blocks.parse( raw ) : [];
			},
			[ raw ]
		);

		function createPart( content ) {
			var title = stripTags( a.label ) || __( 'Mega menu', 'lumena-blocks' );
			var base = wp.url.cleanForSlug( title ) || 'mega-menu';
			var taken = data.slugs;
			var slug = base;
			for ( var n = 2; taken.indexOf( slug ) !== -1; n++ ) {
				slug = base + '-' + n;
			}
			busyState[ 1 ]( true );
			saveEntityRecord(
				'postType',
				'wp_template_part',
				{ slug: slug, title: title, area: AREA, content: content },
				{ throwOnError: true }
			)
				.then( function ( record ) {
					setAttributes( { menuSlug: record.slug } );
					modalState[ 1 ]( false );
				} )
				.catch( function ( error ) {
					createErrorNotice( ( error && error.message ) || __( 'The menu content could not be created.', 'lumena-blocks' ), {
						type: 'snackbar',
					} );
				} )
				.finally( function () {
					busyState[ 1 ]( false );
				} );
		}

		var blockProps = be.useBlockProps( {
			ref: anchorState[ 1 ],
			className: 'wp-block-navigation-item lumena-mega-menu is-width-' + ( a.width || 'wide' ) + ( props.isSelected ? ' is-open' : '' ),
		} );

		var partOptions = [
			{
				label: data.parts === null ? __( 'Loading…', 'lumena-blocks' ) : __( '— Select —', 'lumena-blocks' ),
				value: '',
			},
		].concat(
			( data.parts || [] ).map( function ( p ) {
				return { label: partTitle( p ), value: p.slug };
			} )
		);
		if ( a.menuSlug && data.parts && ! part ) {
			partOptions.push( { label: sprintf( __( '%s (not found)', 'lumena-blocks' ), a.menuSlug ), value: a.menuSlug } );
		}

		var contentPanel = el(
			c.PanelBody,
			{ title: __( 'Menu content', 'lumena-blocks' ), initialOpen: true },
			el( c.SelectControl, {
				label: __( 'Content', 'lumena-blocks' ),
				help: __( 'A template part of the "Menu" area. The same content can be used by more items.', 'lumena-blocks' ),
				value: a.menuSlug,
				options: partOptions,
				onChange: function ( v ) {
					setAttributes( { menuSlug: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			el(
				'div',
				{ className: 'lumena-mega-menu-actions' },
				el(
					c.Button,
					{
						variant: 'secondary',
						onClick: function () {
							modalState[ 1 ]( true );
						},
					},
					__( 'Create new', 'lumena-blocks' )
				),
				part &&
					el(
						c.Button,
						{ variant: 'secondary', href: siteEditorLink( part ), target: '_blank' },
						__( 'Edit content', 'lumena-blocks' )
					)
			)
		);

		var settingsPanel = el(
			c.PanelBody,
			{ title: __( 'Settings', 'lumena-blocks' ), initialOpen: true },
			el(
				'div',
				{ className: 'lumena-mega-menu-url' },
				el( be.URLInput, {
					label: __( 'Link (optional)', 'lumena-blocks' ),
					value: a.url,
					onChange: function ( url ) {
						setAttributes( { url: url } );
					},
					__nextHasNoMarginBottom: true,
				} ),
				el(
					'p',
					{ className: 'components-base-control__help' },
					__( 'With a link, the label opens the page and the arrow opens the panel.', 'lumena-blocks' )
				)
			),
			el( c.SelectControl, {
				label: __( 'Panel width', 'lumena-blocks' ),
				value: a.width,
				options: Object.keys( WIDTHS ).map( function ( key ) {
					return { label: WIDTHS[ key ].label, value: key };
				} ),
				onChange: function ( v ) {
					setAttributes( { width: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			el( 'div', { style: { height: '16px' } } ),
			el( c.SelectControl, {
				label: __( 'On mobile', 'lumena-blocks' ),
				help: a.url ? undefined : __( 'Going to the link needs a link.', 'lumena-blocks' ),
				value: a.url ? a.mobile : 'expand',
				disabled: ! a.url,
				options: [
					{ label: __( 'Open the panel below the item', 'lumena-blocks' ), value: 'expand' },
					{ label: __( 'Go to the link', 'lumena-blocks' ), value: 'link' },
				],
				onChange: function ( v ) {
					setAttributes( { mobile: v } );
				},
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} )
		);

		var width = ( WIDTHS[ a.width ] || WIDTHS.wide ).preview;
		var preview =
			props.isSelected &&
			anchor &&
			! modalState[ 0 ] &&
			el(
				c.Popover,
				{
					anchor: anchor,
					placement: 'bottom',
					shift: true,
					focusOnMount: false,
					animate: false,
					className: 'lumena-mega-menu-preview',
				},
				el(
					'div',
					{ className: 'lumena-mega-menu-preview__body', style: { width: 'min(' + width + 'px, 80vw)' } },
					part && previewBlocks.length
						? el( be.BlockPreview, { blocks: previewBlocks, viewportWidth: width } )
						: el(
								'p',
								{ className: 'lumena-mega-menu-preview__empty' },
								part
									? __( 'This menu content is empty. Add blocks to it in the Site Editor.', 'lumena-blocks' )
									: __( 'Choose or create the content of the panel in the block settings.', 'lumena-blocks' )
						  ),
					part &&
						el(
							'div',
							{ className: 'lumena-mega-menu-preview__bar' },
							el( 'span', null, partTitle( part ) ),
							el(
								c.Button,
								{ variant: 'link', href: siteEditorLink( part ), target: '_blank' },
								__( 'Edit content', 'lumena-blocks' )
							)
						)
				)
			);

		return el(
			Fragment,
			null,
			el( be.InspectorControls, null, contentPanel, settingsPanel ),
			el(
				'li',
				blockProps,
				el(
					'span',
					{ className: 'wp-block-navigation-item__content lumena-mega-menu__toggle' },
					el( be.RichText, {
						tagName: 'span',
						className: 'wp-block-navigation-item__label',
						value: a.label,
						onChange: function ( v ) {
							setAttributes( { label: v } );
						},
						placeholder: __( 'Add text…', 'lumena-blocks' ),
						allowedFormats: [ 'core/bold', 'core/italic' ],
						withoutInteractiveFormatting: true,
						'aria-label': __( 'Mega menu label', 'lumena-blocks' ),
					} )
				),
				chevron(),
				preview
			),
			modalState[ 0 ] &&
				el( CreateModal, {
					patterns: data.patterns,
					busy: busyState[ 0 ],
					onCreate: createPart,
					onClose: function () {
						modalState[ 1 ]( false );
					},
				} )
		);
	}

	wp.blocks.registerBlockType( 'lumena/mega-menu', {
		edit: Edit,
		save: function () {
			return null;
		},
		// Name in the List View and the breadcrumb: the label of the item.
		__experimentalLabel: function ( attributes ) {
			return stripTags( attributes.label ) || undefined;
		},
		transforms: {
			from: [
				{
					type: 'block',
					blocks: [ 'core/navigation-link', 'core/navigation-submenu' ],
					transform: function ( attributes ) {
						return wp.blocks.createBlock( 'lumena/mega-menu', {
							label: attributes.label || '',
							url: attributes.url || '',
						} );
					},
				},
			],
		},
	} );
} )( window.wp );
