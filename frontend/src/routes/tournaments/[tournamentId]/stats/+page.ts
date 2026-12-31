import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { groupBy } from '#lib/utils/groupBy.ts';
import { buildCutStats, buildStageStats } from '#lib/utils/statsData.ts';

export const load: PageLoad = async ({ params, fetch }) => {
	const tournamentId = parseInt(params.tournamentId);

	const [identityStats, stages, rounds] = await Promise.all([
		v1Api.loadStageSideIdentityStats(tournamentId, fetch),
		v1Api.loadStages(tournamentId, fetch),
		v1Api.loadRounds(tournamentId, fetch)
	]);

	const statsByStageId = groupBy(identityStats, (s) => s.stage_id);
	const swissStage = stages.find((s) => !s.is_elimination);
	const elimStage = stages.find((s) => s.is_elimination);
	const swiss = (swissStage && statsByStageId.get(swissStage.id)) ?? [];
	const elim = (elimStage && statsByStageId.get(elimStage.id)) ?? [];

	return {
		stages,
		rounds,
		stats: { swiss: buildStageStats(swiss), elim: buildStageStats(elim) },
		cutStats: swissStage && elimStage ? buildCutStats(swiss, elim) : null
	};
};
