import type { LayoutLoad } from './$types';
import { loadRoundsData } from '#lib/utils/roundsData.ts';

export const load: LayoutLoad = ({ params, fetch }) =>
	loadRoundsData(parseInt(params.tournamentId), fetch);
