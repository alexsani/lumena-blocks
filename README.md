# Lumena Blocks

Blocks for the Lumena theme and any block theme, distributed as freemium through [Freemius](https://freemius.com/). The user documentation is in `readme.txt`.

## Requirements

- WordPress 6.8+, PHP 7.4+
- Node.js 20+ and Composer for development

## Development

```sh
composer install   # Freemius SDK and PHP_CodeSniffer in vendor/
npm install
npm start          # watch and rebuild
npm run build      # production build
npm run lint:js
npm run lint:css
composer lint      # PHP, WordPress Coding Standards (composer format fixes)
npm run plugin-zip # zip to deploy to Freemius
```

`build/` and `vendor/` are generated and not versioned.

## Icon sets

`npm run build:icons` generates the sets of the Icon block from their npm packages (also run by `build` and `start`): Lucide (free) in `build/icons/`, Tabler and Phosphor (Pro) in `build/pro/icons/`. Each set has one PHP file per first letter of the icon names, read on the server only for the icons on the page, and one JSON file fetched by the editor only when an Icon block is shown. The license of each library is copied next to its files.

The Icon block loads no stylesheet and no script on the front end: the SVG is inline and its few shared rules go through the style engine, printed only on pages with an icon. In the editor the icon picker and its styles are a separate chunk, downloaded when the picker is opened.

## Structure

```
lumena-blocks.php        Bootstrap: constants, includes, Pro loader
includes/
  helpers.php            Shared helpers: CSS value check, links
  freemius.php           Freemius settings and start, lumena_blocks_is_pro()
  blocks.php             Free blocks registration, Lumena category
  icons.php              Icon sets of the Icon block
  extensions.php         Block extensions loader and editor script
  extensions/            One file per extension: copy settings (editor only), position, responsive spacing, responsive text alignment, shadow, visibility
  pro/                   Pro only (PHP)
    pro.php              Pro blocks, Pro attributes, Pro editor controls, Pro icon sets
    custom-svg.php       Custom icons from the Media Library: sanitizing and rendering
    svg-upload.php       SVG uploads to the Media Library, sanitized when uploaded
dev/
  pro.php                Loads the Pro features in development (not distributed)
scripts/
  build-icons.mjs        Generates the icon sets from their npm packages
src/
  blocks/<block>/        Free blocks, one folder each → build/blocks/
  extensions/            Editor code of the block extensions → build/extensions/
  shared/                Block icons, PRO badge, devices and device switch, responsive values, canvas styles, link panel, color control
  pro/
    blocks/<block>/      Pro blocks, one folder each → build/pro/blocks/
    extensions/          Pro controls of the free blocks → build/pro/extensions/
```

Every block is dynamic: `render.php` builds the markup on the server. A new block is generated inside `src/blocks/` (free) or `src/pro/blocks/` (Pro):

```sh
cd src/blocks
npx @wordpress/create-block@latest <slug> --no-plugin --variant=dynamic --namespace=lumena --category=lumena --textdomain=lumena-blocks
```

Then set `description` (ending with "Part of Lumena Blocks.") and `keywords` in its `block.json`, and add its icon to `src/shared/block-icons.jsx`. No PHP change is needed: the build adds the block to the manifest of its folder.

## Accordion

`lumena/accordion` holds `lumena/accordion-item` blocks. The accordion stores the settings shared by its items (heading level, icons for the closed and open state, their size and position) and passes them through the block context; the icon colors are custom properties of its wrapper. Each item renders a heading with a button (`aria-expanded`, `aria-controls`) and a panel that is `hidden="until-found"` when closed. `view.js` (under 1 KB, loaded only with an accordion) toggles the items, closes the others with autoclose and opens an item on the `beforematch` event of find-in-page. Each item can also have a title icon of its own (`titleIcon`, `titleIconColor`, `titleIconSize`), before the title. The icons use `lumena_blocks_icon_markup()` and the icon picker of the Icon block; with Pro, any of them can be an SVG file of the Media Library.

## Responsive values in a block

A block setting with tablet and mobile values stores the desktop value in an attribute of its own (such as `size`) and the others in an object attribute (such as `sizeResponsive: { tablet, mobile }`). In the editor, `responsiveValue()` from `src/shared/responsive-value.jsx` returns the value of the previewed device, own or inherited, and its setter; `<ResponsiveField>` shows the control with the device switch next to its label, dimmed with a note when the value is inherited. The Icon block uses them for its size and rotation.

## Shared link settings

A block with a link declares `url`, `opensInNewTab` and `noFollow` in its `block.json`, shows `<LinkPanel />` from `src/shared/link-panel.jsx` in its `InspectorControls`, and wraps its markup with `lumena_blocks_link( $content, $attributes, $label )` in `render.php`. A link that opens in a new tab gets `noopener`, and its accessible name says that it opens in a new tab; `$label` is required when the content has no text, such as an icon.

## Block extensions

Features added to the blocks of Lumena Blocks that support them. Core blocks and the blocks of other plugins are never changed: every extension checks the block name with `lumena_blocks_is_own_block()` in PHP and `isOwnBlock()` (`src/shared/blocks.js`) in JavaScript. Their options are stored in the block comment only, so turning the plugin off leaves the content valid.

- **Responsive spacing** (`lumenaSpacing`): tablet (≤ 1024px) and mobile (≤ 600px) padding and margin, in the Dimensions panel of the Styles tab, for the blocks that support padding or margin. Mobile inherits from tablet, tablet from desktop.
- **Position** (`lumenaPosition`): position, offsets and z-index per device, in the Position panel of the Styles tab. Every value inherits from the device above it.
- **Copy and paste settings**: Copy Lumena settings and Paste Lumena settings in the block options menu (⋮). They copy every attribute of the block except its content (`CONTENT_ATTRIBUTES` in `src/extensions/copy-settings/index.js`: titles, labels, links, the icon of the Icon block), keep it in the local storage of the browser, and paste it in all the selected blocks with a single undo step. Only the attributes that the target block has are pasted.
- **Shadow** (`lumenaShadow`): a custom shadow with its color, in the Shadow panel of the Styles tab. Box is the shadow of the box (`box-shadow`, with spread and inset); Shape is the shadow of what the block draws (`filter: drop-shadow()`), such as the shape of an icon. It replaces the preset-only shadow support of the core.
- **Responsive text alignment** (`lumenaTextAlign`): tablet and mobile text alignment, in the Typography panel of the Styles tab and in the block toolbar, for the blocks that support text alignment (the core support, or a `textAlign` or `align` attribute of their own). Mobile inherits from tablet, tablet from desktop.
- **Visibility** (`lumenaVisibility`): hide a block on desktop, tablet or mobile, or show it only to logged-in users or only to logged-out visitors, in the Visibility panel of the Styles tab. The audience is checked on the server: a block that is not for the current visitor is not rendered, and neither is a block hidden on every device. With a full-page cache every visitor of that cache gets the same version; most caches skip logged-in users.

Both panels have the device switch of `src/shared/devices.js`: a small icon next to the control label (`DeviceLabel`) that opens the device menu and changes the preview of the whole editor; reuse it in any block with responsive options. In the editor the values of the previewed device are applied to the block directly (`src/shared/canvas-style.js`), because the narrowed canvas would also trigger media queries on Desktop. On the front end the rules are added as inline CSS with no stylesheet to load, only on the pages that use them.

## Free and Pro

One codebase produces both versions. When a release is deployed, Freemius builds the free version without:

- the paths in the `@fs_premium_only` header of `lumena-blocks.php` (`/includes/pro/`, `/build/pro/`);
- files and folders whose name ends with `__premium_only`;
- the code inside `if ( lumena_blocks_fs()->is__premium_only() ) { ... }`.

So the free version on wordpress.org contains no locked code. Pro code is loaded only with a valid license or trial (`lumena_blocks_fs()->can_use_premium_code()`).

| Pro feature | Where |
| --- | --- |
| Pro block | `src/pro/blocks/<block>/` |
| Pro attribute of a free block | `lumena_blocks_pro_attributes()` in `includes/pro/pro.php`; the editor receives it with the server-side definition |
| Pro control of a free block | `controls` in `src/pro/extensions/index.jsx` (`editor.BlockEdit` filter) |
| Pro output of a free block | filters in its `render.php`, e.g. `lumena_blocks_icon` |
| PRO tag next to a Pro option | `<ProBadge />` or `proLabel()` (text-only controls) from `src/shared/pro-badge.jsx` |
| Upgrade hints in shared code | `lumena_blocks_is_pro()` |

Pro attribute names start with `pro` (e.g. `proAutoplay`). Without the Pro version they stay in the block comment and are ignored.

## Pro in development

Add `define( 'LUMENA_BLOCKS_PRO_DEV', true );` to `wp-config.php` to load the Pro features without Freemius and a license: `dev/pro.php` loads `includes/pro/` and makes `lumena_blocks_is_pro()` return true. The `dev/` folder is not in the distributed zip. Run `npm run build` so that `build/pro/` exists.

## Freemius setup

Set `id` and `public_key` of the product in `lumena_blocks_freemius_config()` (`includes/freemius.php`). Until then Freemius does not start and only the free features are loaded. To test the Pro version locally, follow the Freemius documentation on testing the premium version (`WP_FS__DEV_MODE` and the product secret key in `wp-config.php`).
