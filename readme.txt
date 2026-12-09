=== Lumena Blocks ===
Contributors: almalerik
Tags: blocks, icons, accordion, responsive, visibility
Requires at least: 6.8
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 0.6.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Blocks for the Lumena theme and any block theme.

== Description ==

Lumena Blocks adds the following blocks, in the **Lumena** category of the block inserter:

* **Icon** (`lumena/icon`) – an SVG icon from the Lucide library, with size and rotation per device, stroke width, colors, label for screen readers and an optional link. It loads no CSS or JavaScript on the site.
* **Accordion** (`lumena/accordion`) – items that open and close to show their content, with the features of the core Accordion block: heading level, icon position, one item open at a time, items open by default. The icon of the closed and of the open state can be chosen from the icon libraries, each with its own color, and every item can have an icon next to its title. It follows the accordion pattern of the WAI-ARIA Authoring Practices, and the find-in-page of the browser opens the item with the text found.

It also adds these options to its blocks:

* **Responsive spacing** – tablet and mobile padding and margin, in the Dimensions panel. Mobile inherits from tablet, tablet from desktop.
* **Responsive text alignment** – tablet and mobile text alignment, in the Typography panel and the block toolbar. Mobile inherits from tablet, tablet from desktop.
* **Position** – position, offsets and z-index per device, in the Position panel of the Styles tab.
* **Copy and paste settings** – copy the settings of a block and paste them in other blocks, in the same page or another one, from the block options menu.
* **Shadow** – a shadow with its color: the shadow of the box, or of the shape drawn by the block, such as an icon.
* **Visibility** – hide the block on desktop, tablet or mobile, or show it only to logged-in users or only to logged-out visitors.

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

= 0.6.0 =
* Visibility: show a block only to logged-in users or only to logged-out visitors.

= 0.5.0 =
* Accordion block: heading level, icon position, one item open at a time, items open by default, as the core Accordion block.
* Accordion: icons of the closed and open state from the icon libraries or the Media Library (Pro), with their colors and a size per device.
* Accordion item: icon next to the title, with its color and size.
* Shadow: a shadow with its color, of the box or of the shape drawn by the block.
* Copy and paste the settings of a block, also in another page and in several blocks at once.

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
