( function () {
	'use strict';

	var reducedMotion =
		window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

	var SWIPE_THRESHOLD = 50;
	var WHEEL_THRESHOLD = 30;

	function bool( v ) {
		return v === 'true';
	}

	/** Index in 0..n-1, also for negative values. */
	function wrap( i, n ) {
		return ( ( i % n ) + n ) % n;
	}

	/**
	 * Images of a slide that is not shown yet are deferred on the server (see
	 * lumena_slider_defer_images()): the background image values wait in
	 * data-lumena-bg-style and the image sources in data-lumena-src and
	 * data-lumena-srcset. This puts them back, so the browser loads them.
	 */
	function loadImages( slide ) {
		if ( ! slide.hasAttribute( 'data-lumena-lazy' ) ) {
			return;
		}
		slide.removeAttribute( 'data-lumena-lazy' );
		slide.querySelectorAll( '[data-lumena-bg-style]' ).forEach( function ( layer ) {
			layer.style.cssText += ';' + layer.getAttribute( 'data-lumena-bg-style' );
			layer.removeAttribute( 'data-lumena-bg-style' );
		} );
		slide.querySelectorAll( 'img[data-lumena-src], img[data-lumena-srcset]' ).forEach( function ( img ) {
			// srcset first, so the browser does not fetch src before it knows the candidates.
			if ( img.hasAttribute( 'data-lumena-srcset' ) ) {
				img.setAttribute( 'srcset', img.getAttribute( 'data-lumena-srcset' ) );
				img.removeAttribute( 'data-lumena-srcset' );
			}
			if ( img.hasAttribute( 'data-lumena-src' ) ) {
				img.setAttribute( 'src', img.getAttribute( 'data-lumena-src' ) );
				img.removeAttribute( 'data-lumena-src' );
			}
		} );
	}

	function createButton( cls, label, html ) {
		var b = document.createElement( 'button' );
		b.type = 'button';
		b.className = cls;
		b.setAttribute( 'aria-label', label );
		b.innerHTML = html;
		return b;
	}

	var ICON_PREV =
		'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg>';
	var ICON_NEXT =
		'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.6 5.4 10 4l8 8-8 8-1.4-1.4 6.6-6.6z"/></svg>';

	/**
	 * Navigation placement, shared logic with the editor preview.
	 * s: { aH, aV, aOut, dH, dV }  o: { arrows, dots, carousel }
	 * Returns containers { where, h, v, items } where "where" is
	 * inside (over the slides), gutter (side padding), before or after.
	 * Arrows and dots in the same position share one container (grouped).
	 */
	function navPlan( s, o ) {
		var list = [];
		var map = {};
		function arrowsWhere() {
			if ( ! s.aOut ) {
				return 'inside';
			}
			if ( s.aH === 'apart' || ( s.aV === 'center' && s.aH !== 'center' ) ) {
				return 'gutter';
			}
			if ( s.aV === 'top' ) {
				return 'before';
			}
			if ( s.aV === 'bottom' ) {
				return 'after';
			}
			return 'inside';
		}
		var grouped = o.arrows && o.dots && s.aH !== 'apart' && s.aH === s.dH && s.aV === s.dV;
		var aw = arrowsWhere();
		var dw = grouped ? aw : o.carousel ? ( s.dV === 'top' ? 'before' : 'after' ) : 'inside';
		function put( where, h, v, item ) {
			var key = where + '|' + h + '|' + v;
			if ( ! map[ key ] ) {
				map[ key ] = { where: where, h: h, v: v, items: [] };
				list.push( map[ key ] );
			}
			map[ key ].items.push( item );
		}
		if ( o.arrows ) {
			put( aw, s.aH === 'apart' ? 'left' : s.aH, s.aV, 'prev' );
		}
		if ( o.dots ) {
			put( dw, s.dH, s.dV, 'dots' );
		}
		if ( o.arrows ) {
			put( aw, s.aH === 'apart' ? 'right' : s.aH, s.aV, 'next' );
		}
		return list;
	}

	/** Navigation settings from data-nav: arrows H, V, outside (1/0), dots H, V. */
	function readNav( root, isCarousel ) {
		var parts = ( root.dataset.nav || '' ).split( ',' );
		if ( parts.length === 5 ) {
			return { aH: parts[ 0 ], aV: parts[ 1 ], aOut: parts[ 2 ] === '1', dH: parts[ 3 ], dV: parts[ 4 ] };
		}
		return { aH: 'apart', aV: 'center', aOut: isCarousel, dH: 'center', dV: 'bottom' };
	}

	function initSlider( root ) {
		if ( root.dataset.lumenaReady ) {
			return;
		}
		root.dataset.lumenaReady = '1';

		var viewport = root.querySelector( '.lumena-slider__viewport' );
		var track = root.querySelector( '.lumena-slider__track' );
		if ( ! viewport || ! track ) {
			return;
		}
		var slides = Array.prototype.filter.call( track.children, function ( n ) {
			return n.classList.contains( 'lumena-slide' );
		} );
		var count = slides.length;
		if ( ! count ) {
			return;
		}

		var isCarousel = root.dataset.mode === 'carousel';

		var opts = {
			effect: isCarousel ? 'slide' : root.dataset.effect || 'slide',
			scroll: isCarousel ? Math.max( 1, parseInt( root.dataset.scroll, 10 ) || 1 ) : 1,
			autoplay: bool( root.dataset.autoplay ) && ! reducedMotion && count > 1,
			interval: Math.max( 1000, parseInt( root.dataset.interval, 10 ) || 5000 ),
			pauseOnHover: bool( root.dataset.pauseOnHover ),
			loop: bool( root.dataset.loop ),
			arrows: bool( root.dataset.arrows ),
			dots: bool( root.dataset.dots ),
			wheel: bool( root.dataset.wheel ),
		};

		// Stacked effects (all but "slide") animate each slide in place: the
		// outgoing slide keeps an "is-leaving" state for the transition time.
		var isStacked = opts.effect !== 'slide';
		var speed = Math.max( 0, parseInt( root.dataset.speed, 10 ) || 500 );
		var leavingTimer = null;

		// "Auto (each slide)" height: the viewport follows the visible slides.
		var autoHeight = root.classList.contains( 'is-height-slide' );

		/*
		 * Seamless loop with the slide effect: copies of the last slides are
		 * placed before the first one and copies of the first slides after the
		 * last one. Going past an end moves onto the copies, then jumps without
		 * animation to the matching real slide, so the track always moves in
		 * the same direction.
		 */
		var loopClones = opts.loop && opts.effect === 'slide' && count > 1;
		var cloneCount = 0; // Copies on each side.
		var clonesOf = slides.map( function () {
			return [];
		} );
		var domSlides = slides.slice(); // Copies and real slides, in track order.
		var jumpTimer = null;

		var index = 0; // Index of the first visible slide (outside 0..count-1 only while moving onto the copies).
		var perView = 1;
		var maxIndex = count - 1;
		var timer = null;
		var paused = false;
		var userStopped = false;

		/**
		 * Number of slides visible at once. In carousel mode it comes from the
		 * --lumena-pv custom property, which the stylesheet switches per breakpoint.
		 */
		function readPerView() {
			if ( ! isCarousel ) {
				return 1;
			}
			var v = parseInt( window.getComputedStyle( root ).getPropertyValue( '--lumena-pv' ), 10 );
			return Math.max( 1, Math.min( count, v || 1 ) );
		}

		// Accessibility semantics (WAI-ARIA carousel pattern).
		root.setAttribute( 'role', 'region' );
		root.setAttribute( 'aria-roledescription', 'carousel' );
		if ( ! root.hasAttribute( 'aria-label' ) ) {
			root.setAttribute( 'aria-label', isCarousel ? 'Carousel' : 'Slider' );
		}
		track.setAttribute( 'aria-live', opts.autoplay ? 'off' : 'polite' );
		slides.forEach( function ( s, i ) {
			s.setAttribute( 'role', 'group' );
			s.setAttribute( 'aria-roledescription', 'slide' );
			s.setAttribute( 'aria-label', i + 1 + ' / ' + count );
		} );

		// Arrows.
		var prevBtn = createButton( 'lumena-slider__arrow lumena-slider__arrow--prev', 'Previous slide', ICON_PREV );
		var nextBtn = createButton( 'lumena-slider__arrow lumena-slider__arrow--next', 'Next slide', ICON_NEXT );
		if ( opts.arrows ) {
			prevBtn.addEventListener( 'click', function () {
				stopByUser();
				prev();
			} );
			nextBtn.addEventListener( 'click', function () {
				stopByUser();
				next();
			} );

		}

		// Dots: one per "page" (a page is a reachable start index).
		var dotsWrap = null;
		var dots = [];
		var pageStarts = [];
		if ( opts.dots ) {
			dotsWrap = document.createElement( 'div' );
			dotsWrap.className = 'lumena-slider__dots';
		}

		// Place arrows and dots according to the navigation settings.
		var navContainers = navPlan( readNav( root, isCarousel ), {
			arrows: opts.arrows,
			dots: !! dotsWrap,
			carousel: isCarousel,
		} ).map( function ( p ) {
			var box = document.createElement( 'div' );
			box.className = 'lumena-slider__nav is-' + p.where + ' is-h-' + p.h + ' is-v-' + p.v;
			p.items.forEach( function ( item ) {
				box.appendChild( item === 'prev' ? prevBtn : item === 'next' ? nextBtn : dotsWrap );
			} );
			if ( p.where === 'inside' ) {
				viewport.appendChild( box );
			} else if ( p.where === 'before' ) {
				root.insertBefore( box, viewport );
			} else {
				root.appendChild( box );
			}
			if ( p.where === 'gutter' ) {
				root.classList.add( 'has-nav-gutters' );
			}
			return box;
		} );

		function computePages() {
			var starts = [];
			var i;
			if ( cloneCount ) {
				// Looping: every slide can start a page.
				for ( i = 0; i < count; i += opts.scroll ) {
					starts.push( i );
				}
				return starts;
			}
			for ( i = 0; i < maxIndex; i += opts.scroll ) {
				starts.push( i );
			}
			starts.push( maxIndex );
			return starts;
		}

		function realIndex() {
			return cloneCount ? wrap( index, count ) : index;
		}

		function makeClone( i ) {
			var copy = slides[ i ].cloneNode( true );
			copy.classList.add( 'is-clone' );
			copy.classList.remove( 'is-active', 'is-leaving' );
			copy.setAttribute( 'aria-hidden', 'true' );
			copy.setAttribute( 'inert', '' );
			[ 'id', 'role', 'aria-roledescription', 'aria-label' ].forEach( function ( name ) {
				copy.removeAttribute( name );
			} );
			copy.querySelectorAll( '[id]' ).forEach( function ( n ) {
				n.removeAttribute( 'id' );
			} );
			clonesOf[ i ].push( copy );
			return copy;
		}

		/** (Re)creates the copies for the current number of visible slides. */
		function buildClones() {
			domSlides.forEach( function ( s ) {
				if ( s.classList.contains( 'is-clone' ) ) {
					s.remove();
				}
			} );
			clonesOf = slides.map( function () {
				return [];
			} );
			cloneCount = loopClones && count > perView ? perView + opts.scroll : 0;
			if ( cloneCount ) {
				var before = document.createDocumentFragment();
				var k;
				for ( k = 0; k < cloneCount; k++ ) {
					before.appendChild( makeClone( wrap( count - cloneCount + k, count ) ) );
				}
				track.insertBefore( before, slides[ 0 ] );
				for ( k = 0; k < cloneCount; k++ ) {
					track.appendChild( makeClone( wrap( k, count ) ) );
				}
			}
			domSlides = Array.prototype.filter.call( track.children, function ( n ) {
				return n.classList.contains( 'lumena-slide' );
			} );
			observeHeights();
		}

		/** Loads the images of slide i and of its copies. */
		function loadSlide( i ) {
			loadImages( slides[ i ] );
			clonesOf[ i ].forEach( loadImages );
		}

		/** Loads "n" slides from "first" (wrapping around when looping). */
		function loadRange( first, n ) {
			for ( var k = 0; k < n && k < count; k++ ) {
				var i = first + k;
				if ( opts.loop ) {
					i = wrap( i, count );
				} else if ( i < 0 || i >= count ) {
					continue;
				}
				loadSlide( i );
			}
		}

		/** Visible slides, plus the previous one and the next page, so they are ready in time. */
		function loadAround() {
			var i = realIndex();
			loadRange( i - opts.scroll, perView + opts.scroll * 2 );
		}

		/* Height of the visible slides ("Auto (each slide)" height mode). */
		var heightObserver = null;
		var heightFrame = null;

		function updateHeight() {
			if ( ! autoHeight ) {
				return;
			}
			var first = index + cloneCount;
			var h = 0;
			for ( var p = first; p < first + perView && p < domSlides.length; p++ ) {
				h = Math.max( h, domSlides[ p ].offsetHeight );
			}
			viewport.style.height = h ? h + 'px' : '';
		}

		function requestHeight() {
			if ( heightFrame ) {
				return;
			}
			heightFrame = window.requestAnimationFrame( function () {
				heightFrame = null;
				updateHeight();
			} );
		}

		// Content can change height later (images, fonts, window width).
		function observeHeights() {
			if ( ! autoHeight || ! window.ResizeObserver ) {
				return;
			}
			if ( heightObserver ) {
				heightObserver.disconnect();
			} else {
				heightObserver = new window.ResizeObserver( requestHeight );
			}
			domSlides.forEach( function ( s ) {
				heightObserver.observe( s );
			} );
		}

		function buildDots() {
			if ( ! dotsWrap ) {
				return;
			}
			pageStarts = computePages();
			dotsWrap.innerHTML = '';
			dots = pageStarts.map( function ( start, p ) {
				var label = isCarousel ? 'Go to page ' + ( p + 1 ) : 'Go to slide ' + ( p + 1 );
				var d = createButton( 'lumena-slider__dot', label, '' );
				d.addEventListener( 'click', function () {
					stopByUser();
					goTo( start );
				} );
				var preload = function () {
					loadRange( start, perView );
				};
				d.addEventListener( 'pointerenter', preload );
				d.addEventListener( 'focus', preload );
				dotsWrap.appendChild( d );
				return d;
			} );
			dotsWrap.hidden = dots.length < 2;
		}

		function activePage() {
			var current = realIndex();
			for ( var p = pageStarts.length - 1; p >= 0; p-- ) {
				if ( current >= pageStarts[ p ] ) {
					return p;
				}
			}
			return 0;
		}

		// Play/pause toggle (required for accessibility when autoplay is on).
		var playBtn = null;
		if ( opts.autoplay ) {
			playBtn = createButton( 'lumena-slider__play', 'Pause slider', '' );
			playBtn.addEventListener( 'click', function () {
				if ( userStopped ) {
					userStopped = false;
					start();
				} else {
					stopByUser();
				}
			} );
			// Join the navigation in the bottom-right corner instead of overlapping it.
			var corner = navContainers.filter( function ( box ) {
				return box.classList.contains( 'is-inside' ) && box.classList.contains( 'is-h-right' ) && box.classList.contains( 'is-v-bottom' );
			} )[ 0 ];
			if ( corner ) {
				playBtn.classList.add( 'is-in-nav' );
				corner.appendChild( playBtn );
			} else {
				root.appendChild( playBtn );
			}
		}

		function update( animate ) {
			var first = index + cloneCount; // Position of the first visible slide in the track.
			if ( opts.effect === 'slide' ) {
				track.style.transition = animate === false ? 'none' : '';
				if ( isCarousel || cloneCount ) {
					track.style.transform = 'translateX(' + -domSlides[ first ].offsetLeft + 'px)';
				} else {
					track.style.transform = 'translateX(' + -index * 100 + '%)';
				}
			}
			domSlides.forEach( function ( s, p ) {
				var visible = p >= first && p < first + perView;
				s.classList.toggle( 'is-active', visible );
				if ( s.classList.contains( 'is-clone' ) ) {
					return;
				}
				s.setAttribute( 'aria-hidden', visible ? 'false' : 'true' );
				if ( visible ) {
					s.removeAttribute( 'inert' );
				} else {
					s.setAttribute( 'inert', '' );
				}
			} );
			loadAround();
			updateHeight();
			var page = activePage();
			dots.forEach( function ( d, p ) {
				d.classList.toggle( 'is-active', p === page );
				if ( p === page ) {
					d.setAttribute( 'aria-current', 'true' );
				} else {
					d.removeAttribute( 'aria-current' );
				}
			} );
			// A dark active slide switches the controls to their "on dark" colors.
			root.classList.toggle( 'is-dark', slides[ realIndex() ].classList.contains( 'is-dark-slide' ) );
			var navigable = maxIndex > 0;
			navContainers.forEach( function ( box ) {
				box.hidden = ! navigable;
			} );
			prevBtn.hidden = ! navigable;
			nextBtn.hidden = ! navigable;
			prevBtn.disabled = ! opts.loop && index === 0;
			nextBtn.disabled = ! opts.loop && index === maxIndex;
			if ( playBtn ) {
				playBtn.hidden = ! navigable;
				playBtn.classList.toggle( 'is-paused', userStopped );
				playBtn.setAttribute( 'aria-label', userStopped ? 'Play slider' : 'Pause slider' );
			}
		}

		function clearLeaving() {
			if ( leavingTimer ) {
				window.clearTimeout( leavingTimer );
				leavingTimer = null;
			}
			slides.forEach( function ( s ) {
				s.classList.remove( 'is-leaving' );
			} );
		}

		/**
		 * @param {number} i         Target index.
		 * @param {string} direction "next" or "prev"; derived from the indexes when omitted.
		 */
		/**
		 * After moving onto the copies, jumps without animation to the real
		 * slides that look the same.
		 */
		function settleLoop() {
			if ( jumpTimer ) {
				window.clearTimeout( jumpTimer );
				jumpTimer = null;
			}
			if ( ! cloneCount || ( index >= 0 && index < count ) ) {
				return;
			}
			index = wrap( index, count );
			root.classList.add( 'is-jumping' );
			update( false );
			void track.offsetWidth;
			root.classList.remove( 'is-jumping' );
		}

		/**
		 * @param {number}  i         Target index.
		 * @param {string}  direction "next" or "prev"; derived from the indexes when omitted.
		 * @param {boolean} onCopies  Allow an index outside the real slides (looping onto the copies).
		 */
		function goTo( i, direction, onCopies ) {
			settleLoop();
			if ( ! onCopies ) {
				i = Math.max( 0, Math.min( maxIndex, i ) );
			}
			if ( i === index ) {
				return;
			}
			var from = index;
			root.dataset.direction = direction || ( i > from ? 'next' : 'prev' );
			if ( isStacked ) {
				clearLeaving();
				// Apply the direction to the waiting slides before they animate in.
				void root.offsetWidth;
				slides[ from ].classList.add( 'is-leaving' );
				leavingTimer = window.setTimeout( clearLeaving, speed + 50 );
			}
			index = i;
			update();
			if ( index < 0 || index >= count ) {
				jumpTimer = window.setTimeout( settleLoop, speed + 30 );
			}
			root.dispatchEvent( new CustomEvent( 'lumena-slider:change', { detail: { index: realIndex() } } ) );
		}

		function next() {
			settleLoop();
			if ( cloneCount ) {
				goTo( index + opts.scroll, 'next', true );
				return;
			}
			if ( index >= maxIndex ) {
				if ( opts.loop ) {
					goTo( 0, 'next' );
				}
				return;
			}
			goTo( index + opts.scroll, 'next' );
		}

		function prev() {
			settleLoop();
			if ( cloneCount ) {
				goTo( index - opts.scroll, 'prev', true );
				return;
			}
			if ( index <= 0 ) {
				if ( opts.loop ) {
					goTo( maxIndex, 'prev' );
				}
				return;
			}
			goTo( index - opts.scroll, 'prev' );
		}

		/**
		 * Recomputes the layout-dependent state (slides per view, last index,
		 * dots). Called on init and whenever the viewport size changes.
		 */
		var layoutDone = false;

		function layout() {
			var pv = readPerView();
			var changed = pv !== perView || ! layoutDone;
			layoutDone = true;
			perView = pv;
			if ( changed ) {
				settleLoop();
				buildClones();
			}
			maxIndex = cloneCount ? count - 1 : Math.max( 0, count - perView );
			if ( index > maxIndex ) {
				index = maxIndex;
			}
			if ( changed ) {
				buildDots();
			}
			update( false );
		}

		function stop() {
			if ( timer ) {
				window.clearInterval( timer );
				timer = null;
			}
		}

		function start() {
			stop();
			if ( ! opts.autoplay || userStopped ) {
				update();
				return;
			}
			timer = window.setInterval( function () {
				if ( paused || document.hidden || maxIndex === 0 ) {
					return;
				}
				if ( ! opts.loop && index >= maxIndex ) {
					stop();
					return;
				}
				next();
			}, opts.interval );
			update();
		}

		function stopByUser() {
			if ( opts.autoplay && ! userStopped ) {
				userStopped = true;
				stop();
				update();
			}
		}

		// Pause while hovered or while keyboard focus is inside the slider.
		if ( opts.autoplay ) {
			if ( opts.pauseOnHover ) {
				root.addEventListener( 'mouseenter', function () {
					paused = true;
				} );
				root.addEventListener( 'mouseleave', function () {
					paused = false;
				} );
			}
			root.addEventListener( 'focusin', function () {
				paused = true;
			} );
			root.addEventListener( 'focusout', function ( e ) {
				if ( ! root.contains( e.relatedTarget ) ) {
					paused = false;
				}
			} );
		}

		// Keyboard navigation.
		root.addEventListener( 'keydown', function ( e ) {
			var t = e.target;
			if ( t && ( t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test( t.tagName ) ) ) {
				return;
			}
			if ( e.key === 'ArrowLeft' ) {
				stopByUser();
				prev();
			} else if ( e.key === 'ArrowRight' ) {
				stopByUser();
				next();
			}
		} );

		/*
		 * Mouse wheel and touchpad: one slide per gesture. The wheel events that
		 * keep coming while the gesture fades out are ignored, and at the first
		 * or last slide (without loop) the page scrolls as usual.
		 */
		if ( opts.wheel ) {
			var wheelTotal = 0;
			var wheelLocked = false;
			var wheelUnlockAt = 0;
			var wheelQuiet = null;
			var releaseWheel = function () {
				var wait = wheelUnlockAt - Date.now();
				if ( wait > 0 ) {
					wheelQuiet = window.setTimeout( releaseWheel, wait );
					return;
				}
				wheelQuiet = null;
				wheelLocked = false;
				wheelTotal = 0;
			};
			root.addEventListener(
				'wheel',
				function ( e ) {
					if ( maxIndex === 0 || e.ctrlKey ) {
						return;
					}
					var d = Math.abs( e.deltaX ) > Math.abs( e.deltaY ) ? e.deltaX : e.deltaY;
					if ( e.deltaMode === 1 ) {
						d *= 16;
					}
					if ( ! d ) {
						return;
					}
					var forward = d > 0;
					var canMove = opts.loop || ( forward ? index < maxIndex : index > 0 );
					if ( ! canMove && ! wheelLocked ) {
						return;
					}
					e.preventDefault();
					window.clearTimeout( wheelQuiet );
					wheelQuiet = window.setTimeout( releaseWheel, 200 );
					if ( wheelLocked || ! canMove ) {
						return;
					}
					wheelTotal += d;
					if ( Math.abs( wheelTotal ) < WHEEL_THRESHOLD ) {
						return;
					}
					wheelLocked = true;
					wheelUnlockAt = Date.now() + Math.max( speed, 300 );
					stopByUser();
					if ( forward ) {
						next();
					} else {
						prev();
					}
				},
				{ passive: false }
			);
		}

		// Swipe (touch, pen and mouse).
		var startX = null;
		var startY = 0;
		var swiped = false;
		viewport.addEventListener( 'pointerdown', function ( e ) {
			if ( e.pointerType === 'mouse' && e.button !== 0 ) {
				return;
			}
			startX = e.clientX;
			startY = e.clientY;
			swiped = false;
		} );
		viewport.addEventListener( 'pointerup', function ( e ) {
			if ( startX === null ) {
				return;
			}
			var dx = e.clientX - startX;
			var dy = e.clientY - startY;
			startX = null;
			if ( Math.abs( dx ) > SWIPE_THRESHOLD && Math.abs( dx ) > Math.abs( dy ) ) {
				swiped = true;
				stopByUser();
				if ( dx < 0 ) {
					next();
				} else {
					prev();
				}
			}
		} );
		viewport.addEventListener( 'pointercancel', function () {
			startX = null;
		} );
		// A swipe must not also trigger the click on a slide link or button.
		viewport.addEventListener(
			'click',
			function ( e ) {
				if ( swiped ) {
					e.preventDefault();
					e.stopPropagation();
					swiped = false;
				}
			},
			true
		);
		// Prevent native image/link dragging from hijacking the swipe gesture.
		viewport.addEventListener( 'dragstart', function ( e ) {
			if ( e.target && ( e.target.tagName === 'IMG' || e.target.tagName === 'A' ) ) {
				e.preventDefault();
			}
		} );

		// Keep the track aligned when the viewport is resized (carousel, or
		// slider looping over copies: both are positioned in pixels).
		if ( isCarousel || loopClones ) {
			var resizeFrame = null;
			var onResize = function () {
				if ( resizeFrame ) {
					window.cancelAnimationFrame( resizeFrame );
				}
				resizeFrame = window.requestAnimationFrame( layout );
			};
			if ( window.ResizeObserver ) {
				new window.ResizeObserver( onResize ).observe( viewport );
			} else {
				window.addEventListener( 'resize', onResize );
			}
		}

		// Parallax backgrounds: the layer is taller than the slide (see CSS) and
		// is shifted against the scroll direction, so it moves slower than the page.
		// The effect can differ per device, so it is resolved on every update.
		function scrollEffectFor( s ) {
			var w = window.innerWidth;
			var find = function ( device ) {
				var m = s.className.match( new RegExp( 'has-bg-scroll-' + device + '-(none|fixed|parallax)' ) );
				return m ? m[ 1 ] : '';
			};
			var desktop = s.classList.contains( 'has-bg-parallax' ) ? 'parallax' : s.classList.contains( 'has-bg-fixed' ) ? 'fixed' : 'none';
			var tablet = find( 'tablet' ) || desktop;
			if ( w <= 600 ) {
				return find( 'mobile' ) || tablet;
			}
			return w <= 1024 ? tablet : desktop;
		}
		function isParallaxCandidate( s ) {
			return s.querySelector( '.lumena-slide__bg' ) && / has-bg-parallax|has-bg-scroll-(tablet|mobile)-parallax/.test( ' ' + s.className );
		}
		var parallaxCandidates = reducedMotion ? [] : slides.filter( isParallaxCandidate );
		if ( parallaxCandidates.length ) {
			var parallaxTicking = false;
			var updateParallax = function () {
				parallaxTicking = false;
				var vh = window.innerHeight;
				var r = viewport.getBoundingClientRect();
				var visible = ! ( r.bottom < 0 || r.top > vh );
				// -1 when the slider leaves at the top, 1 when it enters at the bottom.
				var progress = ( r.top + r.height / 2 - vh / 2 ) / ( vh / 2 + r.height / 2 );
				progress = Math.max( -1, Math.min( 1, progress ) );
				// domSlides includes the copies used by the loop.
				domSlides.filter( isParallaxCandidate ).forEach( function ( s ) {
					var layer = s.querySelector( '.lumena-slide__bg' );
					if ( scrollEffectFor( s ) !== 'parallax' ) {
						layer.style.translate = '';
						return;
					}
					if ( ! visible ) {
						return;
					}
					var intensity = parseFloat( layer.style.getPropertyValue( '--lumena-parallax' ) ) || 30;
					var extra = ( r.height * intensity ) / 100;
					layer.style.translate = '0 ' + ( -progress * extra ).toFixed( 1 ) + 'px';
				} );
			};
			var requestParallax = function () {
				if ( ! parallaxTicking ) {
					parallaxTicking = true;
					window.requestAnimationFrame( updateParallax );
				}
			};
			window.addEventListener( 'scroll', requestParallax, { passive: true } );
			window.addEventListener( 'resize', requestParallax );
			updateParallax();
		}

		// Content entrance: each block of a slide gets its position as --lumena-i,
		// used by the stylesheet to stagger the animation.
		var hasContentAnimation = root.classList.contains( 'has-content-anim' );
		if ( hasContentAnimation ) {
			slides.forEach( function ( s ) {
				var container = s.querySelector( '.lumena-slide__inner' );
				if ( ! container ) {
					return;
				}
				// Content is often wrapped in a single Group/Columns: go down while
				// there is only one wrapper, so its blocks are staggered one by one.
				var depth = 0;
				while ( container.children.length === 1 && container.firstElementChild.children.length > 0 && depth < 4 ) {
					container = container.firstElementChild;
					depth++;
				}
				Array.prototype.forEach.call( container.children, function ( child, i ) {
					child.classList.add( 'lumena-anim-item' );
					child.style.setProperty( '--lumena-i', i );
				} );
			} );
		}

		root.dataset.direction = 'next';
		root.classList.add( 'is-ready' );
		if ( hasContentAnimation ) {
			// Commit the hidden state first so the first slide animates in too.
			void root.offsetWidth;
		}
		layout();
		start();

		// Small public API for custom integrations.
		root.lumenaSlider = { goTo: goTo, next: next, prev: prev, play: start, pause: stopByUser };
	}

	function initAll() {
		document.querySelectorAll( '.lumena-slider:not(.is-editor)' ).forEach( initSlider );
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initAll );
	} else {
		initAll();
	}
} )();
