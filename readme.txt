=== Lumena Blocks ===
Contributors: almalerik
Tags: blocks, icons, svg, responsive, visibility
Requires at least: 6.8
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 0.4.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Blocks for the Lumena theme and any block theme.

== Description ==

Lumena Blocks adds the following block, in the **Lumena** category of the block inserter:

* **Icon** (`lumena/icon`) – an SVG icon from the Lucide library, with size and rotation per device, stroke width, colors, label for screen readers and an optional link. It loads no CSS or JavaScript on the site.

It also adds these options to its blocks:

* **Responsive spacing** – tablet and mobile padding and margin, in the Dimensions panel. Mobile inherits from tablet, tablet from desktop.
* **Responsive text alignment** – tablet and mobile text alignment, in the Typography panel and the block toolbar. Mobile inherits from tablet, tablet from desktop.
* **Position** – position, offsets and z-index per device, in the Position panel of the Styles tab.
* **Visibility** – hide the block on desktop, tablet or mobile.

The device buttons of both options switch the preview of the editor. They load no stylesheet on the site: the CSS is added only to the pages that use it.

Lumena Blocks Pro adds more blocks and more options to the free blocks, such as the Tabler and Phosphor icon libraries and custom icons from SVG files of the Media Library. SVG uploads are allowed to the users who can upload files, and every file is cleaned of scripts and other unsafe content when it is uploaded.

== Installation ==

1. Upload the `lumena-blocks` folder to `/wp-content/plugins/`, or install the plugin from the Plugins screen.
2. Activate the plugin.

== Source code ==

The JavaScript and CSS in the `build` folder are compiled with `@wordpress/scripts`. The source code and the build instructions are at https://github.com/alexsani/lumena-blocks

== External services ==

Lumena Blocks uses [Freemius](https://freemius.com/) for the licensing, checkout and updates of the Pro version. No data is sent unless you opt in on the screen shown after the activation, or buy and activate a license. If you do, Freemius receives the data listed on that screen, such as your name and email address, the site URL, and the WordPress, PHP and plugin versions.

Freemius [terms of service](https://freemius.com/terms/) and [privacy policy](https://freemius.com/privacy/).

== Changelog ==

= 0.4.0 =
* Icon block: size and rotation per device, link settings (open in a new tab, nofollow).
* Responsive text alignment: tablet and mobile text alignment.
* Position: position, offsets and z-index per device.
* Tablet and mobile controls show the values they inherit.
* Visibility: hidden blocks are hidden on the site again.
* The options apply only to the blocks of Lumena Blocks.
* Pro: custom icons from SVG files of the Media Library, sanitized when uploaded.
* Slider block removed.

= 0.3.0 =
* Responsive spacing: tablet and mobile padding and margin.
* Visibility: hide a block on desktop, tablet or mobile.

= 0.2.0 =
* Icon block with the Lucide library.

== Credits ==

* Lucide icons – ISC License, https://lucide.dev
