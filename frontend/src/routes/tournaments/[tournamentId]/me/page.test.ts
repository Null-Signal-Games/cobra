import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { Player } from '#lib/model/Player.ts';
import {
	makeAuthUser,
	makePlayer,
	makeRound,
	makeSlimPairing,
	makeSlimSelfReport,
	makeStage,
	makeTournament
} from '#lib/testing/fixtures.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import { load } from './+page.ts';

vi.mock('#lib/api/v1.ts', () => ({
	v1Api: { loadPairings: vi.fn(), loadPlayers: vi.fn(), loadRounds: vi.fn(), loadStages: vi.fn() }
}));

describe('me page load', () => {
	const user = makeAuthUser({ id: 3 });
	const player = makePlayer({ id: 30, user_id: 3 });
	const tournamentData = { tournament: makeTournament({ id: 7 }) };

	beforeEach(() => {
		vi.resetAllMocks();
		vi.mocked(v1Api.loadPlayers).mockResolvedValue({ data: [] });
		vi.mocked(v1Api.loadStages).mockResolvedValue([
			makeStage({ id: 1, number: 1 }),
			makeStage({ id: 2, number: 2 })
		]);
		// Round numbers start again in the cut, and the API's order isn't guaranteed.
		vi.mocked(v1Api.loadRounds).mockResolvedValue([
			makeRound({ id: 13, stage_id: 2, number: 1 }),
			makeRound({ id: 12, stage_id: 1, number: 2 }),
			makeRound({ id: 11, stage_id: 1, number: 1 })
		]);
	});

	it("loads the player's pairings in the order they were played", async () => {
		vi.mocked(v1Api.loadPairings).mockResolvedValue({
			pairings: [
				makeSlimPairing({ id: 103, round_id: 13 }),
				makeSlimPairing({ id: 102, round_id: 12 }),
				makeSlimPairing({ id: 101, round_id: 11 })
			],
			selfReports: []
		});
		const fetch = vi.fn<typeof globalThis.fetch>();

		const result = await load(
			makeLoadEvent({
				params: { tournamentId: '7' },
				parentData: { user, player, tournamentData },
				fetch
			})
		);

		expect(v1Api.loadPairings).toHaveBeenCalledWith(7, { userId: 3 }, fetch);
		expect(result).toMatchObject({
			player,
			latestRoundId: 13,
			pairings: [{ id: 101 }, { id: 102 }, { id: 103 }]
		});
	});

	it("keeps only the player's own self reports", async () => {
		const mine = makeSlimSelfReport({ id: 2, pairing_id: 101, report_player_id: 3 });
		vi.mocked(v1Api.loadPairings).mockResolvedValue({
			pairings: [],
			selfReports: [makeSlimSelfReport({ id: 1, pairing_id: 101, report_player_id: 4 }), mine]
		});

		const result = await load(
			makeLoadEvent({
				params: { tournamentId: '7' },
				parentData: { user, player, tournamentData }
			})
		);

		expect(result).toMatchObject({ myReportsByPairingId: new Map([[101, mine]]) });
	});

	it.each([
		['a signed out user', null, null],
		['a signed in user who is not registered', user, new Player()]
	])('has no player or pairings for %s', async (_name, viewer, viewerPlayer) => {
		const result = await load(
			makeLoadEvent({
				params: { tournamentId: '7' },
				parentData: { user: viewer, player: viewerPlayer, tournamentData }
			})
		);

		expect(v1Api.loadPairings).not.toHaveBeenCalled();
		expect(result).toMatchObject({ player: null, pairings: [] });
	});
});
