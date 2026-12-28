import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { betaApi } from '#lib/api/beta.ts';
import { sideOf, type Side } from '#lib/model/Pairing.ts';
import { Player } from '#lib/model/Player.ts';
import { Deck } from '#lib/model/Deck.ts';
import { sortCards } from '#lib/utils/decks.svelte.ts';

export const load: PageLoad = async ({ parent, params, fetch }) => {
	const { stages, roundsByStageId, pairingsByRoundId, playersById } = await parent();
	const tournamentId = parseInt(params.tournamentId);
	const roundId = parseInt(params.roundId);
	const pairingId = parseInt(params.pairingId);

	const pairing = pairingsByRoundId.get(roundId)?.find((p) => p.id === pairingId);
	const stage = stages.find((s) => s.id === pairing?.stage_id);
	const round = roundsByStageId.get(stage?.id ?? 0)?.find((r) => r.id === roundId);
	if (!pairing || !stage || !round) {
		error(404, 'Pairing not found');
	}

	// TODO(plural): Add side constraint to the v1 version of loadDecks so we only load the decks we need.
	async function loadDeck(player: Player, side: Side): Promise<Deck> {
		const decks = player.id ? await betaApi.loadDecks(tournamentId, player.id, fetch) : [];
		const deck = decks.find((d) => d.details.side_id === side) ?? new Deck(side);
		sortCards(deck.cards);
		return deck;
	}

	const player1 = playersById.get(pairing.player1_id) ?? new Player();
	const player2 = playersById.get(pairing.player2_id) ?? new Player();
	const player1IsCorp = sideOf(pairing, pairing.player1_id) === 'corp';
	const corpPlayer = player1IsCorp ? player1 : player2;
	const runnerPlayer = player1IsCorp ? player2 : player1;
	const [corpPlayerDeck, runnerPlayerDeck] = await Promise.all([
		loadDeck(corpPlayer, 'corp'),
		loadDeck(runnerPlayer, 'runner')
	]);

	return {
		stageName: stage.name,
		roundNumber: round.number,
		tableLabel: pairing.table_label,
		corpPlayer,
		corpPlayerDeck,
		runnerPlayer,
		runnerPlayerDeck
	};
};
