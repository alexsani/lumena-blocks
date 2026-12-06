/**
 * Accordion block: editor registration.
 *
 * The block is dynamic: render.php builds its markup on the server. The save
 * function stores the items only, which render.php receives as $content.
 */

import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';

import { blockIcons } from '../../shared/block-icons';
import Edit from './edit';
import metadata from './block.json';
import './style.scss';
import './editor.scss';

registerBlockType( metadata.name, {
	icon: blockIcons.accordion,
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );
