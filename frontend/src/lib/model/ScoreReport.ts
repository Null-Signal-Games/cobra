import type { Pairing } from './Pairing.ts';
import type { Stage } from './Stage.ts';

export interface ScoreReport {
	report_player_id?: number;
	score1: number | null;
	score2: number | null;
	score1_corp: number | null;
	score2_corp: number | null;
	score1_runner: number | null;
	score2_runner: number | null;
	intentional_draw: boolean;
	two_for_one?: boolean;
	label?: string;
	extra_self_report_label?: string;
}

export type SlimSelfReport = ScoreReport & {
	id: number;
	tournament_id: number;
	stage_id: number;
	round_id: number;
	pairing_id: number;
};

export function reportsMatch(report1: ScoreReport, report2: ScoreReport): boolean {
	return report1.score1 === report2.score1 && report1.score2 === report2.score2;
}

export function isPreset(stage: Stage, report: ScoreReport): boolean {
	const scores = [report.score1 ?? 0, report.score2 ?? 0];
	return stage.is_single_sided
		? [
				[0, 0],
				[3, 0],
				[0, 3]
			].some((s) => s[0] === scores[0] && s[1] === scores[1])
		: [
				[0, 0],
				[3, 3],
				[6, 0],
				[0, 6]
			].some((s) => s[0] === scores[0] && s[1] === scores[1]);
}

export function scorePresets(stage: Stage, pairing: Pairing) {
	if (!stage.is_elimination && !stage.is_single_sided) {
		return [
			{
				score1_corp: 3,
				score2_runner: 0,
				score1_runner: 3,
				score2_corp: 0,
				intentional_draw: false,
				label: '6-0'
			},
			{
				score1_corp: 3,
				score2_runner: 0,
				score1_runner: 0,
				score2_corp: 3,
				intentional_draw: false,
				label: '3-3 (C)'
			},
			{
				score1_corp: 0,
				score2_runner: 3,
				score1_runner: 3,
				score2_corp: 0,
				intentional_draw: false,
				label: '3-3 (R)'
			},
			{
				score1_corp: 0,
				score2_runner: 3,
				score1_runner: 0,
				score2_corp: 3,
				intentional_draw: false,
				label: '0-6'
			}
		] as ScoreReport[];
	}

	if (!stage.is_elimination && stage.is_single_sided) {
		return pairing.player1.side === 'corp'
			? ([
					{
						score1_corp: 3,
						score2_corp: 0,
						score1_runner: 0,
						score2_runner: 0,
						intentional_draw: false,
						label: 'Corp Win'
					},
					{
						score1_corp: 1,
						score2_corp: 0,
						score1_runner: 0,
						score2_runner: 1,
						intentional_draw: false,
						label: 'Tie'
					},
					{
						score1_corp: 1,
						score2_corp: 0,
						score1_runner: 0,
						score2_runner: 1,
						intentional_draw: true,
						label: 'Intentional Draw'
					},
					{
						score1_corp: 0,
						score2_corp: 0,
						score1_runner: 0,
						score2_runner: 3,
						intentional_draw: false,
						label: 'Runner Win'
					}
				] as ScoreReport[])
			: ([
					{
						score1_corp: 0,
						score2_corp: 3,
						score1_runner: 0,
						score2_runner: 0,
						intentional_draw: false,
						label: 'Corp Win'
					},
					{
						score1_corp: 0,
						score2_corp: 1,
						score1_runner: 1,
						score2_runner: 0,
						intentional_draw: false,
						label: 'Tie'
					},
					{
						score1_corp: 0,
						score2_corp: 1,
						score1_runner: 1,
						score2_runner: 0,
						intentional_draw: true,
						label: 'Intentional Draw'
					},
					{
						score1_corp: 0,
						score2_corp: 0,
						score1_runner: 3,
						score2_runner: 0,
						intentional_draw: false,
						label: 'Runner Win'
					}
				] as ScoreReport[]);
	}

	if (stage.is_elimination && (pairing.player1.side || pairing.player2.side)) {
		return pairing.player1.side === 'corp'
			? ([
					{
						score1: 3,
						score2: 0,
						score1_corp: 3,
						score2_runner: 0,
						score1_runner: 0,
						score2_corp: 0,
						intentional_draw: false,
						label: '3-0',
						extra_self_report_label: `${pairing.player1.name} wins`
					},
					{
						score1: 0,
						score2: 3,
						score1_corp: 0,
						score2_runner: 3,
						score1_runner: 0,
						score2_corp: 0,
						intentional_draw: false,
						label: '0-3',
						extra_self_report_label: `${pairing.player2.name} wins`
					}
				] as ScoreReport[])
			: ([
					{
						score1: 0,
						score1_corp: 0,
						score1_runner: 0,
						score2: 3,
						score2_corp: 3,
						score2_runner: 0,
						intentional_draw: false,
						label: '3-0',
						extra_self_report_label: `${pairing.player2.name} wins`
					},
					{
						score1: 3,
						score1_corp: 0,
						score1_runner: 3,
						score2: 0,
						score2_corp: 0,
						score2_runner: 0,
						intentional_draw: false,
						label: '0-3',
						extra_self_report_label: `${pairing.player1.name} wins`
					}
				] as ScoreReport[]);
	}

	return [
		{
			score1: 3,
			score2: 0,
			score1_corp: 0,
			score2_runner: 0,
			score1_runner: 0,
			score2_corp: 0,
			intentional_draw: false,
			label: '3-0'
		},
		{
			score1: 0,
			score2: 3,
			score1_corp: 0,
			score2_runner: 0,
			score1_runner: 0,
			score2_corp: 0,
			intentional_draw: false,
			label: '0-3'
		}
	] as ScoreReport[];
}

// Self-reporting is only shown to the two players in a pairing, so labels are
// written for the player reporting ("I Won", "They Swept").
export function selfReportPresets(
	stage: Stage,
	pairing: Pairing,
	userId: number | null | undefined
): ScoreReport[] {
	const presets = scorePresets(stage, pairing);
	if (stage.is_elimination) {
		return presets;
	}

	const iAmPlayer1 = pairing.player1.user_id === userId;
	const me = iAmPlayer1 ? pairing.player1 : pairing.player2;

	if (!stage.is_single_sided) {
		// "6-0" means player 1 swept.
		const doubleSidedLabels: Record<string, string> = {
			'6-0': iAmPlayer1 ? 'I Swept' : 'They Swept',
			'3-3 (C)': 'Corp Split',
			'3-3 (R)': 'Runner Split',
			'0-6': iAmPlayer1 ? 'They Swept' : 'I Swept'
		};
		const doubleSidedOrder = iAmPlayer1
			? ['6-0', '3-3 (C)', '3-3 (R)', '0-6']
			: ['0-6', '3-3 (C)', '3-3 (R)', '6-0'];
		return [
			...doubleSidedOrder
				.map((label) => presets.find((p) => p.label === label))
				.filter((p): p is ScoreReport => p !== undefined)
				.map((p) => ({ ...p, extra_self_report_label: doubleSidedLabels[p.label!] })),
			{
				// Side scores stay at 0 so the server takes score1/score2 as-is.
				score1: 3,
				score2: 3,
				score1_corp: 0,
				score2_corp: 0,
				score1_runner: 0,
				score2_runner: 0,
				intentional_draw: true,
				label: 'Intentional Draw'
			}
		];
	}

	if (me.side !== 'corp' && me.side !== 'runner') {
		return presets;
	}

	const myWin = me.side === 'corp' ? 'Corp Win' : 'Runner Win';
	const order = [
		myWin,
		me.side === 'corp' ? 'Runner Win' : 'Corp Win',
		'Tie',
		'Intentional Draw'
	];
	const labels: Record<string, string> = {
		[order[0]]: 'I Won',
		[order[1]]: 'I Lost',
		Tie: 'We Tied'
	};

	return order
		.map((label) => presets.find((p) => p.label === label))
		.filter((p): p is ScoreReport => p !== undefined)
		.map((p) => (labels[p.label!] ? { ...p, extra_self_report_label: labels[p.label!] } : p));
}

// A player's own saved self-report. Single-sided swiss uses the matching preset
// label, or "Me: # - Them: #" for custom scores; other formats show the score.
export function selfReportDisplay(
	stage: Stage,
	pairing: Pairing,
	report: ScoreReport,
	userId: number | null | undefined
): string {
	if (stage.is_elimination || !stage.is_single_sided) {
		return readableReportScore(report, pairing.player1.side, stage.is_single_sided);
	}

	const preset = selfReportPresets(stage, pairing, userId).find(
		(p) =>
			(p.score1_corp ?? 0) === (report.score1_corp ?? 0) &&
			(p.score1_runner ?? 0) === (report.score1_runner ?? 0) &&
			(p.score2_corp ?? 0) === (report.score2_corp ?? 0) &&
			(p.score2_runner ?? 0) === (report.score2_runner ?? 0) &&
			Boolean(p.intentional_draw) === Boolean(report.intentional_draw)
	);
	if (preset) {
		return preset.extra_self_report_label ?? preset.label ?? '';
	}

	const iAmPlayer1 = pairing.player1.user_id === userId;
	const mine = (iAmPlayer1 ? report.score1 : report.score2) ?? 0;
	const theirs = (iAmPlayer1 ? report.score2 : report.score1) ?? 0;
	return `Me: ${mine} - Them: ${theirs}`;
}

export function readableReportScore(
	report: ScoreReport,
	player1Side: string | null,
	isSingleSided: boolean
): string {
	if (report.score1 == null && report.score2 == null) {
		return '-';
	}

	let leftScore = report.score1;
	let rightScore = report.score2;
	if (isSingleSided && player1Side === 'runner') {
		leftScore = report.score2;
		rightScore = report.score1;
	}

	const str = `${leftScore} - ${rightScore}`;
	const ws = winningSide(report);
	return ws !== '' ? `${str} (${ws})` : str;
}

export function readablePairingScore(pairing: Pairing, isSingleSided: boolean): string {
	return readableReportScore(
		{
			score1: pairing.score1,
			score2: pairing.score2,
			score1_corp: pairing.score1_corp,
			score2_corp: pairing.score2_corp,
			score1_runner: pairing.score1_runner,
			score2_runner: pairing.score2_runner,
			intentional_draw: pairing.intentional_draw,
			two_for_one: pairing.two_for_one
		},
		pairing.player1.side,
		isSingleSided
	);
}

function winningSide(report: ScoreReport) {
	const corpScore = (report.score1_corp ?? 0) + (report.score2_corp ?? 0);
	const runnerScore = (report.score1_runner ?? 0) + (report.score2_runner ?? 0);

	if (corpScore === runnerScore) {
		return '';
	}

	return corpScore > runnerScore ? 'C' : 'R';
}
