/**
 * Blocks of Lumena Blocks.
 */

/**
 * Whether a block is one of Lumena Blocks. The block extensions add their
 * attributes and controls only to these blocks, never to core blocks or to
 * the blocks of other plugins. Keep it in sync with
 * lumena_blocks_is_own_block() in includes/helpers.php.
 *
 * @param {*} name Block name, such as `lumena/icon`.
 * @return {boolean} Whether it is a block of Lumena Blocks.
 */
export const isOwnBlock = ( name ) =>
	'string' === typeof name && name.startsWith( 'lumena/' );
