import type { Deck } from '#lib/model/Deck.ts';
import { Player } from '#lib/model/Player.ts';
import { loadPlayerDecks } from '#lib/utils/deckData.ts';
import { convertNrdbPrintingDeck, getPrintings } from '#lib/utils/decks.svelte.ts';
import { v1Api } from '#lib/api/v1.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const parentData = await parent();

	// Load decks from NRDB
	const nrdbDecks =
		parentData.player && parentData.player.id
			? v1Api.loadNrdbPrintingDecks(fetch).then(async (nrdbDecks) => {
					let decks: Deck[] = [];
					if (nrdbDecks.length > 0) {
						const printings = await getPrintings(fetch);
						if (printings.size > 0) {
							decks = nrdbDecks.map((d) => convertNrdbPrintingDeck(d, printings));
						}
					}
					return decks;
				})
			: Promise.resolve([]);

	// The page handles a failure, but it can happen before the page renders, which would crash the server.
	nrdbDecks.catch(() => {});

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
