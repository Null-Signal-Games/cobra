import { betaApi } from '#lib/api/beta.ts';
import { v1Api } from '#lib/api/v1.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';
import { groupBy } from '#lib/utils/groupBy.ts';

// Everything the player and tournament organizer rounds pages share.
export async function loadRoundsData(tournamentId: number, fetch: typeof globalThis.fetch) {
	const [playersResponse, pairingsData, stages, rounds, { pairings, selfReports }] =
		await Promise.all([
			v1Api.loadPlayers(tournamentId, undefined /* options */, fetch),
			betaApi.loadPairings(tournamentId, fetch),
			v1Api.loadStages(tournamentId, fetch),
			v1Api.loadRounds(tournamentId, fetch),
			v1Api.loadPairings(tournamentId, undefined /* options */, fetch)
		]);
	const playersById = new Map(
		playersResponse.data
			.map((p) => v1Adapter.adaptPlayer(p, playersResponse.included))
			.map((p) => [p.id, p])
	);

	pairings.sort((a, b) => a.table_number - b.table_number);

	return {
		playersById,
		policy: pairingsData.policy,
		stages,
		roundsByStageId: groupBy(rounds, (r) => r.stage_id),
		pairingsByRoundId: groupBy(pairings, (p) => p.round_id),
		selfReportsByPairingId: groupBy(selfReports, (r) => r.pairing_id)
	};
}
