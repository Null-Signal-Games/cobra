import { describe, expect, it } from 'vitest';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import type { Stage } from '#lib/model/Stage.ts';
import { makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';
import { CreateMyTournamentSummary } from './transformations.ts';

const MY_ID = 1;
const OPPONENT_ID = 2;

describe('CreateMyTournamentSummary', () => {
	function summarize(pairings: SlimPairing[], ...stages: Partial<Stage>[]) {
		const stagesById = new Map(stages.map((s) => makeStage(s)).map((s) => [s.id, s]));
		return CreateMyTournamentSummary(pairings, stagesById, MY_ID);
	}

	it('is empty without pairings', () => {
		const summary = summarize([]);

		expect(summary.total).toEqual({ wins: 0, losses: 0, ties: 0, points: 0 });
		expect(summary.pointsByPairingId.size).toBe(0);
	});

	it('counts a bye as a win, but not for either side', () => {
		const bye = makeSlimPairing({ player2_id: null, score1: 3, score2: 0, reported: true });
		const summary = summarize([bye], { is_single_sided: true });

		expect(summary.total).toEqual({ wins: 1, losses: 0, ties: 0, points: 3 });
		expect(summary.corp).toEqual({ wins: 0, losses: 0, ties: 0 });
		expect(summary.runner).toEqual({ wins: 0, losses: 0, ties: 0 });
		expect(summary.pointsByPairingId.get(bye.id)).toBe(3);
	});

	it('credits single-sided results to the side played, as either player', () => {
		const summary = summarize(
			[
				// Win as corp, loss as runner, tie as corp.
				makeSlimPairing({
					id: 1,
					side: 'player1_is_corp',
					score1: 3,
					score2: 0,
					reported: true
				}),
				makeSlimPairing({
					id: 2,
					player1_id: OPPONENT_ID,
					player2_id: MY_ID,
					side: 'player1_is_corp',
					score1: 3,
					score2: 0,
					reported: true
				}),
				makeSlimPairing({
					id: 3,
					player1_id: OPPONENT_ID,
					player2_id: MY_ID,
					side: 'player1_is_runner',
					score1: 1,
					score2: 1,
					reported: true
				})
			],
			{ is_single_sided: true }
		);

		expect(summary.total).toEqual({ wins: 1, losses: 1, ties: 1, points: 4 });
		expect(summary.corp).toEqual({ wins: 1, losses: 0, ties: 1 });
		expect(summary.runner).toEqual({ wins: 0, losses: 1, ties: 0 });
		expect([...summary.pointsByPairingId]).toEqual([
			[1, 3],
			[2, 3],
			[3, 4]
		]);
	});

	it('scores each side separately when double-sided', () => {
		// I win with corp and lose with runner.
		const split = makeSlimPairing({
			score1: 3,
			score1_corp: 3,
			score1_runner: 0,
			score2: 3,
			score2_corp: 3,
			score2_runner: 0,
			reported: true
		});
		const summary = summarize([split], {});

		expect(summary.total).toEqual({ wins: 0, losses: 0, ties: 1, points: 3 });
		expect(summary.corp).toEqual({ wins: 1, losses: 0, ties: 0 });
		expect(summary.runner).toEqual({ wins: 0, losses: 1, ties: 0 });
	});

	it('skips unreported pairings and leaves the cut out of the running points', () => {
		const summary = summarize(
			[
				makeSlimPairing({ id: 1, score1: 6, score2: 0, reported: true }),
				makeSlimPairing({ id: 2 }),
				makeSlimPairing({ id: 3, stage_id: 2, score1: 3, score2: 0, reported: true })
			],
			{ id: 1 },
			{ id: 2, is_elimination: true, is_single_sided: true }
		);

		expect(summary.total).toMatchObject({ wins: 2, points: 9 });
		expect([...summary.pointsByPairingId]).toEqual([[1, 6]]);
	});
});
