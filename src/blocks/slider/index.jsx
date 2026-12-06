/**
 * Slider block: editor registration.
 *
 * The block is dynamic: render.php builds its markup on the server. The save
 * function stores the inner blocks only, which render.php receives as
 * $content.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-registration/
 */

import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';

import { blockIcons } from '../../shared/block-icons';
import Edit from './edit';
import metadata from './block.json';
import './style.scss';

registerBlockType( metadata.name, {
	icon: blockIcons.slider,
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );
