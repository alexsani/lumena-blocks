/**
 * Slider block: editor interface.
 *
 * Pro controls are added by the Pro add-on with the `editor.BlockEdit`
 * filter, so this component holds the free features only.
 */

import { useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';

import './editor.scss';

/**
 * Renders the block and its inner blocks in the editor.
 *
 * @return {Element} Block element.
 */
export default function Edit() {
	const innerBlocksProps = useInnerBlocksProps( useBlockProps() );

	return <div { ...innerBlocksProps } />;
}
