import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { sideOf } from '#lib/model/Pairing.ts';
import { Player } from '#lib/model/Player.ts';
import { loadPlayerDecks } from '#lib/utils/deckData.ts';

export const load: PageLoad = async ({ parent, params, fetch }) => {
	const { user, stages, roundsByStageId, pairingsByRoundId, playersById } = await parent();
	const tournamentId = parseInt(params.tournamentId);
	const roundId = parseInt(params.roundId);
	const pairingId = parseInt(params.pairingId);

	const pairing = pairingsByRoundId.get(roundId)?.find((p) => p.id === pairingId);
	const stage = stages.find((s) => s.id === pairing?.stage_id);
	const round = roundsByStageId.get(stage?.id ?? 0)?.find((r) => r.id === roundId);
	if (!pairing || !stage || !round) {
		error(404, 'Pairing not found');
	}

	const player1 = playersById.get(pairing.player1_id) ?? new Player();
	const player2 = playersById.get(pairing.player2_id) ?? new Player();
	const player1IsCorp = sideOf(pairing, pairing.player1_id) === 'corp';
	const corpPlayer = player1IsCorp ? player1 : player2;
	const runnerPlayer = player1IsCorp ? player2 : player1;
	const [{ corpDeck }, { runnerDeck }] = await Promise.all([
		loadPlayerDecks(tournamentId, corpPlayer, user?.id, { side: 'corp' }, fetch),
		loadPlayerDecks(tournamentId, runnerPlayer, user?.id, { side: 'runner' }, fetch)
	]);

	return {
		stageName: stage.name,
		roundNumber: round.number,
		tableLabel: pairing.table_label,
		corpPlayer,
		corpPlayerDeck: corpDeck,
		runnerPlayer,
		runnerPlayerDeck: runnerDeck
	};
};
