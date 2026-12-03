/**
 * Mega Menu: opens, closes and places the panels.
 *
 * - Desktop: the panel opens on hover (with a short delay, so it does not
 *   open when the pointer only passes over the item) and on click; with the
 *   "Open on click" option of the Navigation block, only on click. Only one
 *   panel is open at a time.
 * - Keyboard: Enter or Space on the item toggles the panel, Escape closes it
 *   and moves the focus back to the item, leaving the panel with Tab closes it.
 * - The panel is placed under the header (or under the item with "Fit
 *   content" width), so it follows a sticky header that shrinks on scroll.
 * - In the menu overlay of the Navigation block (mobile), the panel opens
 *   below the item, in the flow of the menu.
 */
( function () {
	'use strict';

	var OPEN_DELAY = 80;
	var CLOSE_DELAY = 250;
	var EDGE = 16; // Minimum space from the window edges, in px.

	var items = [];
	var canHover = window.matchMedia && window.matchMedia( '(hover: hover) and (pointer: fine)' );

	function inOverlay( item ) {
		return !! item.closest( '.wp-block-navigation__responsive-container.is-menu-open' );
	}

	/** Element the panel is aligned to vertically: the header bar. */
	function headerOf( item ) {
		return item.closest( 'header' ) || item.closest( '.wp-block-template-part' ) || item.closest( '.wp-block-navigation' ) || item;
	}

	function place( state ) {
		var item = state.item;
		var panel = state.panel;
		panel.style.left = '';
		panel.style.top = '';
		panel.style.width = '';
		panel.style.removeProperty( '--lumena-mega-menu-bridge' );
		if ( inOverlay( item ) ) {
			return;
		}
		var vw = document.documentElement.clientWidth;
		var mode = item.getAttribute( 'data-lumena-width' ) || 'wide';
		var itemRect = item.getBoundingClientRect();
		var top = mode === 'auto' ? itemRect.bottom : headerOf( item ).getBoundingClientRect().bottom;
		var width;
		var left;
		if ( mode === 'full' ) {
			width = vw;
			left = 0;
			panel.style.width = vw + 'px';
		} else {
			width = Math.min( panel.offsetWidth, vw - EDGE * 2 );
			left = mode === 'auto' ? Math.min( Math.max( itemRect.left, EDGE ), vw - width - EDGE ) : ( vw - width ) / 2;
		}
		var parent = panel.offsetParent || document.documentElement;
		var parentRect = parent.getBoundingClientRect();
		panel.style.left = Math.round( left - parentRect.left - parent.clientLeft ) + 'px';
		panel.style.top = Math.round( top - parentRect.top - parent.clientTop ) + 'px';
		// Invisible bridge over the space between the item and the panel, so
		// the pointer can move down to the panel without closing it.
		panel.style.setProperty( '--lumena-mega-menu-bridge', Math.max( 0, Math.round( top - itemRect.bottom ) ) + 'px' );
	}

	function setOpen( state, open, focusToggle ) {
		window.clearTimeout( state.timer );
		state.timer = null;
		if ( open === state.open ) {
			return;
		}
		if ( open ) {
			items.forEach( function ( other ) {
				if ( other !== state ) {
					setOpen( other, false );
				}
			} );
		}
		state.open = open;
		state.item.classList.toggle( 'is-open', open );
		state.toggle.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
		if ( open ) {
			place( state );
		} else if ( focusToggle ) {
			state.toggle.focus();
		}
	}

	function later( state, open ) {
		window.clearTimeout( state.timer );
		state.timer = window.setTimeout( function () {
			setOpen( state, open );
		}, open ? OPEN_DELAY : CLOSE_DELAY );
	}

	function init( item ) {
		var toggle = item.querySelector( ':scope > .lumena-mega-menu__toggle' );
		var panel = item.querySelector( ':scope > .lumena-mega-menu__panel' );
		if ( ! toggle || ! panel ) {
			return;
		}
		var state = { item: item, toggle: toggle, panel: panel, open: false, timer: null };
		var hoverToOpen = item.getAttribute( 'data-lumena-open' ) !== 'click';
		items.push( state );

		toggle.addEventListener( 'click', function () {
			setOpen( state, ! state.open );
		} );

		// The arrow next to a label button is only a sign: a click on it
		// works like a click on the label.
		var icon = item.querySelector( ':scope > .lumena-mega-menu__icon' );
		if ( icon ) {
			icon.addEventListener( 'click', function () {
				setOpen( state, ! state.open );
			} );
		}

		if ( hoverToOpen ) {
			item.addEventListener( 'pointerenter', function ( e ) {
				if ( e.pointerType === 'mouse' && canHover && canHover.matches && ! inOverlay( item ) ) {
					later( state, true );
				}
			} );
			item.addEventListener( 'pointerleave', function ( e ) {
				if ( e.pointerType === 'mouse' && ! inOverlay( item ) ) {
					later( state, false );
				}
			} );
		}

		item.addEventListener( 'keydown', function ( e ) {
			if ( e.key === 'Escape' && state.open ) {
				e.stopPropagation();
				setOpen( state, false, true );
			}
		} );

		item.addEventListener( 'focusout', function ( e ) {
			if ( state.open && e.relatedTarget && ! item.contains( e.relatedTarget ) && ! inOverlay( item ) ) {
				setOpen( state, false );
			}
		} );
	}

	function closeAll() {
		items.forEach( function ( state ) {
			setOpen( state, false );
		} );
	}

	function placeOpen() {
		items.forEach( function ( state ) {
			if ( state.open ) {
				place( state );
			}
		} );
	}

	function start() {
		document.querySelectorAll( '.lumena-mega-menu' ).forEach( init );
		if ( ! items.length ) {
			return;
		}

		// A click outside the open panel closes it.
		document.addEventListener( 'click', function ( e ) {
			items.forEach( function ( state ) {
				if ( state.open && ! state.item.contains( e.target ) ) {
					setOpen( state, false );
				}
			} );
		} );

		// Keep the open panel under the header while the page scrolls (sticky
		// header that shrinks) or the window is resized.
		var frame = null;
		var schedule = function () {
			if ( frame ) {
				return;
			}
			frame = window.requestAnimationFrame( function () {
				frame = null;
				placeOpen();
			} );
		};
		window.addEventListener( 'scroll', schedule, { passive: true } );
		window.addEventListener( 'resize', schedule );

		// Opening or closing the menu overlay of the Navigation block closes the panels.
		document.addEventListener( 'click', function ( e ) {
			if ( e.target.closest && e.target.closest( '.wp-block-navigation__responsive-container-open, .wp-block-navigation__responsive-container-close' ) ) {
				closeAll();
			}
		} );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', start );
	} else {
		start();
	}
} )();
