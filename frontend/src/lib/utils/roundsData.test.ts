import { describe, expect, it, vi } from 'vitest';
import { betaApi } from '#lib/api/beta.ts';
import { v1Api } from '#lib/api/v1.ts';
import {
	makeRound,
	makeSlimPairing,
	makeSlimSelfReport,
	makeStage
} from '#lib/testing/fixtures.ts';
import { loadRoundsData } from './roundsData.ts';

vi.mock('#lib/api/beta.ts', () => ({ betaApi: { loadPairings: vi.fn() } }));
vi.mock('#lib/api/v1.ts', () => ({
	v1Api: {
		loadPlayers: vi.fn(),
		loadStages: vi.fn(),
		loadRounds: vi.fn(),
		loadPairings: vi.fn()
	}
}));

describe('loadRoundsData', () => {
	it('groups the tournament data by its parent, in playing order', async () => {
		const policy = { update: true };
		const stages = [makeStage({ id: 1 }), makeStage({ id: 2, number: 2 })];
		const round = (id: number, stage_id: number, number: number) =>
			makeRound({ id, stage_id, number });
		const pairing = (id: number, round_id: number, table_number: number) =>
			makeSlimPairing({ id, round_id, table_number });
		const report = makeSlimSelfReport({ pairing_id: 101 });
		vi.mocked(betaApi.loadPairings).mockResolvedValue({ policy, stages: [] });
		vi.mocked(v1Api.loadPlayers).mockResolvedValue({
			data: [{ id: '5', attributes: { name: 'plural' } }],
			included: []
		} as never);
		vi.mocked(v1Api.loadStages).mockResolvedValue(stages);
		vi.mocked(v1Api.loadRounds).mockResolvedValue([
			round(11, 1, 1),
			round(12, 1, 2),
			round(21, 2, 1)
		]);
		vi.mocked(v1Api.loadPairings).mockResolvedValue({
			pairings: [pairing(102, 11, 2), pairing(101, 11, 1)],
			selfReports: [report]
		});

		const data = await loadRoundsData(42, vi.fn<typeof fetch>());

		expect(data.policy).toEqual(policy);
		expect(data.stages).toEqual(stages);
		expect(data.playersById.get(5)?.name).toBe('plural');
		expect(data.roundsByStageId.get(1)?.map((r) => r.id)).toEqual([11, 12]);
		expect(data.roundsByStageId.get(2)?.map((r) => r.id)).toEqual([21]);
		expect(data.pairingsByRoundId.get(11)?.map((p) => p.id)).toEqual([101, 102]);
		expect(data.selfReportsByPairingId.get(101)).toEqual([report]);
	});
});
