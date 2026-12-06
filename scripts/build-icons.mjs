/**
 * Generates the icon sets of the Icon block from their npm packages.
 *
 * For every set it writes:
 *
 * - `<set>/<character>.php`: attributes and the icons whose name starts with
 *   that character, read on the server (cached by OPcache);
 * - `<set>.json`: attributes, icons and search tags, fetched by the editor;
 *
 * plus the license of the library. Free sets go to build/icons/, Pro sets to
 * build/pro/icons/, which the free version does not contain.
 *
 * Usage: node scripts/build-icons.mjs
 */

import {
	copyFile,
	mkdir,
	readdir,
	readFile,
	rm,
	writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join( dirname( fileURLToPath( import.meta.url ) ), '..' );
const modules = join( root, 'node_modules' );

/**
 * Root attributes that are the same for every icon of a set and are set by
 * render.php instead (size, accessibility) or not needed (class).
 */
const DROPPED_ATTRIBUTES = [ 'xmlns', 'width', 'height', 'class' ];

/**
 * Search tags of Lucide: name => array of tags.
 *
 * @return {Promise<Object<string, string[]>>} Tags.
 */
async function lucideTags() {
	return JSON.parse(
		await readFile( join( modules, 'lucide-static/tags.json' ), 'utf8' )
	);
}

/**
 * Search tags of Tabler: name => array of tags.
 *
 * @return {Promise<Object<string, string[]>>} Tags.
 */
async function tablerTags() {
	const icons = JSON.parse(
		await readFile( join( modules, '@tabler/icons/icons.json' ), 'utf8' )
	);
	return Object.fromEntries(
		Object.values( icons ).map( ( icon ) => [
			icon.name,
			[ ...( icon.tags || [] ), icon.category || '' ],
		] )
	);
}

/**
 * Search tags of Phosphor: name => array of tags.
 *
 * @return {Promise<Object<string, string[]>>} Tags.
 */
async function phosphorTags() {
	const { icons } = await import( '@phosphor-icons/core' );
	return Object.fromEntries(
		icons.map( ( icon ) => [
			icon.name,
			[
				...icon.tags.filter( ( tag ) => ! tag.startsWith( '*' ) ),
				...icon.categories,
			],
		] )
	);
}

const PHOSPHOR_WEIGHTS = [
	'regular',
	'thin',
	'light',
	'bold',
	'fill',
	'duotone',
];

/**
 * Icon sets: npm package, folder of its SVG files, file name suffix, search
 * tags and output (free or Pro).
 */
const SETS = [
	{
		slug: 'lucide',
		package: 'lucide-static',
		dir: 'icons',
		tags: lucideTags,
		pro: false,
	},
	{
		slug: 'tabler-outline',
		package: '@tabler/icons',
		dir: 'icons/outline',
		tags: tablerTags,
		pro: true,
	},
	{
		slug: 'tabler-filled',
		package: '@tabler/icons',
		dir: 'icons/filled',
		tags: tablerTags,
		pro: true,
	},
	...PHOSPHOR_WEIGHTS.map( ( weight ) => ( {
		slug: `phosphor-${ weight }`,
		package: '@phosphor-icons/core',
		dir: `assets/${ weight }`,
		suffix: 'regular' === weight ? '' : `-${ weight }`,
		tags: phosphorTags,
		pro: true,
	} ) ),
];

/**
 * Splits an SVG file into root attributes and inner markup.
 *
 * @param {string} svg SVG file content.
 * @return {{attributes: Object<string, string>, body: string}} Parsed icon.
 */
function parseSvg( svg ) {
	const source = svg.replace( /<!--[\s\S]*?-->/g, '' );
	const match = source.match( /<svg\b([^>]*)>([\s\S]*)<\/svg>/ );
	if ( ! match ) {
		throw new Error( 'Not an SVG file' );
	}

	const attributes = {};
	for ( const [ , name, value ] of match[ 1 ].matchAll(
		/([\w:-]+)="([^"]*)"/g
	) ) {
		if ( ! DROPPED_ATTRIBUTES.includes( name ) ) {
			attributes[ name ] = value;
		}
	}

	const body = match[ 2 ]
		// Tabler: transparent bounding box, not needed to draw the icon.
		.replace(
			/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/,
			''
		)
		.replace( />\s+</g, '><' )
		.replace( /\s+\/>/g, '/>' )
		.replace( /\s+/g, ' ' )
		.trim();

	return { attributes, body };
}

/**
 * Exports a value as PHP code.
 *
 * @param {*} value String or plain object of strings.
 * @return {string} PHP code.
 */
function toPhp( value ) {
	if ( 'string' === typeof value ) {
		return `'${ value.replace( /\\/g, '\\\\' ).replace( /'/g, "\\'" ) }'`;
	}
	const entries = Object.entries( value ).map(
		( [ key, item ] ) => `${ toPhp( key ) }=>${ toPhp( item ) }`
	);
	return `array(${ entries.join( ',' ) })`;
}

/**
 * Builds one icon set.
 *
 * @param {Object} set Set settings.
 * @return {Promise<number>} Number of icons.
 */
async function buildSet( set ) {
	const dir = join( modules, set.package, set.dir );
	const suffix = set.suffix || '';
	const files = ( await readdir( dir ) )
		.filter( ( file ) => file.endsWith( `${ suffix }.svg` ) )
		.sort();
	const tags = await set.tags();
	const pkg = JSON.parse(
		await readFile( join( modules, set.package, 'package.json' ), 'utf8' )
	);

	let attributes = null;
	const icons = {};
	const iconTags = {};

	for ( const file of files ) {
		const name = file.slice( 0, -`${ suffix }.svg`.length );
		const icon = parseSvg( await readFile( join( dir, file ), 'utf8' ) );

		if ( ! attributes ) {
			attributes = icon.attributes;
		} else if (
			JSON.stringify( icon.attributes ) !== JSON.stringify( attributes )
		) {
			// eslint-disable-next-line no-console
			console.warn(
				`${ set.slug }: ${ name } has different root attributes, skipped.`
			);
			continue;
		}

		icons[ name ] = icon.body;
		if ( tags[ name ]?.length ) {
			iconTags[ name ] = [ ...new Set( tags[ name ] ) ]
				.join( ' ' )
				.toLowerCase();
		}
	}

	const out = join( root, set.pro ? 'build/pro/icons' : 'build/icons' );
	await rm( join( out, set.slug ), { recursive: true, force: true } );
	await mkdir( join( out, set.slug ), { recursive: true } );

	// PHP: one file per first character of the icon names.
	const notice = `${ pkg.name } ${ pkg.version }, ${ pkg.license } license. Generated by scripts/build-icons.mjs: do not edit.`;
	const chunks = {};
	for ( const [ name, body ] of Object.entries( icons ) ) {
		( chunks[ name[ 0 ] ] ??= {} )[ name ] = body;
	}
	for ( const [ char, chunk ] of Object.entries( chunks ) ) {
		await writeFile(
			join( out, set.slug, `${ char }.php` ),
			`<?php\n// ${ notice }\nreturn ${ toPhp( {
				attributes,
				icons: chunk,
			} ) };\n`
		);
	}

	await writeFile(
		join( out, `${ set.slug }.json` ),
		JSON.stringify( { attributes, icons, tags: iconTags } )
	);
	await copyFile(
		join( modules, set.package, 'LICENSE' ),
		join( out, `${ pkg.name.replace( /^@|\/.*$/g, '' ) }-license.txt` )
	);

	return Object.keys( icons ).length;
}

for ( const set of SETS ) {
	const count = await buildSet( set );
	// eslint-disable-next-line no-console
	console.log( `${ set.slug }: ${ count } icons` );
}
