/**
 * Styles of a block in the editor canvas.
 *
 * The editor previews a device by narrowing the canvas, so media queries
 * would also fire on Desktop when the canvas is narrow: the extensions write
 * the rules of the previewed device directly, scoped to the block.
 */

import { useEffect } from '@wordpress/element';

/**
 * Returns the document that holds a block: the canvas iframe or the page.
 *
 * @param {string} clientId Block client ID.
 * @return {?Document} Document.
 */
function getBlockDocument( clientId ) {
	const frames = document.querySelectorAll( 'iframe[name="editor-canvas"]' );
	for ( const frame of frames ) {
		if ( frame.contentDocument?.getElementById( `block-${ clientId }` ) ) {
			return frame.contentDocument;
		}
	}
	return document.getElementById( `block-${ clientId }` ) ? document : null;
}

/**
 * Keeps a <style> element with declarations for a block in the canvas.
 *
 * @param {string} clientId     Block client ID.
 * @param {string} declarations CSS declarations, empty for none.
 */
export function useCanvasStyle( clientId, declarations ) {
	useEffect( () => {
		if ( ! declarations ) {
			return;
		}
		const doc = getBlockDocument( clientId );
		if ( ! doc ) {
			return;
		}
		const style = doc.createElement( 'style' );
		style.textContent = `#block-${ clientId }{${ declarations }}`;
		doc.head.appendChild( style );
		return () => style.remove();
	}, [ clientId, declarations ] );
}
