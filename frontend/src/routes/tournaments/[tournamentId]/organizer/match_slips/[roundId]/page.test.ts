import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { makeRound, makeSlimPairing } from '#lib/testing/fixtures.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import { load } from './+page.ts';

vi.mock('#lib/api/v1.ts', () => ({
	v1Api: { loadPairings: vi.fn(), loadPlayers: vi.fn(), loadRounds: vi.fn() }
}));

describe('match slips page load', () => {
	const round = makeRound({ id: 12, number: 2 });
	const pairing = makeSlimPairing({ round_id: 12 });

	beforeEach(() => {
		vi.resetAllMocks();
		vi.mocked(v1Api.loadRounds).mockResolvedValue([makeRound({ id: 11 }), round]);
		vi.mocked(v1Api.loadPlayers).mockResolvedValue({
			data: [{ id: '5', attributes: { name: 'plural' } }],
			included: []
		} as never);
		vi.mocked(v1Api.loadPairings).mockResolvedValue({ pairings: [pairing], selfReports: [] });
	});

	it("loads the round with only that round's pairings", async () => {
		const fetch = vi.fn<typeof globalThis.fetch>();

		const result = await load(
			makeLoadEvent({ params: { tournamentId: '7', roundId: '12' }, parentData: {}, fetch })
		);

		expect(v1Api.loadPairings).toHaveBeenCalledWith(7, { roundId: 12 }, fetch);
		expect(result).toMatchObject({ round, pairings: [pairing] });
		expect(result?.playersById.get(5)?.name).toBe('plural');
	});

	it('has no round when it is not in the tournament', async () => {
		const result = await load(
			makeLoadEvent({ params: { tournamentId: '7', roundId: '99' }, parentData: {} })
		);

		expect(result?.round).toBeUndefined();
	});
});
