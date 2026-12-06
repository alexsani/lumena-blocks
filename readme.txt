=== Lumena Blocks – Slider, Carousel, Mega Menu & Block Extensions ===
Tags: slider, carousel, mega menu, animation, blocks
Requires at least: 6.6
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 3.2.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Blocks for the Lumena theme and any block theme: a slider and carousel where every slide can hold any block, a mega menu for the Navigation block, and entrance animations, device visibility and tablet and mobile values for every block.

== Description ==

Lumena Blocks adds three blocks:

* **Slider** (`lumena/slider`) – the container of a slider or carousel. Handles transitions, navigation and autoplay.
* **Slide** (`lumena/slide`) – a single slide. It accepts any block (headings, images, columns, buttons, groups, embeds...), so every slide works like a small page.
* **Mega Menu** (`lumena/mega-menu`) – an item of the Navigation block that opens a large panel with any blocks: columns of links, images, buttons, a call to action. The content of the panel is a template part of the **Menu** area, added by the plugin, and is edited in the Site Editor like the header and the footer.

It also adds three options to every block, core blocks included:

* **Entrance animation** – the block, or its inner blocks one after the other, appears when it scrolls into view.
* **Visibility** – hide the block on desktop, tablet or mobile.
* **Responsive** – tablet and mobile values for padding, margin, block spacing, font size and text alignment.

No dependencies, no build step.

= Slider options =

The block settings are organized in Mode, Layout, Transitions (with a live preview of the selected effect, duration, easing and content entrance, plus autoplay and loop), Arrows and Dots.


* Width: default (content width), wide, full width or custom maximum width (px, %, vw, rem), centered
* Mode: slider (one slide at a time) or carousel (several slides at once)
* Carousel: slides per view for desktop, tablet (≤ 1024px) and mobile (≤ 600px), slides to scroll, gap
* Transition effect: slide, fade, zoom in, zoom out, vertical slide, cover, reveal, wipe, flip (3D). Direction-aware when going back; carousel mode always slides
* Easing: ease, linear, ease in-out, smooth, slight bounce
* Content entrance: the blocks of the active slide appear one after the other (fade up, fade, zoom), with adjustable duration and delay; a single wrapper Group/Columns is looked through so its blocks are staggered
* Arrows: show/hide, size, horizontal position (left, center, right, apart), vertical position (top, center, bottom), outside the slides, opacity, colors (normal, hover, dark slides)
* Dots: show/hide, style (dots or pills), size, horizontal position (left, center, right), vertical position (top, bottom), opacity, colors (normal, active, dark slides)
* Arrows and dots placed in the same position are grouped automatically (prev, dots, next)
* Transition duration
* Height mode:
  * Auto (tallest slide): all slides match the tallest one, with a minimum height for desktop, tablet (≤ 1024px) and mobile (≤ 600px)
  * Auto (each slide): the slider takes the height of the slide in view and resizes smoothly when the slide changes, with the same minimum height
  * Aspect ratio: 16:9, 21:9, 3:2, 4:3, 1:1, 4:5, 9:16 or custom, with optional tablet and mobile ratios; slides grow when the content does not fit
  * Screen height: full-screen slides (uses svh on mobile), with an optional offset per device (desktop, tablet, mobile) such as a sticky header height
* Loop: with the slide effect and in carousel mode the slides run on continuously, in the same direction (the first slides follow the last ones)
* Mouse wheel (optional): the wheel or the touchpad changes slide, one slide per gesture; at the first and last slide without loop the page scrolls
* Images loaded when needed (on by default): the first slide loads with the page, the images of the other slides (background images and images in the content) load shortly before they are shown
* Autoplay with interval, pause on hover and a play/pause button

= Slide options =

The slide Settings tab holds Content (width, vertical alignment) and Link. Background image (focal point, size, repeat, image area), Overlay, Effects and Dark background are in the Styles tab, inside the core Background panel next to the background color, and can be shown, hidden and reset from its menu.


* Background color, gradient and text color
* Background image with focal point
* Background size and repeat per device (cover, contain, original, custom width)
* Image area per device: whole slide or one side (right, left, bottom, top) with adjustable size, fading towards the content
* Scroll effects per device: fixed background or parallax with adjustable intensity
* Slow zoom in/out on the active slide ("Ken Burns") per device, with adjustable duration
* Background image and focal point per device (desktop, tablet ≤ 1024px, mobile ≤ 600px); empty values inherit from the larger screen
* Overlay with color or gradient, and opacity; with a background image it covers only the image (following its area, fade, parallax and zoom), otherwise the slide background, always below the content
* Vertical content alignment (top, center, bottom)
* Padding
* Full-slide link with "open in new tab" and an accessible label; buttons and links inside the slide keep working
* Dark background: switches the slider controls to their "on dark slides" colors while the slide is active
* Content width: full, theme content width, theme wide width or custom; the content is centered while the background stays full width

= Slider: editor workflow =

Per-device settings (minimum height, aspect ratio, screen height offset, slides per view, background image, focal point, size and image area) show a single field with the value of the device currently previewed in the editor. The device button next to the label switches the editor preview (Desktop, Tablet, Mobile). A dot marks values changed from the default, a dot on the device button means other devices have their own value, and the reset button restores the default; for tablet and mobile this means "inherit from the larger screen", so no CSS is generated.

The slider controls (arrows and dots) are previewed in the editor with the selected options and colors, including the dark slide colors, and can be clicked to change slide. Only the active slide is shown in the editor, in carousel mode too: the carousel layout is applied on the frontend. Slide links are shown as a badge in the editor so the content stays editable. Use the floating toolbar below the slider (previous/next, one button per slide, add slide) or select any block inside a slide to switch slides. The block toolbar offers add, duplicate, move left/right and delete actions for the current slide.

= Slider: frontend =

* Swipe (touch and mouse), keyboard arrows, optional mouse wheel
* WAI-ARIA carousel semantics, inactive slides are `inert`
* Autoplay, parallax and zoom are disabled and transitions become a cross-fade when the user prefers reduced motion
* The loop uses copies of the first and last slides; the copies are hidden from screen readers and cannot be focused
* No dependencies, no build step

= Slider: JavaScript API =

Each initialized slider element exposes `element.lumenaSlider` with `goTo(index)`, `next()`, `prev()`, `play()` and `pause()`, and dispatches a `lumena-slider:change` event with `event.detail.index`.

= Mega Menu: in the editor =

* Add a Mega Menu item to a Navigation block and type its label in place.
* Under **Menu content**, choose an existing content or click **Create new**: pick one of the layouts offered by the theme, or start blank.
* **Edit content** opens the content in the Site Editor.
* While the item is selected, a preview of the panel is shown below it.
* Existing links and submenus can be turned into a Mega Menu item with the block switcher.

= Mega Menu: options =

* Link (optional): with a link, the label opens the page and the arrow next to it opens the panel.
* Panel width: content width, wide width, full width, or fit the content (opens below the item).
* On mobile: in the menu overlay, open the panel below the item, or only show the link.

= Mega Menu: on the site =

* The panel opens on hover, after a short delay, and on click. With the "Open on click" option of the Navigation block, it opens on click only.
* Only one panel is open at a time. A click outside closes it.
* Keyboard: Enter or Space on the item opens and closes the panel, Escape closes it and moves the focus back to the item, leaving the panel with Tab closes it. The item has `aria-expanded` and `aria-controls`.
* The panel is placed under the header, also when the header is sticky or shrinks on scroll, and follows it while the page scrolls.
* In the menu overlay of the Navigation block (mobile) the panel opens below the item, in the flow of the menu.
* The panel uses the "Submenu & overlay" colors of the Navigation block, when set; otherwise the background and text colors of the theme.
* Without a link, the arrow follows the "Show arrow" option of the Navigation block; with a link, it is the button that opens the panel, so it is always shown.
* The current page gets `aria-current` when the item has a link to it.

= Mega Menu: theme support =

The plugin works with any block theme. A theme can offer layouts for the panels by registering block patterns with `core/template-part/menu` in their `blockTypes`: they are listed when a new content is created.

The Lumena theme adds three layouts (columns of links, links with a featured card, services grid), shows the hover effect of the menu on an open item, and counts a Mega Menu item as one item in the centered header.

= Entrance animation =

The **Entrance animation** panel is in the settings of every block (except blocks without an element of their own, such as Custom HTML, Shortcode and synced patterns, and the Slide block, which has the content entrance of the slider).

* Effect: fade, fade up, fade down, fade from left, fade from right, zoom in, zoom out
* Duration, delay and easing (the same easings as the slider)
* Inner blocks one after the other: for blocks with inner blocks (Group, Columns, Cover, List, Gallery...), the blocks inside appear one by one, with an adjustable delay between them
* Repeat: plays again each time the block comes back into view
* Preview: plays the animation on the block in the editor; it also plays when the effect, the easing or the "one after the other" option change

On the site the animation starts when the block enters the view. Once it is over, the block gets back its own transitions (hover effects). Nothing is hidden without JavaScript, when printing, or for visitors who prefer reduced motion. The animation uses the `translate` and `scale` properties, so a transform of the block is kept.

= Visibility =

The **Visibility** panel is in the settings of every block, with the same exceptions.

* Hide on desktop, tablet (≤ 1024px) or mobile (≤ 600px), the same breakpoints as the slider. The device button next to each option switches the editor preview.
* In the editor the block stays editable: on the devices where it is hidden it is dimmed, with a dashed outline.
* On the site the block stays in the page and is hidden with CSS, from screen readers too. A block hidden on every device is not rendered.

= Responsive values =

The **Responsive** panel is in the Styles tab of every block, with the same exceptions. It shows the values of the device previewed in the editor; the device buttons at the top switch the preview.

* Desktop: the values of the core Typography and Dimensions panels.
* Tablet (≤ 1024px) and mobile (≤ 600px): padding, margin, block spacing, font size (the font sizes of the theme or a custom value) and text alignment, each one only where the block supports it. Empty values inherit from the larger screen: mobile from tablet, tablet from desktop.
* The Tablet and Mobile previews of the editor show the values.
* Block spacing follows the layout of the block: the gap for flex and grid layouts, the space between the blocks otherwise. The Button block gets padding, font size and alignment on its link, like the core settings.

On the site the CSS is added to the page only for the blocks that use it.

= Block extensions: saved content =

The options are stored in the block comment only: the HTML of the blocks does not change. Turning the plugin off removes the animations and the tablet and mobile values and shows the hidden blocks, and the content stays valid.

== Frequently Asked Questions ==

= Mega Menu: where is the content of a panel stored? =

In a template part of the Menu area. Find it in the Site Editor under Patterns → Template parts, or open it with the **Edit content** button of the item.

= Mega Menu: can a panel be used by more than one item? =

Yes. Choose the same content in each item.

= Mega Menu: what happens with an item without content? =

With a link it is shown as a plain link; without a link it is not shown.

== Changelog ==

= 3.2.0 =
* New: tablet and mobile values for every block, in the Responsive panel of the Styles tab: padding, margin, block spacing, font size and text alignment. Mobile inherits from tablet, tablet from desktop; the editor Tablet and Mobile previews show them.

= 3.1.0 =
* New: entrance animation for every block. Effect (fade, fade up, fade down, fade from left, fade from right, zoom in, zoom out), duration, delay, easing, inner blocks one after the other, repeat, and a preview in the editor.
* New: visibility for every block. Hide on desktop, tablet or mobile; dimmed in the editor on the devices where it is hidden.

= 3.0.0 =
* Changed: the plugin is now called Lumena Blocks (folder and main file `lumena-blocks`, text domain `lumena-blocks`). The Slider and Slide blocks are the same, with the same names and options.
* New: Mega Menu block (`lumena/mega-menu`), an item of the Navigation block that opens a panel with any blocks. The content of the panel is a template part of the new Menu area, created from a layout of the theme or blank and edited in the Site Editor. Options: link, panel width (content, wide, full, fit the content), behavior on mobile. Opens on hover or on click, works with the keyboard and stays under a sticky header.

= 2.1.0 =
* New: images loaded when needed. The first slide loads with the page; the background images and the images in the content of the other slides load shortly before they are shown (the slides in view, the previous one and the next ones). On by default, "Load images when needed" in the Layout panel. The saved content does not change.
* New: "Auto (each slide)" height mode. The slider takes the height of the slide in view and resizes smoothly when the slide changes.
* New: "Mouse wheel" option. The mouse wheel or the touchpad changes slide, one slide per gesture; at the first and last slide (without loop) the page scrolls.
* Changed: with the slide effect and in carousel mode the loop is continuous. After the last slide comes the first one moving on in the same direction, instead of going back across all the slides.
* Removed: support for content saved with versions 1.x: slides saved before 1.18 and sliders with the former navigation settings ("Controls layout") are no longer converted. The unused slide "label" attribute is gone too.

= 2.0.1 =
* Fixed: with autoplay on, the play/pause button no longer overlaps arrows or dots placed in the bottom-right corner; it joins them in the same group.

= 2.0.0 =
* Changed: the plugin is now called Lumena Slider. The blocks are `lumena/slider` and `lumena/slide`, the text domain is `lumena-slider` and CSS classes and custom properties use the `lumena-` prefix (for example `.lumena-slider`, `--lumena-arrow-color`). The JavaScript API is `element.lumenaSlider`.

= 1.19.0 =
* Changed: the slide background image, overlay, effects and dark background moved to the Styles tab, inside the core Background panel.

= 1.18.0 =
* Changed: with a background image the overlay is placed inside the image layer, so it covers only the image area and never the content area. Slides saved with earlier versions stay valid and are updated when the post is next saved.

= 1.17.0 =
* New: background repeat, scroll effect and zoom per device.
* Changed: modern floating toolbar below the slider in the editor, replacing the gray bars.

= 1.16.0 =
* Changed: slide settings reorganized in Content, Background, Overlay, Effects and Link; vertical alignment is also in the sidebar; overlay type and effects use segmented controls; "Dark slide" is now "Dark background" in the Background panel.

= 1.15.0 =
* Changed: block settings reorganized in Mode (slider/carousel icons), Layout, Transitions, Arrows and Dots.
* New: live transition preview in the block settings.
* New: arrows and dots size, position, opacity and outside placement; automatic grouping when they share a position. Sliders created with earlier versions keep their layout.

= 1.14.0 =
* New: editor preview of the slider controls with the selected options and colors.
* Changed: controls colors are inside the Controls panel.
* Removed: the slide "Label (editor only)" setting; the editor navigation shows slide numbers.

= 1.13.0 =
* New: slide "Content width" setting (full, theme content, theme wide, custom).

= 1.12.0 =
* New: "Dark slide" option and controls colors on dark slides.

= 1.11.0 =
* New: controls position (sides or grouped at the bottom center), pill-shaped dots and controls colors.
* New: content entrance animation.
* New: background image area per device (whole slide, right, left, bottom, top) with fade.

= 1.10.0 =
* Changed: the slide background size is a responsive field (desktop, tablet, mobile), with its own custom width per device.

= 1.9.0 =
* Changed: the slide background image and focal point use the responsive fields (desktop, tablet, mobile); the separate "Mobile background" panel is gone. Existing mobile images and focal points are kept.
* New: tablet background image and focal point.

= 1.8.0 =
* New: zoom in, zoom out, vertical slide, cover, reveal, wipe and flip transitions.
* New: easing setting.

= 1.7.0 =
* Changed: per-device settings use a single field bound to the editor device preview, with a device switcher, a "modified" indicator and a reset button.
* New: tablet aspect ratio.

= 1.6.0 =
* New: per-device "Subtract from screen height" values for the screen height mode; empty values inherit from the larger breakpoint.

= 1.5.0 =
* New: Height panel with height mode (auto, aspect ratio, screen height) and per-device minimum heights.

= 1.4.0 =
* New: Width setting in the Layout panel (default, wide, full width, custom). Wide and full use the native block alignment and stay in sync with the toolbar.

= 1.3.0 =
* Removed: background image filters (opacity, blur, grayscale, brightness, contrast). Slides saved with 1.2.0 stay valid and lose the filters when the post is next saved.

= 1.2.0 =
* New: fine-grained background image controls (size, repeat, fixed/parallax, zoom, image filters, mobile image and focal point).
* New: gradient overlay.
* The background image is now rendered in a dedicated layer. Slides saved with earlier versions are migrated automatically when the post is next saved.

= 1.1.0 =
* New: carousel mode with responsive slides per view, slides to scroll and gap.
* New: full-slide link.
* Existing slider-mode blocks are saved with identical markup, so no block recovery is needed.

= 1.0.0 =
* Initial release.
