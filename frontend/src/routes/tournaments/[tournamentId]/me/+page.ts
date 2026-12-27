import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';

export const load: PageLoad = async ({ parent, fetch }) => {
	const { user, player, tournamentData } = await parent();
	const tournamentId = tournamentData.tournament.id;
	// The layout returns a blank player for a signed in user who isn't registered.
	const isRegistered = Boolean(user && player?.id);

	const [stages, rounds, playersResponse, { pairings, selfReports }] = await Promise.all([
		v1Api.loadStages(tournamentId, fetch),
		v1Api.loadRounds(tournamentId, fetch),
		v1Api.loadPlayers(tournamentId, undefined /* options */, fetch),
		isRegistered
			? v1Api.loadPairings(tournamentId, { userId: user?.id }, fetch)
			: { pairings: [], selfReports: [] }
	]);

	const stagesById = new Map(stages.map((s) => [s.id, s]));
	const stageNumber = (stageId: number) => stagesById.get(stageId)?.number ?? 0;
	rounds.sort((a, b) => stageNumber(a.stage_id) - stageNumber(b.stage_id) || a.number - b.number);
	const roundOrder = new Map(rounds.map((r, index) => [r.id, index]));
	pairings.sort((a, b) => (roundOrder.get(a.round_id) ?? 0) - (roundOrder.get(b.round_id) ?? 0));

	return {
		player: isRegistered ? player : null,
		stagesById,
		roundsById: new Map(rounds.map((r) => [r.id, r])),
		latestRoundId: rounds.filter((r) => r.stage_id === stages.at(-1)?.id).at(-1)?.id,
		playersById: new Map(
			playersResponse.data
				.map((p) => v1Adapter.adaptPlayer(p, playersResponse.included))
				.map((p) => [p.id, p])
		),
		pairings,
		// The TO gets both players' reports, so if the TO is a player, keep only their self reports.
		myReportsByPairingId: new Map(
			selfReports.filter((r) => r.report_player_id === user?.id).map((r) => [r.pairing_id, r])
		)
	};
};
