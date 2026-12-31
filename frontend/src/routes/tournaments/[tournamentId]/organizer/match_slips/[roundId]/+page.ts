import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	await parent();
	const tournamentId = parseInt(params.tournamentId, 10);
	const roundId = parseInt(params.roundId, 10);

	const [rounds, playersResponse, { pairings }] = await Promise.all([
		v1Api.loadRounds(tournamentId, fetch),
		v1Api.loadPlayers(tournamentId, undefined /* options */, fetch),
		v1Api.loadPairings(tournamentId, { roundId }, fetch)
	]);

	return {
		round: rounds.find((r) => r.id === roundId),
		pairings,
		playersById: new Map(
			playersResponse.data
				.map((p) => v1Adapter.adaptPlayer(p, playersResponse.included))
				.map((p) => [p.id, p])
		)
	};
};
