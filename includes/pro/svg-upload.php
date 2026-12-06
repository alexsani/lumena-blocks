<?php
/**
 * Pro: SVG files in the Media Library, used as custom icons by the Icon
 * block.
 *
 * WordPress does not accept SVG uploads, because an SVG file can hold
 * scripts. Lumena Blocks Pro accepts them from the users who can upload
 * files and sanitizes every file before it is saved, with the allowlist of
 * custom-svg.php: what is not a shape is removed, and a file without shapes
 * is refused.
 *
 * @package LumenaBlocks
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Whether the current user can upload SVG files.
 *
 * @return bool
 */
function lumena_blocks_pro_can_upload_svg() {
	/**
	 * Filters whether the current user can upload SVG files to the Media
	 * Library. Return false to turn SVG uploads off.
	 *
	 * @param bool $can_upload Whether the user can upload files.
	 */
	return (bool) apply_filters( 'lumena_blocks_pro_can_upload_svg', current_user_can( 'upload_files' ) );
}

/**
 * Whether a file name has the .svg extension.
 *
 * @param string $filename File name.
 * @return bool
 */
function lumena_blocks_pro_is_svg_name( $filename ) {
	return 'svg' === strtolower( pathinfo( (string) $filename, PATHINFO_EXTENSION ) );
}

/**
 * Adds SVG to the file types allowed in the Media Library.
 *
 * @param array<string, string> $mimes Allowed MIME types by extension.
 * @return array<string, string> Allowed MIME types.
 */
function lumena_blocks_pro_svg_mime( $mimes ) {
	if ( lumena_blocks_pro_can_upload_svg() ) {
		$mimes['svg'] = 'image/svg+xml';
	}
	return $mimes;
}
add_filter( 'upload_mimes', 'lumena_blocks_pro_svg_mime' );

/**
 * Accepts the SVG files whose content type is not detected as SVG, such as
 * files without the XML declaration.
 *
 * @param array    $data     File data: ext, type and proper_filename.
 * @param string   $file     Full path to the file.
 * @param string   $filename File name.
 * @param string[] $mimes    Allowed MIME types, or null for the defaults.
 * @return array File data.
 */
function lumena_blocks_pro_svg_filetype( $data, $file, $filename, $mimes ) {
	unset( $file, $mimes );
	if ( empty( $data['ext'] ) && lumena_blocks_pro_is_svg_name( $filename ) && lumena_blocks_pro_can_upload_svg() ) {
		$data['ext']  = 'svg';
		$data['type'] = 'image/svg+xml';
	}
	return $data;
}
add_filter( 'wp_check_filetype_and_ext', 'lumena_blocks_pro_svg_filetype', 10, 4 );

/**
 * Sanitizes an uploaded SVG file, or refuses it.
 *
 * The file is rewritten with the sanitized markup before WordPress moves it
 * to the uploads folder.
 *
 * @param array $file Uploaded file: name, type, tmp_name, size, error.
 * @return array Uploaded file, with `error` set if it is refused.
 */
function lumena_blocks_pro_sanitize_svg_upload( $file ) {
	if ( ! empty( $file['error'] ) || ! lumena_blocks_pro_is_svg_name( $file['name'] ?? '' ) ) {
		return $file;
	}

	if ( ! lumena_blocks_pro_can_upload_svg() ) {
		$file['error'] = __( 'You are not allowed to upload SVG files.', 'lumena-blocks' );
		return $file;
	}

	$path = $file['tmp_name'] ?? '';
	if ( ! $path || ! is_readable( $path ) || filesize( $path ) > lumena_blocks_pro_svg_max_size() ) {
		$file['error'] = __( 'The SVG file is larger than 100 KB.', 'lumena-blocks' );
		return $file;
	}

	$icon = lumena_blocks_pro_parse_svg( file_get_contents( $path ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Temporary file of the upload.
	if ( ! $icon ) {
		$file['error'] = __( 'This SVG file has no shapes that can be used as an icon.', 'lumena-blocks' );
		return $file;
	}

	file_put_contents( $path, lumena_blocks_pro_svg_markup( $icon ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Temporary file of the upload.
	clearstatcache( true, $path );
	$file['size'] = filesize( $path );
	$file['type'] = 'image/svg+xml';

	return $file;
}
add_filter( 'wp_handle_upload_prefilter', 'lumena_blocks_pro_sanitize_svg_upload' );
add_filter( 'wp_handle_sideload_prefilter', 'lumena_blocks_pro_sanitize_svg_upload' );

/**
 * Gives SVG files a preview in the Media Library, which shows a generic file
 * icon for the attachments without image sizes.
 *
 * @param array   $response   Attachment data for JavaScript.
 * @param WP_Post $attachment Attachment.
 * @return array Attachment data.
 */
function lumena_blocks_pro_svg_attachment_preview( $response, $attachment ) {
	unset( $attachment );
	if ( 'image/svg+xml' !== ( $response['mime'] ?? '' ) || ! empty( $response['sizes'] ) ) {
		return $response;
	}

	$response['sizes'] = array(
		'full' => array(
			'url'         => $response['url'],
			'width'       => 150,
			'height'      => 150,
			'orientation' => 'landscape',
		),
	);
	return $response;
}
add_filter( 'wp_prepare_attachment_for_js', 'lumena_blocks_pro_svg_attachment_preview', 10, 2 );
