import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { makePlayer } from '#lib/testing/fixtures.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import { load } from './+page.ts';

vi.mock('#lib/api/v1.ts', () => ({
	v1Api: { loadDecks: vi.fn(), loadPlayer: vi.fn() }
}));

describe('organizer player registration load', () => {
	beforeEach(() => {
		vi.resetAllMocks();
	});

	it('loads the player and their decks', async () => {
		const player = makePlayer({ id: 5, name: 'jo_z' });
		vi.mocked(v1Api.loadPlayer).mockResolvedValue(player);
		vi.mocked(v1Api.loadDecks).mockResolvedValue([]);
		const fetch = vi.fn<typeof globalThis.fetch>();

		const result = await load(
			makeLoadEvent({
				params: { tournamentId: '42', playerId: '5' },
				parentData: { user: null },
				fetch
			})
		);

		expect(v1Api.loadPlayer).toHaveBeenCalledExactlyOnceWith(42, 5, fetch);
		expect(v1Api.loadDecks).toHaveBeenCalledExactlyOnceWith(42, { playerId: 5 }, fetch);
		expect(result).toMatchObject({ registrationPlayer: player });
		expect(result?.corpDeck.details.side_id).toBe('corp');
		expect(result?.runnerDeck.details.side_id).toBe('runner');
	});

	it("fails when the player can't be loaded", async () => {
		vi.mocked(v1Api.loadPlayer).mockRejectedValue(new Error('Specified Record Not Found'));
		vi.mocked(v1Api.loadDecks).mockResolvedValue([]);

		await expect(
			load(
				makeLoadEvent({
					params: { tournamentId: '42', playerId: '5' },
					parentData: { user: null }
				})
			)
		).rejects.toThrow('Specified Record Not Found');
	});
});
