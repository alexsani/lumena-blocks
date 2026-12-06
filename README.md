# Lumena Blocks

Blocks for the Lumena theme and any block theme, distributed as freemium through [Freemius](https://freemius.com/). The user documentation is in `readme.txt`.

## Requirements

- WordPress 6.8+, PHP 7.4+
- Node.js 20+ and Composer for development

## Development

```sh
composer install   # Freemius SDK in vendor/
npm install
npm start          # watch and rebuild
npm run build      # production build
npm run lint:js
npm run lint:css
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
  freemius.php           Freemius settings and start, lumena_blocks_is_pro()
  blocks.php             Free blocks registration, Lumena category
  icons.php              Icon sets of the Icon block
  extensions.php         Block extensions loader and editor script
  extensions/            One file per extension: responsive spacing, visibility
  pro/                   Pro only (PHP)
    pro.php              Pro blocks, Pro attributes, Pro editor controls, Pro icon sets
    custom-svg.php       Custom SVG icons: sanitizing and rendering
dev/
  pro.php                Loads the Pro features in development (not distributed)
scripts/
  build-icons.mjs        Generates the icon sets from their npm packages
src/
  blocks/<block>/        Free blocks, one folder each → build/blocks/
  extensions/            Editor code of the block extensions → build/extensions/
  shared/                Block icons, PRO badge, devices and device switch, canvas styles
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

## Block extensions

Features added to every block that supports them, core blocks included. Their options are stored in the block comment only, so turning the plugin off leaves the content valid.

- **Responsive spacing** (`lumenaSpacing`): tablet (≤ 1024px) and mobile (≤ 600px) padding and margin, in the Dimensions panel of the Styles tab, for the blocks that support padding or margin. Mobile inherits from tablet, tablet from desktop.
- **Visibility** (`lumenaVisibility`): hide a block on desktop, tablet or mobile, in the Visibility panel of the Styles tab. A block hidden on every device is not rendered.

Both panels have the device switch of `src/shared/devices.js`: a small icon next to the control label (`DeviceLabel`) that opens the device menu and changes the preview of the whole editor; reuse it in any block with responsive options. In the editor the values of the previewed device are applied to the block directly (`src/shared/canvas-style.js`), because the narrowed canvas would also trigger media queries on Desktop. On the front end the CSS goes through the style engine: no stylesheet, rules printed only on the pages that use them.

## Free and Pro

One codebase produces both versions. When a release is deployed, Freemius builds the free version without:

- the paths in the `@fs_premium_only` header of `lumena-blocks.php` (`/includes/pro/`, `/build/pro/`);
- files and folders whose name ends with `__premium_only`;
- the code inside `if ( lumena_fs()->is__premium_only() ) { ... }`.

So the free version on wordpress.org contains no locked code. Pro code is loaded only with a valid license or trial (`lumena_fs()->can_use_premium_code()`).

| Pro feature | Where |
| --- | --- |
| Pro block | `src/pro/blocks/<block>/` |
| Pro attribute of a free block | `lumena_blocks_pro_attributes()` in `includes/pro/pro.php`; the editor receives it with the server-side definition |
| Pro control of a free block | `controls` in `src/pro/extensions/index.jsx` (`editor.BlockEdit` filter) |
| Pro output of a free block | filters in its `render.php`, e.g. `lumena_blocks_slider_wrapper_attributes` |
| PRO tag next to a Pro option | `<ProBadge />` or `proLabel()` (text-only controls) from `src/shared/pro-badge.jsx` |
| Upgrade hints in shared code | `lumena_blocks_is_pro()` |

Pro attribute names start with `pro` (e.g. `proAutoplay`). Without the Pro version they stay in the block comment and are ignored.

## Pro in development

Add `define( 'LUMENA_BLOCKS_PRO_DEV', true );` to `wp-config.php` to load the Pro features without Freemius and a license: `dev/pro.php` loads `includes/pro/` and makes `lumena_blocks_is_pro()` return true. The `dev/` folder is not in the distributed zip. Run `npm run build` so that `build/pro/` exists.

## Freemius setup

Set `id` and `public_key` of the product in `lumena_blocks_freemius_config()` (`includes/freemius.php`). Until then Freemius does not start and only the free features are loaded. To test the Pro version locally, follow the Freemius documentation on testing the premium version (`WP_FS__DEV_MODE` and the product secret key in `wp-config.php`).
