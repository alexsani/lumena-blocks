/**
 * Accordion block: opens and closes the items on the front end.
 *
 * Loaded only on the pages with an accordion. The button of an item toggles
 * `aria-expanded` and the panel, which is `hidden="until-found"` when closed
 * so that the find-in-page of the browser opens it (the `beforematch` event).
 * With autoclose, opening an item closes the others of the same accordion.
 */

/**
 * Opens or closes an item.
 *
 * @param {HTMLButtonElement} toggle Button of the item.
 * @param {boolean}           open   Whether to open it.
 */
function setOpen( toggle, open ) {
	const panel = document.getElementById(
		toggle.getAttribute( 'aria-controls' )
	);
	const item = toggle.closest( '.wp-block-lumena-accordion-item' );
	if ( ! panel || ! item ) {
		return;
	}

	toggle.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
	item.classList.toggle( 'is-open', open );
	if ( open ) {
		panel.removeAttribute( 'hidden' );
	} else {
		panel.setAttribute( 'hidden', 'until-found' );
	}

	const accordion = item.closest( '.wp-block-lumena-accordion' );
	if ( open && accordion?.dataset.autoclose === 'true' ) {
		accordion
			.querySelectorAll(
				'.lumena-accordion-item__toggle[aria-expanded="true"]'
			)
			.forEach( ( other ) => {
				if (
					other !== toggle &&
					other.closest( '.wp-block-lumena-accordion' ) === accordion
				) {
					setOpen( other, false );
				}
			} );
	}
}

document.addEventListener( 'click', ( event ) => {
	const toggle = event.target.closest?.( '.lumena-accordion-item__toggle' );
	if ( toggle ) {
		setOpen( toggle, toggle.getAttribute( 'aria-expanded' ) !== 'true' );
	}
} );

// Find in page found text in a closed panel: open its item.
document.addEventListener(
	'beforematch',
	( event ) => {
		const panel = event.target.closest?.( '.lumena-accordion-item__panel' );
		const toggle =
			panel &&
			document.getElementById( panel.getAttribute( 'aria-labelledby' ) );
		if ( toggle ) {
			setOpen( toggle, true );
		}
	},
	true
);
