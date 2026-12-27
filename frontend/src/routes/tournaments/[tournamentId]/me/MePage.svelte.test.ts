import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import MePage from './+page.svelte';
import { betaApi } from '#lib/api/beta.ts';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import type { SlimSelfReport } from '#lib/model/ScoreReport.ts';
import type { Stage } from '#lib/model/Stage.ts';
import {
	makeAuthUser,
	makeIdentity,
	makePlayer,
	makeRound,
	makeSlimPairing,
	makeSlimSelfReport,
	makeStage,
	makeTournament
} from '#lib/testing/fixtures.ts';

const user = makeAuthUser({ id: 5 });
vi.mock('$app/state', () => ({ page: { data: { user: { id: 5 } } } }));
vi.mock('$app/navigation', () => ({ refreshAll: vi.fn() }));
vi.mock('#lib/api/beta.ts', () => ({ betaApi: { reportScore: vi.fn() } }));

// Player ids differ from user ids so that mixing them up fails.
const evie = makePlayer({
	id: 1,
	user_id: 5,
	name: 'evie',
	corp_id: makeIdentity({ name: 'evie corp' }),
	runner_id: makeIdentity({ name: 'evie runner' })
});
const lia = makePlayer({ id: 2, user_id: 6, name: 'lia' });

function renderMePage(
	pairings: SlimPairing[],
	{
		player = evie as typeof evie | null,
		stages = [{}] as Partial<Stage>[],
		reports = [] as SlimSelfReport[]
	} = {}
) {
	// One round per stage; stage 1 has round 1, and so on.
	const stagesById = new Map(stages.map((s, i) => [i + 1, makeStage({ id: i + 1, ...s })]));
	const roundsById = new Map(
		stages.map((_, i) => [i + 1, makeRound({ id: i + 1, stage_id: i + 1, number: i + 1 })])
	);

	return render(MePage, {
		props: {
			data: {
				user,
				player,
				tournamentData: { tournament: makeTournament({ id: 7 }) },
				stagesById,
				roundsById,
				latestRoundId: stages.length,
				playersById: new Map([evie, lia].map((p) => [p.id, p])),
				pairings,
				myReportsByPairingId: new Map(reports.map((r) => [r.pairing_id, r]))
			} as never,
			params: { tournamentId: '7' } as never
		}
	});
}

const rows = () => screen.getAllByRole('row').slice(1);

describe('Me page', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		cleanup();
	});

	it('says so when the user is not registered', () => {
		renderMePage([], { player: null });

		expect(screen.getByText(/You are not registered as a player/)).toBeInTheDocument();
	});

	it('says so when there are no pairings yet', () => {
		renderMePage([]);

		expect(screen.getByText(/You don't have any pairings/)).toBeInTheDocument();
	});

	it("shows the player's identities and points", () => {
		renderMePage([makeSlimPairing({ reported: true, score1: 6, score2: 0 })]);

		expect(screen.getByText('evie corp')).toBeInTheDocument();
		expect(screen.getByText('evie runner')).toBeInTheDocument();
		expect(screen.getByRole('heading', { name: '6' })).toBeInTheDocument();
	});

	it.each([
		[6, 0, 'W'],
		[0, 6, 'L'],
		// A manually entered 0-0 is a result, so the self report is hidden.
		[0, 0, 'T']
	])('shows a reported %i-%i as %s', (score1, score2, result) => {
		renderMePage([makeSlimPairing({ reported: true, score1, score2 })], {
			reports: [makeSlimSelfReport({ score1: 6, score1_corp: 3, score1_runner: 3 })]
		});

		expect(screen.getByText(result)).toBeInTheDocument();
		expect(screen.queryByText(/Report:/)).not.toBeInTheDocument();
	});

	it('shows a bye as a win', () => {
		renderMePage([makeSlimPairing({ player2_id: null })]);

		expect(screen.getByText('(Bye)')).toBeInTheDocument();
		expect(screen.getByText('W')).toBeInTheDocument();
	});

	it('shows the self report for an unreported pairing', () => {
		renderMePage([makeSlimPairing()], {
			reports: [makeSlimSelfReport({ score1: 6, score1_corp: 3, score1_runner: 3 })]
		});

		expect(screen.getByText(/Report: 6 - 0/)).toBeInTheDocument();
	});

	it("shows both players' sides when I am player 2", () => {
		renderMePage([makeSlimPairing({ player1_id: 2, player2_id: 1, side: 'player1_is_corp' })], {
			stages: [{ is_single_sided: true }]
		});

		const [, , mySide, opponent] = within(rows()[0]).getAllByRole('cell');
		expect(mySide).toHaveTextContent('evie (Runner)');
		expect(opponent).toHaveTextContent('lia (Corp)');
	});

	it('keeps the columns lined up when only the cut is single-sided', async () => {
		renderMePage(
			[
				makeSlimPairing({ id: 1, stage_id: 1, round_id: 1 }),
				makeSlimPairing({ id: 2, stage_id: 2, round_id: 2, side: 'player1_is_corp' })
			],
			{ stages: [{}, { is_single_sided: true, is_elimination: true }] }
		);
		expect(rows()).toHaveLength(1);

		await fireEvent.click(screen.getByRole('button', { name: 'Show previous rounds' }));

		expect(rows()).toHaveLength(2);
		for (const row of rows()) {
			expect(within(row).getAllByRole('cell')).toHaveLength(
				screen.getAllByRole('columnheader').length
			);
		}
	});

	it('reports a score for the right round and pairing', async () => {
		vi.mocked(betaApi.reportScore).mockResolvedValue(false);
		renderMePage([makeSlimPairing({ id: 40, can_self_report: true })]);

		await fireEvent.click(screen.getByRole('button', { name: 'I Swept', hidden: true }));

		expect(betaApi.reportScore).toHaveBeenCalledWith(
			7,
			1,
			40,
			expect.objectContaining({ label: '6-0' }),
			true
		);
	});
});
