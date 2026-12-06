/**
 * Pro editor controls of the free blocks.
 *
 * Each entry of `controls` maps a block name to a component that receives the
 * block edit props and renders its Pro controls, usually inside
 * <InspectorControls>. The attributes it edits are declared in
 * lumena_blocks_pro_attributes() (includes/pro/pro.php).
 */

import { addFilter } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';

import { CustomIconControls } from './icon';

/**
 * Pro controls by block name.
 *
 * @type {Object<string, Function>}
 */
const controls = {
	'lumena/icon': CustomIconControls,
};

/**
 * Adds the Pro controls after the free edit interface of the block.
 */
const withProControls = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const Controls = controls[ props.name ];

		if ( ! Controls ) {
			return <BlockEdit { ...props } />;
		}

		return (
			<>
				<BlockEdit { ...props } />
				{ props.isSelected && <Controls { ...props } /> }
			</>
		);
	},
	'withLumenaProControls'
);

addFilter( 'editor.BlockEdit', 'lumena-blocks/pro-controls', withProControls );
