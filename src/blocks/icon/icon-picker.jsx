/**
 * Icon picker: a modal to search and choose an icon of any registered set.
 *
 * This module and its styles are a separate chunk, downloaded the first time
 * the picker is opened. Only a page of icons is rendered at a time, so even
 * the largest sets stay fast.
 */

import { __, _n, sprintf } from '@wordpress/i18n';
import {
	Button,
	Modal,
	SearchControl,
	SelectControl,
	Spinner,
} from '@wordpress/components';
import { useDeferredValue, useMemo, useState } from '@wordpress/element';

import { proLabel } from '../../shared/pro-badge';
import IconSvg from './icon-svg';
import { useIconSet, getIconSets } from './use-icon-set';
import './icon-picker.scss';

/**
 * Number of icons rendered at a time.
 */
const PAGE_SIZE = 180;

/**
 * Icon picker modal.
 *
 * @param {Object}   props          Component props.
 * @param {string}   props.set      Set of the current icon.
 * @param {string}   props.icon     Current icon name.
 * @param {Function} props.onSelect Called with `{ set, icon }`.
 * @param {Function} props.onClose  Called when the modal is closed.
 * @return {Element} Modal element.
 */
export default function IconPicker( { set, icon, onSelect, onClose } ) {
	const sets = getIconSets();
	const [ setSlug, setSetSlug ] = useState( () =>
		sets.some( ( item ) => item.slug === set ) ? set : sets[ 0 ]?.slug
	);
	const [ search, setSearch ] = useState( '' );
	const [ limit, setLimit ] = useState( PAGE_SIZE );
	const query = useDeferredValue( search.trim().toLowerCase() );
	const { status, data } = useIconSet( setSlug );

	const names = useMemo( () => {
		if ( ! data ) {
			return [];
		}
		const all = Object.keys( data.icons );
		if ( ! query ) {
			return all;
		}
		return all.filter(
			( name ) =>
				name.includes( query ) || data.tags[ name ]?.includes( query )
		);
	}, [ data, query ] );

	const changeSet = ( value ) => {
		setSetSlug( value );
		setLimit( PAGE_SIZE );
	};

	const changeSearch = ( value ) => {
		setSearch( value );
		setLimit( PAGE_SIZE );
	};

	return (
		<Modal
			title={ __( 'Choose icon', 'lumena-blocks' ) }
			onRequestClose={ onClose }
			size="large"
			className="lumena-icon-picker"
		>
			<div className="lumena-icon-picker__filters">
				<SearchControl
					label={ __( 'Search icons', 'lumena-blocks' ) }
					value={ search }
					onChange={ changeSearch }
					__nextHasNoMarginBottom
				/>
				{ sets.length > 1 && (
					<SelectControl
						label={ __( 'Library', 'lumena-blocks' ) }
						hideLabelFromVision
						value={ setSlug }
						options={ sets.map( ( item ) => ( {
							value: item.slug,
							label: item.pro ? proLabel( item.label ) : item.label,
						} ) ) }
						onChange={ changeSet }
						__next40pxDefaultSize
						__nextHasNoMarginBottom
					/>
				) }
			</div>

			{ 'loading' === status && <Spinner /> }

			{ ( 'error' === status || 'missing' === status ) && (
				<p>
					{ __( 'The icons could not be loaded.', 'lumena-blocks' ) }
				</p>
			) }

			{ 'ready' === status && (
				<>
					<p className="lumena-icon-picker__count">
						{ sprintf(
							/* translators: %d: number of icons. */
							_n(
								'%d icon',
								'%d icons',
								names.length,
								'lumena-blocks'
							),
							names.length
						) }
					</p>
					<div className="lumena-icon-picker__grid">
						{ names.slice( 0, limit ).map( ( name ) => (
							<Button
								key={ name }
								className="lumena-icon-picker__item"
								isPressed={ setSlug === set && name === icon }
								onClick={ () =>
									onSelect( { set: setSlug, icon: name } )
								}
							>
								<IconSvg set={ data } name={ name } />
								<span className="lumena-icon-picker__name">
									{ name }
								</span>
							</Button>
						) ) }
					</div>
					{ names.length > limit && (
						<Button
							variant="secondary"
							className="lumena-icon-picker__more"
							onClick={ () => setLimit( limit + PAGE_SIZE ) }
						>
							{ __( 'Show more', 'lumena-blocks' ) }
						</Button>
					) }
				</>
			) }
		</Modal>
	);
}
