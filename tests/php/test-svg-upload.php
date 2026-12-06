<?php
/**
 * Tests of the SVG files of the Media Library, used as custom icons.
 *
 * @package LumenaBlocks
 */

/**
 * SVG uploads and Media Library icons.
 */
class Lumena_Blocks_Svg_Upload_Test extends WP_UnitTestCase {

	/**
	 * Temporary files made by the tests.
	 *
	 * @var string[]
	 */
	private $files = array();

	/**
	 * Logs in an author, who can upload files.
	 */
	public function set_up() {
		parent::set_up();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'author' ) ) );
	}

	/**
	 * Removes the temporary files.
	 */
	public function tear_down() {
		foreach ( $this->files as $file ) {
			if ( file_exists( $file ) ) {
				unlink( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.unlink_unlink -- Test file.
			}
		}
		parent::tear_down();
	}

	/**
	 * Writes a temporary file.
	 *
	 * @param string $content File content.
	 * @return string File path.
	 */
	private function temp_file( $content ) {
		$dir = wp_upload_dir()['basedir'];
		wp_mkdir_p( $dir );
		// In the uploads folder, as the files of the Media Library.
		$file          = wp_unique_filename( $dir, 'lumena-icon.svg' );
		$file          = trailingslashit( $dir ) . $file;
		$this->files[] = $file;
		file_put_contents( $file, $content ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Test file.
		return $file;
	}

	/**
	 * Runs the upload filter on a file.
	 *
	 * @param string $content File content.
	 * @param string $name    File name.
	 * @return array Uploaded file after the filter.
	 */
	private function upload( $content, $name = 'icon.svg' ) {
		$path = $this->temp_file( $content );
		return lumena_blocks_pro_sanitize_svg_upload(
			array(
				'name'     => $name,
				'type'     => 'image/svg+xml',
				'tmp_name' => $path,
				'size'     => filesize( $path ),
				'error'    => 0,
			)
		);
	}

	/**
	 * SVG is allowed only for the users who can upload files.
	 */
	public function test_svg_mime_depends_on_upload_capability() {
		$this->assertSame( 'image/svg+xml', lumena_blocks_pro_svg_mime( array() )['svg'] );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertArrayNotHasKey( 'svg', lumena_blocks_pro_svg_mime( array() ) );
	}

	/**
	 * SVG uploads can be turned off with a filter.
	 */
	public function test_svg_uploads_can_be_turned_off() {
		add_filter( 'lumena_blocks_pro_can_upload_svg', '__return_false' );
		$mimes = lumena_blocks_pro_svg_mime( array() );
		$file  = $this->upload( '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>' );
		remove_filter( 'lumena_blocks_pro_can_upload_svg', '__return_false' );

		$this->assertArrayNotHasKey( 'svg', $mimes );
		$this->assertNotEmpty( $file['error'] );
	}

	/**
	 * An uploaded file is rewritten with the sanitized markup.
	 */
	public function test_upload_is_sanitized() {
		$file = $this->upload( '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="20" height="10" onload="alert(1)"><script>alert(2)</script><path d="M0 0h20" onclick="alert(3)"/></svg>' );

		$this->assertSame( 0, $file['error'] );
		$this->assertSame(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><path d="M0 0h20" /></svg>',
			file_get_contents( $file['tmp_name'] ) // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Test file.
		);
		$this->assertSame( filesize( $file['tmp_name'] ), $file['size'] );
	}

	/**
	 * A file without shapes, or too large, is refused.
	 */
	public function test_invalid_upload_is_refused() {
		$this->assertNotEmpty( $this->upload( '<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>' )['error'] );
		$this->assertNotEmpty( $this->upload( 'not an svg' )['error'] );
		$this->assertNotEmpty( $this->upload( '<svg viewBox="0 0 1 1"><path d="' . str_repeat( 'M0 0', 30000 ) . '"/></svg>' )['error'] );
	}

	/**
	 * Files that are not SVG are not changed.
	 */
	public function test_other_files_are_not_changed() {
		$content = '<script>alert(1)</script>';
		$file    = $this->upload( $content, 'notes.txt' );

		$this->assertSame( 0, $file['error'] );
		$this->assertSame( $content, file_get_contents( $file['tmp_name'] ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Test file.
	}

	/**
	 * An SVG file of the Media Library is the icon of the media set.
	 */
	public function test_media_icon() {
		$path          = $this->temp_file( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><circle r="5"/><script>alert(1)</script></svg>' );
		$attachment_id = self::factory()->attachment->create(
			array(
				'file'           => $path,
				'post_mime_type' => 'image/svg+xml',
			)
		);

		$icon = lumena_blocks_pro_custom_icon(
			null,
			array(
				'set'        => 'media',
				'proMediaId' => $attachment_id,
			)
		);

		$this->assertSame(
			array(
				'viewBox' => '0 0 24 24',
				'fill'    => 'currentColor',
			),
			$icon['attributes']
		);
		$this->assertSame( '<circle r="5" />', $icon['body'] );
	}

	/**
	 * Attachments that are not SVG files are not icons.
	 */
	public function test_other_attachments_are_not_icons() {
		$path          = $this->temp_file( '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>' );
		$attachment_id = self::factory()->attachment->create(
			array(
				'file'           => $path,
				'post_mime_type' => 'image/png',
			)
		);

		$this->assertNull( lumena_blocks_pro_media_icon( $attachment_id ) );
		$this->assertNull( lumena_blocks_pro_media_icon( 0 ) );
		$this->assertNull( lumena_blocks_pro_media_icon( PHP_INT_MAX ) );
		$this->assertNull(
			lumena_blocks_pro_custom_icon(
				array( 'body' => 'set icon' ),
				array(
					'set'        => 'media',
					'proMediaId' => 0,
				)
			)
		);
	}

	/**
	 * SVG attachments get a preview in the Media Library.
	 */
	public function test_svg_attachment_preview() {
		$response = lumena_blocks_pro_svg_attachment_preview(
			array(
				'mime' => 'image/svg+xml',
				'url'  => 'https://example.org/icon.svg',
			),
			new WP_Post( new stdClass() )
		);

		$this->assertSame( 'https://example.org/icon.svg', $response['sizes']['full']['url'] );
	}

	/**
	 * An icon of the Accordion chosen in the Media Library is printed inline,
	 * sanitized, with the size and class of the accordion icons.
	 */
	public function test_accordion_media_icon() {
		$path          = $this->temp_file( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24" onclick="alert(1)"/></svg>' );
		$attachment_id = self::factory()->attachment->create(
			array(
				'file'           => $path,
				'post_mime_type' => 'image/svg+xml',
			)
		);

		$svg = lumena_blocks_icon_markup(
			array(
				'set'  => 'media',
				'icon' => 'media',
				'id'   => $attachment_id,
			),
			'18px',
			'lumena-accordion-item__icon'
		);

		$this->assertSame(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18px" height="18px" class="lumena-accordion-item__icon" aria-hidden="true" focusable="false"><path d="M0 0h24" /></svg>',
			$svg
		);
		$this->assertSame(
			'',
			lumena_blocks_icon_markup(
				array(
					'set'  => 'media',
					'icon' => 'media',
				),
				'18px'
			)
		);
	}
}
