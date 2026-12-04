/**
 * Entrance animation: adds .is-animated to the blocks with .lumena-animate
 * when they scroll into view (see style.css).
 */
( function () {
	'use strict';

	var COVER_BACKGROUND = /(^|\s)wp-block-cover__(background|image-background|video-background|embed-background)(\s|$)/;

	function classOf( element ) {
		return element.getAttribute( 'class' ) || '';
	}

	/** The inner blocks animated one after the other, as selected by style.css. */
	function staggerItems( root ) {
		var items = [];
		Array.prototype.forEach.call( root.children, function ( child ) {
			if ( classOf( child ).indexOf( '__inner-container' ) !== -1 ) {
				Array.prototype.push.apply( items, child.children );
			} else if ( ! COVER_BACKGROUND.test( classOf( child ) ) ) {
				items.push( child );
			}
		} );
		return items;
	}

	/** A time custom property of the block, in milliseconds. */
	function readTime( style, name ) {
		var value = style.getPropertyValue( name ).trim();
		var number = parseFloat( value ) || 0;
		return /[^m]s$/.test( value ) ? number * 1000 : number;
	}

	/** Once the animation is over, the block gets back its own transitions. */
	function finishLater( root, count ) {
		var style = window.getComputedStyle( root );
		var total =
			readTime( style, '--lumena-animate-delay' ) +
			readTime( style, '--lumena-animate-duration' ) +
			Math.max( 0, count - 1 ) * readTime( style, '--lumena-animate-stagger' ) +
			100;
		window.setTimeout( function () {
			root.classList.add( 'is-animate-done' );
		}, total );
	}

	function init() {
		var blocks = document.querySelectorAll( '.lumena-animate' );
		if ( ! blocks.length ) {
			return;
		}

		var counts = new WeakMap();
		Array.prototype.forEach.call( blocks, function ( root ) {
			var count = 1;
			if ( root.classList.contains( 'has-animate-stagger' ) ) {
				var items = staggerItems( root );
				items.forEach( function ( item, i ) {
					item.style.setProperty( '--lumena-i', i );
				} );
				count = items.length;
			}
			counts.set( root, count );
		} );

		if ( ! ( 'IntersectionObserver' in window ) ) {
			Array.prototype.forEach.call( blocks, function ( root ) {
				root.classList.add( 'is-animated', 'is-animate-done' );
			} );
			return;
		}

		var observer = new IntersectionObserver(
			function ( entries ) {
				entries.forEach( function ( entry ) {
					var root = entry.target;
					var repeat = root.classList.contains( 'is-animate-repeat' );
					if ( entry.isIntersecting ) {
						root.classList.add( 'is-animated' );
						if ( ! repeat ) {
							observer.unobserve( root );
							finishLater( root, counts.get( root ) );
						}
					} else if ( repeat ) {
						root.classList.remove( 'is-animated' );
					}
				} );
			},
			{ rootMargin: '0px 0px -10% 0px', threshold: 0 }
		);

		Array.prototype.forEach.call( blocks, function ( root ) {
			observer.observe( root );
		} );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', init );
	} else {
		init();
	}
} )();
