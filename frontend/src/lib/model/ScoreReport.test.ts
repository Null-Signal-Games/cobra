import { describe, it, expect } from 'vitest';
import { makePairing, makePlayer, makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';
import {
	readablePairingScore,
	readableReportScore,
	scorePresets,
	selfReportDisplay,
	selfReportPresets,
	type ScoreReport
} from './ScoreReport.ts';
import type { Stage } from './Stage.ts';

function report(overrides: Partial<ScoreReport>): ScoreReport {
	return {
		score1: null,
		score2: null,
		score1_corp: 0,
		score1_runner: 0,
		score2_corp: 0,
		score2_runner: 0,
		intentional_draw: false,
		...overrides
	};
}

describe('readableReportScore', () => {
	it('returns "-" when no score has been entered', () => {
		expect(readableReportScore(report({}), null, false)).toBe('-');
	});

	it('returns "0 - 0" for a 0-0 report', () => {
		expect(readableReportScore(report({ score1: 0, score2: 0 }), null, false)).toBe('0 - 0');
	});

	it('includes the winning side', () => {
		expect(
			readableReportScore(report({ score1: 3, score2: 0, score1_corp: 3 }), 'corp', true)
		).toBe('3 - 0 (C)');
	});
});

describe('readablePairingScore', () => {
	it.each([
		['player1_is_corp', '3 - 0'],
		['player1_is_runner', '0 - 3'],
		// e.g. a bye, where player 1 stays on the left.
		[null, '3 - 0']
	] as const)('matches the player order when single-sided and side is %s', (side, expected) => {
		const pairing = makeSlimPairing({ side, score1: 3, score2: 0 });

		expect(readablePairingScore(pairing, true)).toBe(expected);
		expect(readablePairingScore(pairing, false)).toBe('3 - 0');
	});
});

describe('scorePresets', () => {
	const sides = (p: ScoreReport) => [
		p.score1_corp,
		p.score1_runner,
		p.score2_corp,
		p.score2_runner
	];

	function presets(stage: Partial<Stage>, player1Side: string | null = null) {
		const opponentSide =
			player1Side === null ? null : player1Side === 'corp' ? 'runner' : 'corp';
		const pairing = makePairing({
			player1: makePlayer({ id: 1, name: 'sindarin', side: player1Side }),
			player2: makePlayer({ id: 2, name: 'lia', side: opponentSide })
		});
		return scorePresets(
			makeStage(stage),
			player1Side,
			pairing.player1.name,
			pairing.player2.name
		);
	}

	it('offers both-sides results for double-sided swiss', () => {
		const result = presets({});

		expect(result.map((p) => [p.label, ...sides(p)])).toEqual([
			['6-0', 3, 3, 0, 0],
			['3-3 (C)', 3, 0, 3, 0],
			['3-3 (R)', 0, 3, 0, 3],
			['0-6', 0, 0, 3, 3]
		]);
	});

	it('offers single-sided swiss results with player 1 as corp', () => {
		const result = presets({ is_single_sided: true }, 'corp');

		expect(result.map((p) => [p.label, ...sides(p), p.intentional_draw])).toEqual([
			['Corp Win', 3, 0, 0, 0, false],
			['Tie', 1, 0, 0, 1, false],
			['Intentional Draw', 1, 0, 0, 1, true],
			['Runner Win', 0, 0, 0, 3, false]
		]);
	});

	it('offers single-sided swiss results with player 1 as runner', () => {
		const result = presets({ is_single_sided: true }, 'runner');

		expect(result.map((p) => [p.label, ...sides(p), p.intentional_draw])).toEqual([
			['Corp Win', 0, 0, 3, 0, false],
			['Tie', 0, 1, 1, 0, false],
			['Intentional Draw', 0, 1, 1, 0, true],
			['Runner Win', 0, 3, 0, 0, false]
		]);
	});

	it('credits the winning side in elimination with player 1 as corp', () => {
		const result = presets({ is_single_sided: true, is_elimination: true }, 'corp');

		expect(result.map((p) => [p.label, p.score1, p.score2, ...sides(p)])).toEqual([
			['3-0', 3, 0, 3, 0, 0, 0],
			['0-3', 0, 3, 0, 0, 0, 3]
		]);
		expect(result.map((p) => p.extra_self_report_label)).toEqual(['sindarin wins', 'lia wins']);
	});

	it('credits the winning side in elimination with player 1 as runner', () => {
		const result = presets({ is_single_sided: true, is_elimination: true }, 'runner');

		expect(result.map((p) => [p.label, p.score1, p.score2, ...sides(p)])).toEqual([
			['3-0', 0, 3, 0, 0, 3, 0],
			['0-3', 3, 0, 0, 3, 0, 0]
		]);
		expect(result.map((p) => p.extra_self_report_label)).toEqual(['lia wins', 'sindarin wins']);
	});

	it('offers plain 3-0 / 0-3 in elimination before sides are chosen', () => {
		const result = presets({ is_single_sided: true, is_elimination: true });

		expect(result.map((p) => [p.label, p.score1, p.score2, ...sides(p)])).toEqual([
			['3-0', 3, 0, 0, 0, 0, 0],
			['0-3', 0, 3, 0, 0, 0, 0]
		]);
	});
});

describe('selfReportPresets', () => {
	const labels = (presets: ScoreReport[]) =>
		presets.map((p) => p.extra_self_report_label ?? p.label);
	// Points the preset gives to the player with the given user id.
	const pointsFor = (p: ScoreReport, userId: number) =>
		userId === 1
			? (p.score1 ?? 0) + (p.score1_corp ?? 0) + (p.score1_runner ?? 0)
			: (p.score2 ?? 0) + (p.score2_corp ?? 0) + (p.score2_runner ?? 0);

	const sindarin = makePlayer({ id: 1, user_id: 1, name: 'sindarin' });
	const lia = makePlayer({ id: 2, user_id: 2, name: 'lia' });

	describe.each([['corp'], ['runner']])('single-sided swiss, player 1 as %s', (player1Side) => {
		it.each([[1], [2]])('labels presets for user %i', (userId) => {
			const result = selfReportPresets(
				makeStage({ is_single_sided: true }),
				player1Side,
				sindarin,
				lia,
				userId
			);
			expect(labels(result)).toEqual(['I Won', 'I Lost', 'We Tied', 'Intentional Draw']);
			expect(pointsFor(result[0], userId)).toBe(3);
			expect(pointsFor(result[1], userId)).toBe(0);
			expect(result[3].intentional_draw).toBe(true);
		});
	});

	describe('double-sided swiss', () => {
		it.each([
			[1, '6-0', '0-6'],
			[2, '0-6', '6-0']
		])('labels presets for user %i', (userId, sweepLabel, sweptLabel) => {
			const result = selfReportPresets(makeStage({}), null, sindarin, lia, userId);
			expect(labels(result)).toEqual([
				'I Swept',
				'Corp Split',
				'Runner Split',
				'They Swept',
				'Intentional Draw'
			]);
			expect(result[0].label).toBe(sweepLabel);
			expect(result[3].label).toBe(sweptLabel);
			expect(result[4]).toMatchObject({ score1: 3, score2: 3, intentional_draw: true });
		});
	});
});

describe('selfReportDisplay', () => {
	const singleSided = makeStage({ is_single_sided: true });
	const doubleSided = makeStage();
	const player1 = makePlayer({ id: 1, user_id: 1 });
	const player2 = makePlayer({ id: 2, user_id: 2 });

	describe.each([['corp'], ['runner']])('single-sided swiss, player 1 as %s', (player1Side) => {
		const player1IsCorp = player1Side === 'corp';
		const display = (saved: ScoreReport, userId: number) =>
			selfReportDisplay(singleSided, player1Side, player1, player2, saved, userId);
		const p1Field = player1IsCorp ? 'score1_corp' : 'score1_runner';
		const p2Field = player1IsCorp ? 'score2_runner' : 'score2_corp';
		const player1Win = report({ score1: 3, score2: 0, [p1Field]: 3 });
		const player2Win = report({ score1: 0, score2: 3, [p2Field]: 3 });
		const tie = report({ score1: 1, score2: 1, [p1Field]: 1, [p2Field]: 1 });
		const draw = { ...tie, intentional_draw: true };

		it.each([
			[1, player1Win, 'I Won'],
			[2, player1Win, 'I Lost'],
			[1, player2Win, 'I Lost'],
			[2, player2Win, 'I Won'],
			[1, tie, 'We Tied'],
			[2, draw, 'Intentional Draw']
		])('user %i sees %o as %s', (userId, saved, expected) => {
			expect(display(saved, userId)).toBe(expected);
		});

		it('shows custom scores as Me and Them', () => {
			const custom = report({ score1: 2, score2: 1, [p1Field]: 2, [p2Field]: 1 });
			expect(display(custom, 1)).toBe('Me: 2 - Them: 1');
			expect(display(custom, 2)).toBe('Me: 1 - Them: 2');
		});
	});

	it('keeps the plain score display for double-sided swiss', () => {
		const saved = report({ score1: 6, score2: 0, score1_corp: 3, score1_runner: 3 });
		expect(selfReportDisplay(doubleSided, null, player1, player2, saved, 1)).toBe('6 - 0');
	});
});
