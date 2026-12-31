import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { makePlayer } from '#lib/testing/fixtures.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import { getPrintings } from '#lib/utils/decks.svelte.ts';
import { load } from './+page.ts';
import { MockPlayerBobNrdbDecks, MockPrintings } from './RegistrationTestData.ts';

vi.mock('#lib/api/v1.ts', () => ({
	v1Api: { loadDecks: vi.fn(), loadNrdbPrintingDecks: vi.fn() }
}));
vi.mock('#lib/utils/decks.svelte.ts', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/utils/decks.svelte.ts')>()),
	getPrintings: vi.fn()
}));

describe('registration load', () => {
	const player = makePlayer({ id: 5, name: 'jo_z' });

	function loadRegistration(parentData = {}) {
		return load(
			makeLoadEvent({
				params: { tournamentId: '42' },
				parentData: { user: null, player, ...parentData }
			})
		);
	}

	beforeEach(() => {
		vi.resetAllMocks();
		vi.mocked(v1Api.loadDecks).mockResolvedValue([]);
		vi.mocked(getPrintings).mockResolvedValue(MockPrintings);
	});

	it("converts the user's NetrunnerDB decks", async () => {
		vi.mocked(v1Api.loadNrdbPrintingDecks).mockResolvedValue(MockPlayerBobNrdbDecks);

		const result = await loadRegistration();

		expect(await result?.nrdbDecks).toMatchObject([
			{
				details: {
					nrdb_uuid: '11111111-1111-1111-1111-111111111111',
					side_id: 'corp',
					identity_nrdb_printing_id: '35068'
				},
				cards: [{ nrdb_printing_id: '30075', title: 'Hedge Fund', quantity: 3 }]
			},
			{
				details: {
					nrdb_uuid: '22222222-2222-2222-2222-222222222222',
					side_id: 'runner',
					identity_nrdb_printing_id: '35012'
				},
				cards: [{ nrdb_printing_id: '30030', title: 'Sure Gamble', quantity: 3 }]
			}
		]);
	});

	it('still loads the page when NetrunnerDB fails first', async () => {
		vi.mocked(v1Api.loadNrdbPrintingDecks).mockRejectedValue(new Error('NRDB down'));
		vi.mocked(v1Api.loadDecks).mockImplementation(
			() => new Promise((resolve) => setTimeout(() => resolve([]), 20))
		);

		const result = await loadRegistration();

		expect(result?.originalCorpDeck.details.side_id).toBe('corp');
		await expect(result?.nrdbDecks).rejects.toThrow('NRDB down');
	});

	it("does not ask NetrunnerDB for decks when the user isn't a player", async () => {
		const result = await loadRegistration({ player: null });

		expect(await result?.nrdbDecks).toEqual([]);
		expect(v1Api.loadNrdbPrintingDecks).not.toHaveBeenCalled();
	});
});
