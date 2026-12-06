/**
 * Icon block: editor registration.
 *
 * The block is dynamic: render.php builds the SVG on the server from the
 * set files, so the saved content holds only the set and the icon name.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-registration/
 */

import { registerBlockType } from '@wordpress/blocks';

import { blockIcons } from '../../shared/block-icons';
import Edit from './edit';
import metadata from './block.json';

registerBlockType( metadata.name, {
	icon: blockIcons.icon,
	edit: Edit,
} );
