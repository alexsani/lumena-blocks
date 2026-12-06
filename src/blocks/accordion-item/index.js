/**
 * Accordion item block: editor registration.
 *
 * The block is dynamic: render.php builds its markup on the server. The save
 * function stores the content of the panel only.
 */

import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';

import { blockIcons } from '../../shared/block-icons';
import Edit from './edit';
import metadata from './block.json';

registerBlockType( metadata.name, {
	icon: blockIcons.accordionItem,
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );
