import type { PageLoad } from './$types';
import { betaApi } from '#lib/api/beta.ts';
import { v1Api } from '#lib/api/v1.ts';

export const load: PageLoad = async ({ params, fetch }) => {
	const tournamentId = parseInt(params.tournamentId);

	const [stats, stages, rounds] = await Promise.all([
		betaApi.loadStats(tournamentId, fetch),
		v1Api.loadStages(tournamentId, fetch),
		v1Api.loadRounds(tournamentId, fetch)
	]);

	const hasCut = stages.length > 1 && stages.some((s) => s.is_elimination);
	const cutStats = hasCut ? await betaApi.loadCutStats(tournamentId, fetch) : null;

	return {
		stages: stages,
		rounds: rounds,
		stats: stats,
		cutStats
	};
};
