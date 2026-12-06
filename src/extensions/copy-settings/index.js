/**
 * Copy and paste of the settings of the blocks of Lumena Blocks.
 *
 * The block options menu (⋮) gets Copy Lumena settings and Paste Lumena
 * settings. They copy the style settings of a block (icons and their colors,
 * responsive values, shadow, position, visibility, spacing, colors, border,
 * typography) but not its content (titles, labels, links, the icon of the
 * Icon block). The settings are kept in the browser, so they can be pasted
 * in another page too, and pasted in all the selected blocks at once. Only
 * the settings that the target block has are pasted.
 */

import { __, sprintf } from '@wordpress/i18n';
import {
	BlockSettingsMenuControls,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { store as blocksStore } from '@wordpress/blocks';
import { MenuItem } from '@wordpress/components';
import { createHigherOrderComponent } from '@wordpress/compose';
import { useDispatch, useSelect } from '@wordpress/data';
import { useState } from '@wordpress/element';
import { addFilter } from '@wordpress/hooks';
import { copy as copyIcon } from '@wordpress/icons';
import { Path, SVG } from '@wordpress/primitives';

import { isOwnBlock } from '../../shared/blocks';

/**
 * Key of the copied settings in the local storage of the browser.
 */
const STORAGE_KEY = 'lumena-blocks-settings';

/**
 * Attributes that are content, not settings: they are never copied.
 */
const CONTENT_ATTRIBUTES = [
	'title',
	'label',
	'url',
	'opensInNewTab',
	'noFollow',
	'openByDefault',
	'titleIcon',
	'icon',
	'set',
	'proMediaId',
	'proSvg',
	'content',
	'anchor',
	'className',
	'lock',
	'metadata',
];

/**
 * Paste icon: a clipboard, in the style of the copy icon of WordPress.
 */
const pasteIcon = (
	<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
		<Path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M9 3.5h6a1 1 0 0 1 1 1V5h1.5A1.5 1.5 0 0 1 19 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-12A1.5 1.5 0 0 1 6.5 5H8v-.5a1 1 0 0 1 1-1zM8 6.5H6.5v12h11v-12H16V7a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1zm1.5-1.5v1.5h5V5z"
		/>
	</SVG>
);

/**
 * Reads the copied settings.
 *
 * @return {?{blockName: string, attributes: Object}} Copied settings.
 */
function readCopied() {
	try {
		return JSON.parse( window.localStorage.getItem( STORAGE_KEY ) );
	} catch {
		return null;
	}
}

/**
 * Menu items of the block options.
 *
 * @param {Object}   props                   Component props.
 * @param {string[]} props.selectedClientIds Selected blocks.
 * @param {Function} props.onClose           Closes the menu.
 * @return {?Element} Menu items.
 */
function CopySettingsMenu( { selectedClientIds, onClose } ) {
	const { blocks, getBlockType } = useSelect(
		( select ) => ( {
			blocks: select( blockEditorStore )
				.getBlocksByClientId( selectedClientIds )
				.filter( ( block ) => block && isOwnBlock( block.name ) ),
			getBlockType: select( blocksStore ).getBlockType,
		} ),
		[ selectedClientIds ]
	);
	const { updateBlockAttributes } = useDispatch( blockEditorStore );
	const { createSuccessNotice } = useDispatch( 'core/notices' );
	const [ copied, setCopied ] = useState( readCopied );

	if ( ! blocks.length ) {
		return null;
	}

	const copy = () => {
		const [ block ] = blocks;
		const attributes = {};
		Object.keys( getBlockType( block.name )?.attributes || {} ).forEach(
			( key ) => {
				if ( ! CONTENT_ATTRIBUTES.includes( key ) ) {
					// null marks a setting that is not set: pasting removes it.
					attributes[ key ] = block.attributes[ key ] ?? null;
				}
			}
		);
		const data = { blockName: block.name, attributes };
		window.localStorage.setItem( STORAGE_KEY, JSON.stringify( data ) );
		setCopied( data );
		createSuccessNotice(
			sprintf(
				/* translators: %s: block title, such as Accordion. */
				__( 'Settings of the %s block copied.', 'lumena-blocks' ),
				getBlockType( block.name )?.title
			),
			{ type: 'snackbar' }
		);
		onClose();
	};

	const paste = () => {
		// One update for all the blocks, so a single undo restores them.
		const byBlock = {};
		blocks.forEach( ( block ) => {
			const known = getBlockType( block.name )?.attributes || {};
			byBlock[ block.clientId ] = {};
			Object.entries( copied.attributes ).forEach( ( [ key, value ] ) => {
				if ( key in known && ! CONTENT_ATTRIBUTES.includes( key ) ) {
					byBlock[ block.clientId ][ key ] = value ?? undefined;
				}
			} );
		} );
		updateBlockAttributes( Object.keys( byBlock ), byBlock, {
			uniqueByBlock: true,
		} );
		createSuccessNotice(
			blocks.length > 1
				? sprintf(
						/* translators: %d: number of blocks. */
						__( 'Settings pasted in %d blocks.', 'lumena-blocks' ),
						blocks.length
					)
				: __( 'Settings pasted.', 'lumena-blocks' ),
			{ type: 'snackbar' }
		);
		onClose();
	};

	return (
		// No group of its own: the slot is already in a group of the menu.
		<>
			{ 1 === blocks.length && (
				<MenuItem icon={ copyIcon } onClick={ copy }>
					{ __( 'Copy Lumena settings', 'lumena-blocks' ) }
				</MenuItem>
			) }
			<MenuItem
				icon={ pasteIcon }
				onClick={ paste }
				disabled={ ! copied?.attributes }
				info={
					copied?.blockName
						? sprintf(
								/* translators: %s: block title, such as Accordion. */
								__( 'Copied from: %s', 'lumena-blocks' ),
								getBlockType( copied.blockName )?.title ||
									copied.blockName
							)
						: undefined
				}
			>
				{ __( 'Paste Lumena settings', 'lumena-blocks' ) }
			</MenuItem>
		</>
	);
}

/**
 * Adds the menu items, once: from the selected block, or from the first
 * block of Lumena Blocks of a multiple selection.
 */
const withCopySettings = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const isMenuOwner = useSelect(
			( select ) => {
				if ( ! isOwnBlock( props.name ) ) {
					return false;
				}
				const store = select( blockEditorStore );
				const ids = store.getSelectedBlockClientIds();
				return (
					ids.find( ( id ) =>
						isOwnBlock( store.getBlockName( id ) )
					) === props.clientId
				);
			},
			[ props.name, props.clientId ]
		);

		return (
			<>
				<BlockEdit { ...props } />
				{ isMenuOwner && (
					<BlockSettingsMenuControls>
						{ ( menuProps ) => (
							<CopySettingsMenu { ...menuProps } />
						) }
					</BlockSettingsMenuControls>
				) }
			</>
		);
	},
	'withLumenaCopySettings'
);

addFilter(
	'editor.BlockEdit',
	'lumena-blocks/copy-settings',
	withCopySettings
);
