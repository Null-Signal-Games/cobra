import type { Deck } from '#lib/model/Deck.ts';
import { Player } from '#lib/model/Player.ts';
import { loadPlayerDecks } from '#lib/utils/deckData.ts';
import { convertNrdbDeck, getPrintings } from '#lib/utils/decks.svelte.ts';
import { betaApi } from '#lib/api/beta.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const parentData = await parent();

	// Load decks from NRDB
	const nrdbDecks =
		parentData.player && parentData.player.id
			? betaApi
					.loadNrdbDecks(parseInt(params.tournamentId), parentData.player.id, fetch)
					.then(async (nrdbDecks) => {
						let decks: Deck[] = [];
						if (nrdbDecks.length > 0) {
							const printings = await getPrintings(fetch);
							if (printings.size > 0) {
								decks = nrdbDecks.map((d) => convertNrdbDeck(d, printings));
							}
						}
						return decks;
					})
			: Promise.resolve([]);

	// Load decks for current tournament
	const { corpDeck, runnerDeck } = await loadPlayerDecks(
		parseInt(params.tournamentId),
		parentData.player ?? new Player(),
		parentData.user?.id,
		undefined /* options */,
		fetch
	);

	return {
		nrdbDecks: nrdbDecks,
		originalCorpDeck: corpDeck,
		originalRunnerDeck: runnerDeck
	};
};
