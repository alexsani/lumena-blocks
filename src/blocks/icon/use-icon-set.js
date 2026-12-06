/**
 * Loads icon sets in the editor.
 *
 * A set is fetched the first time a block or the picker needs it, then kept
 * in memory for the whole editor session: every Icon block shares the same
 * request. The JSON file is static, so the browser caches it too.
 */

import { useEffect, useState } from '@wordpress/element';

/**
 * Requests in progress or done, by set URL.
 *
 * @type {Map<string, Promise<Object>>}
 */
const requests = new Map();

/**
 * Loaded sets, by set URL, for synchronous reads.
 *
 * @type {Map<string, Object>}
 */
const loaded = new Map();

/**
 * Fetches a set once.
 *
 * @param {string} url Set URL.
 * @return {Promise<Object>} Set data: attributes, icons and tags.
 */
function fetchSet( url ) {
	if ( ! requests.has( url ) ) {
		requests.set(
			url,
			window
				.fetch( url )
				.then( ( response ) => {
					if ( ! response.ok ) {
						throw new Error( response.statusText );
					}
					return response.json();
				} )
				.then( ( data ) => {
					loaded.set( url, data );
					return data;
				} )
				.catch( ( error ) => {
					// Allow a new attempt the next time the set is needed.
					requests.delete( url );
					throw error;
				} )
		);
	}
	return requests.get( url );
}

/**
 * Returns the icon sets registered on the server: slug, label and URL.
 *
 * They are printed before the editor script by includes/icons.php.
 *
 * @return {Array<{slug: string, label: string, url: string}>} Icon sets.
 */
export function getIconSets() {
	return window.lumenaBlocksIconSets || [];
}

/**
 * Returns the data of an icon set, loading it if needed.
 *
 * @param {string} slug Set slug.
 * @return {{status: string, data: ?Object}} Status (`loading`, `ready`,
 *         `error` or `missing` for a set that is not registered) and data.
 */
export function useIconSet( slug ) {
	const sets = getIconSets();
	const url = sets.find( ( set ) => set.slug === slug )?.url;
	const [ state, setState ] = useState( () =>
		url && loaded.has( url )
			? { status: 'ready', data: loaded.get( url ) }
			: { status: url ? 'loading' : 'missing', data: null }
	);

	useEffect( () => {
		if ( ! url ) {
			setState( { status: 'missing', data: null } );
			return;
		}
		if ( loaded.has( url ) ) {
			setState( { status: 'ready', data: loaded.get( url ) } );
			return;
		}
		let active = true;
		setState( { status: 'loading', data: null } );
		fetchSet( url ).then(
			( data ) => active && setState( { status: 'ready', data } ),
			() => active && setState( { status: 'error', data: null } )
		);
		return () => {
			active = false;
		};
	}, [ url ] );

	return state;
}
