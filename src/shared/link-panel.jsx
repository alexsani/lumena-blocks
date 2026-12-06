/**
 * Link panel: the link settings shared by the blocks.
 *
 * A block that uses it declares these attributes in its block.json and
 * renders the link with lumena_blocks_link() (includes/helpers.php):
 *
 *     "url": { "type": "string", "default": "" },
 *     "opensInNewTab": { "type": "boolean", "default": false },
 *     "noFollow": { "type": "boolean", "default": false }
 */

import { __ } from '@wordpress/i18n';
import { URLInput } from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';

/**
 * Link settings, for the Settings tab of the block inspector.
 *
 * @param {Object}   props               Component props.
 * @param {Object}   props.attributes    Block attributes: url, opensInNewTab and noFollow.
 * @param {Function} props.setAttributes Updates the attributes.
 * @param {string}   [props.help]        Help shown under the URL field.
 * @return {Element} Panel.
 */
export default function LinkPanel( { attributes, setAttributes, help } ) {
	const { url, opensInNewTab, noFollow } = attributes;

	return (
		<PanelBody title={ __( 'Link', 'lumena-blocks' ) } initialOpen={ !! url }>
			<div style={ { display: 'grid', gap: '16px' } }>
				<URLInput
					label={ __( 'URL', 'lumena-blocks' ) }
					value={ url }
					onChange={ ( value ) => setAttributes( { url: value } ) }
					__nextHasNoMarginBottom
				/>
				{ help && (
					<p
						style={ {
							margin: 0,
							fontSize: '12px',
							color: '#757575',
						} }
					>
						{ help }
					</p>
				) }
				<ToggleControl
					label={ __( 'Open in new tab', 'lumena-blocks' ) }
					help={
						opensInNewTab
							? __(
									'Screen readers announce that the link opens in a new tab.',
									'lumena-blocks'
							  )
							: undefined
					}
					checked={ !! opensInNewTab }
					disabled={ ! url }
					onChange={ ( value ) =>
						setAttributes( { opensInNewTab: value } )
					}
					__nextHasNoMarginBottom
				/>
				<ToggleControl
					label={ __( 'Nofollow', 'lumena-blocks' ) }
					help={ __(
						'Asks search engines not to follow the link.',
						'lumena-blocks'
					) }
					checked={ !! noFollow }
					disabled={ ! url }
					onChange={ ( value ) => setAttributes( { noFollow: value } ) }
					__nextHasNoMarginBottom
				/>
			</div>
		</PanelBody>
	);
}
