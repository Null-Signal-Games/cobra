import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { Deck, type Card } from '#lib/model/Deck.ts';
import { makePlayer } from '#lib/testing/fixtures.ts';
import { loadPlayerDecks, loadTournamentDecks } from '#lib/utils/deckData.ts';

vi.mock('#lib/api/v1.ts', () => ({ v1Api: { loadDecks: vi.fn() } }));

describe('deckData', () => {
	const plural = makePlayer({ id: 1, name: 'plural' });
	const lia = makePlayer({ id: 2, name: 'lia' });

	function makeDeck(player_id: number, side: string, cards: [string, string][] = []) {
		const deck = new Deck(side);
		deck.details.player_id = player_id;
		deck.details.user_id = player_id + 100;
		deck.cards = cards.map(([title, card_type_id]) => ({ title, card_type_id }) as Card);
		return deck;
	}

	beforeEach(() => {
		vi.resetAllMocks();
	});

	describe('loadPlayerDecks', () => {
		it("returns the player's decks with cards sorted by type, then title", async () => {
			vi.mocked(v1Api.loadDecks).mockResolvedValue([
				makeDeck(1, 'runner'),
				makeDeck(1, 'corp', [
					['Ice Wall', 'ice'],
					['Snare!', 'asset'],
					['Enigma', 'ice']
				])
			]);

			const { corpDeck, runnerDeck } = await loadPlayerDecks(7, plural, 101);

			expect(corpDeck.details).toMatchObject({ player_name: 'plural', side_id: 'corp' });
			expect(corpDeck.cards.map((c) => c.title)).toEqual(['Snare!', 'Enigma', 'Ice Wall']);
			expect(runnerDeck.details).toMatchObject({ player_name: 'plural', side_id: 'runner' });
		});

		it.each([
			['the player', 101, true],
			['another user', 102, false],
			['a signed out user', undefined, false]
		])('marks the deck as mine or not for %s', async (_viewer, viewerId, mine) => {
			vi.mocked(v1Api.loadDecks).mockResolvedValue([makeDeck(1, 'corp')]);

			const { corpDeck } = await loadPlayerDecks(7, plural, viewerId);

			expect(corpDeck.details.mine).toBe(mine);
		});

		it('returns empty decks when there are none to see', async () => {
			vi.mocked(v1Api.loadDecks).mockResolvedValue([]);

			expect(await loadPlayerDecks(7, plural)).toEqual({
				corpDeck: new Deck('corp'),
				runnerDeck: new Deck('runner')
			});
		});

		it('does not ask for decks for a bye', async () => {
			await loadPlayerDecks(7, makePlayer({ id: null }));

			expect(v1Api.loadDecks).not.toHaveBeenCalled();
		});
	});

	describe('loadTournamentDecks', () => {
		it("adds each player's name", async () => {
			vi.mocked(v1Api.loadDecks).mockResolvedValue([
				makeDeck(1, 'corp'),
				makeDeck(2, 'corp'),
				makeDeck(1, 'runner')
			]);

			const decks = await loadTournamentDecks(7, [plural, lia]);

			expect(decks.map((d) => [d.details.side_id, d.details.player_name])).toEqual([
				['corp', 'plural'],
				['corp', 'lia'],
				['runner', 'plural']
			]);
		});
	});
});
