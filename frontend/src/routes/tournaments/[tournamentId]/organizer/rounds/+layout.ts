import type { LayoutLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { setWarnings } from '#lib/utils/GlobalMessageState.svelte.ts';
import { loadRoundsData } from '#lib/utils/roundsData.ts';

export const load: LayoutLoad = async ({ params, fetch }) => {
	const tournamentId = parseInt(params.tournamentId);
	const [data, warning] = await Promise.all([
		loadRoundsData(tournamentId, fetch),
		v1Api.loadTableCountWarning(tournamentId, fetch)
	]);
	setWarnings(warning ? [warning] : []);

	return data;
};
