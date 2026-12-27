import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	await parent();
	const tournamentId = parseInt(params.tournamentId, 10);
	const roundId = parseInt(params.roundId, 10);

	const [stages, rounds, playersResponse, { pairings }] = await Promise.all([
		v1Api.loadStages(tournamentId, fetch),
		v1Api.loadRounds(tournamentId, fetch),
		v1Api.loadPlayers(tournamentId, undefined /* options */, fetch),
		v1Api.loadPairings(tournamentId, { roundId: roundId }, fetch)
	]);

	const round = rounds.find((r) => r.id === roundId);

	return {
		round,
		stage: stages.find((s) => s.id === round?.stage_id),
		pairings: pairings.sort((a, b) => a.table_number - b.table_number),
		playersById: new Map(
			playersResponse.data
				.map((p) => v1Adapter.adaptPlayer(p, playersResponse.included))
				.map((p) => [p.id, p])
		)
	};
};
