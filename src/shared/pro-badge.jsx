/**
 * PRO badge: marks the options of the Pro version next to their label.
 */

import { __ } from '@wordpress/i18n';

import { LUMENA_COLOR } from './block-icons';

const STYLE = {
	display: 'inline-block',
	marginInlineStart: '6px',
	padding: '1px 5px',
	borderRadius: '2px',
	background: LUMENA_COLOR,
	color: '#fff',
	fontSize: '9px',
	fontWeight: 600,
	lineHeight: '14px',
	letterSpacing: '0.04em',
	verticalAlign: 'middle',
	textTransform: 'uppercase',
};

/**
 * PRO badge.
 *
 * @return {Element} Badge element.
 */
export default function ProBadge() {
	return (
		<span
			style={ STYLE }
			title={ __( 'Lumena Blocks Pro', 'lumena-blocks' ) }
		>
			{ __( 'Pro', 'lumena-blocks' ) }
		</span>
	);
}

/**
 * Text label of a Pro option, for controls that accept only text, such as
 * the options of a select.
 *
 * @param {string} label Option label.
 * @return {string} Label with the PRO tag.
 */
export const proLabel = ( label ) =>
	`${ label } · ${ __( 'PRO', 'lumena-blocks' ) }`;
