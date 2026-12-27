import type { LayoutLoad } from './$types';
import { betaApi } from '#lib/api/beta.ts';
import { loadRoundsData } from '#lib/utils/roundsData.ts';

export const load: LayoutLoad = async ({ params, fetch }) => {
	const tournamentId = parseInt(params.tournamentId);
	const [roundsData, { stages }] = await Promise.all([
		loadRoundsData(tournamentId, fetch),
		betaApi.loadPairings(tournamentId, fetch)
	]);

	// TODO(plural): Drop the beta stages once every page under this layout uses the v1 data.
	return { ...roundsData, stages };
};
