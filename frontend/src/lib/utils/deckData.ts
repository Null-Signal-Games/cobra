import { v1Api } from '#lib/api/v1.ts';
import { Deck } from '#lib/model/Deck.ts';
import type { Side } from '#lib/model/Pairing.ts';
import type { Player } from '#lib/model/Player.ts';
import { sortCards } from '#lib/utils/decks.svelte.ts';

// Wrap a deck with the player names and a boolean for if the deck belongs to the current user.
function withOwner(deck: Deck, playerName: string | null, viewerId?: number): Deck {
	return {
		...deck,
		details: {
			...deck.details,
			player_name: playerName,
			mine: viewerId !== undefined && deck.details.user_id === viewerId
		}
	};
}

// A player's decks, with an empty deck for a side they haven't registered or the viewer can't see.
export async function loadPlayerDecks(
	tournamentId: number,
	player: Player,
	viewerId?: number,
	options?: { side?: Side },
	altFetch = fetch
): Promise<{ corpDeck: Deck; runnerDeck: Deck }> {
	const decks = player.id
		? await v1Api.loadDecks(
				tournamentId,
				{ playerId: player.id, sideId: options?.side },
				altFetch
			)
		: [];

	function deckFor(side: Side): Deck {
		const deck = decks.find((d) => d.details.side_id === side);
		if (!deck) {
			return new Deck(side);
		}
		sortCards(deck.cards);
		return withOwner(deck, player.name, viewerId);
	}

	return { corpDeck: deckFor('corp'), runnerDeck: deckFor('runner') };
}

// Every deck the viewer can see, with player names.
export async function loadTournamentDecks(
	tournamentId: number,
	players: Player[],
	altFetch = fetch
): Promise<Deck[]> {
	const decks = await v1Api.loadDecks(tournamentId, undefined /* options */, altFetch);
	const namesById = new Map(players.map((p) => [p.id, p.name]));

	return decks.map((d) => withOwner(d, namesById.get(d.details.player_id) ?? null));
}
