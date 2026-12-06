/**
 * CSS values written by the blocks and the block extensions.
 */

/**
 * Whether a string is a single CSS value that is safe to write in a
 * declaration: lengths, colors, keywords and functions such as calc(),
 * clamp(), var() and url(#id).
 *
 * Characters that end a declaration or a rule, start another one or open a
 * URL with a protocol are not allowed, so the value cannot add declarations
 * of its own. Keep it in sync with lumena_blocks_is_safe_css_value() in
 * includes/helpers.php.
 *
 * @param {*} value Value to check.
 * @return {boolean} Whether the value is safe.
 */
export function isSafeCssValue( value ) {
	return (
		'string' === typeof value &&
		/^[a-zA-Z0-9#(),.%\s\/+*_-]{1,200}$/.test( value )
	);
}
