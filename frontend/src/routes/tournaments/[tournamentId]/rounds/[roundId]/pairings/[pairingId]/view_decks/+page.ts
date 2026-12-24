import type { PageLoad } from './$types';
import { betaApi } from '#lib/api/beta.ts';
import { Player } from '#lib/model/Player.ts';
import { Deck } from '#lib/model/Deck.ts';
import { sortCards } from '#lib/utils/decks.svelte.ts';

export const load: PageLoad = async ({ parent, params, fetch }) => {
	const { stages } = await parent();
	const tournamentId = parseInt(params.tournamentId);
	const roundId = parseInt(params.roundId);
	const pairingId = parseInt(params.pairingId);

	const props = {
		stageName: '',
		roundNumber: 0,
		tableLabel: '',
		corpPlayer: new Player(),
		corpPlayerDeck: new Deck('corp'),
		runnerPlayer: new Player(),
		runnerPlayerDeck: new Deck('runner')
	};
	for (const stage of stages) {
		const round = stage.rounds.find((r) => r.id === roundId);
		if (!round) {
			continue;
		}

		const pairing = round.pairings.find((p) => p.id === pairingId);
		if (!pairing) {
			continue;
		}

		props.stageName = stage.name;
		props.roundNumber = round.number;
		props.tableLabel = pairing.table_label;

		if (pairing.player1.side === 'corp') {
			props.corpPlayer = pairing.player1;
			props.runnerPlayer = pairing.player2;
		} else {
			props.corpPlayer = pairing.player2;
			props.runnerPlayer = pairing.player1;
		}

		const corpDeck = props.corpPlayer.id
			? (await betaApi.loadDecks(tournamentId, props.corpPlayer.id, fetch)).find(
					(d) => d.details.side_id === 'corp'
				)
			: undefined;
		if (corpDeck) {
			props.corpPlayerDeck = corpDeck;
			sortCards(props.corpPlayerDeck.cards);
		}

		const runnerDeck = props.runnerPlayer.id
			? (await betaApi.loadDecks(tournamentId, props.runnerPlayer.id, fetch)).find(
					(d) => d.details.side_id === 'runner'
				)
			: undefined;
		if (runnerDeck) {
			props.runnerPlayerDeck = runnerDeck;
			sortCards(props.runnerPlayerDeck.cards);
		}
	}

	return props;
};
