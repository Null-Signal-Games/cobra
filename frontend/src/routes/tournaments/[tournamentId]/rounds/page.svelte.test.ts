/*
  See the comment in /frontend/src/routes/tournaments/[tournamentId]/organizer/rounds/Rounds.svelte.test.ts
  for an explanation of the usage of rerender().
*/

import {
	cleanup,
	getByRole,
	getByText,
	queryByRole,
	render,
	screen,
	within
} from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { betaApi } from '#lib/api/beta.ts';
import RoundsPage from './+page.svelte';
import type { SlimSelfReport } from '#lib/model/ScoreReport.ts';
import { Player } from '#lib/model/Player.ts';
import type { PageProps } from './$types';
import {
	MockSwissStage,
	MockRound1,
	MockPairing1,
	MockPlayerAlice,
	MockPlayerBob,
	MockSelfReportPlayer1Sweep,
	MockSelfReportCorpSplit,
	MockSelfReportRunnerSplit,
	MockSelfReportPlayer2Sweep,
	MockTournament
} from './RoundsTestData.ts';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import { makeAuthUser, makeSlimPairing, makeSlimSelfReport } from '#lib/testing/fixtures.ts';

// Signed in as player 1 of MockPairing1; self-reports are only shown to players in the pairing.
vi.mock('$app/state', () => ({ page: { data: { user: { id: 1 } } } }));

vi.mock('$app/env/public', () => {
	return {
		CLIENT_COBRA_API_ENDPOINT: 'http://localhost:3000'
	};
});

const MockPageData: PageProps['data'] = {
	user: null,
	tournamentTypes: [],
	tournamentData: {
		tournament: MockTournament
	},
	timer: {
		show: false,
		running: false,
		paused: false,
		started: false,
		state: {
			started: false,
			paused: false,
			finish_time: undefined,
			remaining_seconds: undefined,
			length_minutes: undefined
		}
	},
	player: new Player(),
	stages: [MockSwissStage],
	playersById: new Map([MockPlayerAlice, MockPlayerBob].map((p) => [p.id, p])),
	roundsByStageId: new Map([[MockSwissStage.id, [MockRound1]]]),
	pairingsByRoundId: new Map([[MockRound1.id, [MockPairing1]]]),
	selfReportsByPairingId: new Map()
};

vi.mock('#lib/api/beta.ts', () => ({
	betaApi: {
		reportScore: vi.fn(() => true)
	}
}));

const user = userEvent.setup();

describe('Rounds', () => {
	function renderRounds(user: PageProps['data']['user'] = null) {
		const props = {
			params: {
				tournamentId: MockTournament.id.toString()
			},
			data: { ...MockPageData, user }
		};

		return render(RoundsPage, { props: props });
	}

	beforeEach(() => {
		vi.restoreAllMocks();
	});

	afterEach(() => {
		cleanup();
	});

	describe('organizer pairings link', () => {
		const organizerLink = () =>
			screen.queryByRole('link', { name: /see organizer pairings view/i });

		it('is shown to the tournament organizer', () => {
			renderRounds(makeAuthUser({ id: MockTournament.user_id }));

			expect(organizerLink()).toHaveAttribute(
				'href',
				expect.stringContaining(`tournaments/${MockTournament.id}/organizer/rounds`)
			);
		});

		it.each([
			['another player', makeAuthUser({ id: MockTournament.user_id + 1 })],
			['a signed out user', null]
		])('is hidden from %s', (_, user) => {
			renderRounds(user);

			expect(organizerLink()).toBeNull();
		});
	});

	describe('as player', () => {
		describe('does not show', () => {
			beforeEach(() => {
				renderRounds();
			});

			it('the TO general controls', () => {
				expect(screen.queryByText(/add swiss stage/i)).toBeNull();
				expect(screen.queryByText(/show\/hide reported pairings/i)).toBeNull();
				expect(screen.queryByText(/see player pairings view/i)).toBeNull();
				expect(screen.queryByText(/open registration/i)).toBeNull();
				expect(screen.queryByText(/close registration/i)).toBeNull();
				expect(screen.queryByText(/unlock all players/i)).toBeNull();
				expect(screen.queryByText(/lock all players/i)).toBeNull();
				expect(screen.queryByText(/pair new round!/i)).toBeNull();
				expect(screen.queryByText(/cut to\.\.\./i)).toBeNull();
			});

			it('the TO stage controls', () => {
				const stageDiv = document.getElementById('stage1');
				expect(stageDiv).not.toBeNull();
				if (!stageDiv) {
					return;
				}

				expect(stageDiv).not.toContainElement(
					queryByRole(stageDiv, 'link', { name: /edit stage/i })
				);
				expect(stageDiv).not.toContainElement(
					queryByRole(stageDiv, 'button', { name: /delete stage/i })
				);
			});

			it('the TO round controls', () => {
				const roundControlsDiv = screen.getByLabelText(/round controls/i);
				expect(roundControlsDiv).not.toContainElement(
					queryByRole(roundControlsDiv, 'link', { name: /edit/i })
				);
				expect(roundControlsDiv).not.toContainElement(
					queryByRole(roundControlsDiv, 'button', { name: /complete/i })
				);
				expect(roundControlsDiv).not.toContainElement(
					queryByRole(roundControlsDiv, 'link', { name: /match slips/i })
				);
				expect(roundControlsDiv).not.toContainElement(
					queryByRole(roundControlsDiv, 'link', { name: /export markdown/i })
				);
			});

			it('the TO pairing controls', () => {
				const table1Row = document.getElementsByClassName('table_1')[0] as HTMLElement;
				expect(table1Row).not.toContainElement(
					queryByRole(table1Row, 'button', { name: /6-0/i })
				);
				expect(table1Row).not.toContainElement(
					queryByRole(table1Row, 'button', { name: /reports/i })
				);
				expect(table1Row).not.toContainElement(
					within(table1Row).queryByRole('button', {
						name: /delete/i
					})
				);
			});

			it('the Report Pairing button when self-reporting is not enabled', () => {
				const table1Row = document.getElementsByClassName('table_1')[0] as HTMLElement;
				expect(queryByRole(table1Row, 'button', { name: /report pairing/i })).toBeNull();
			});
		});

		describe('self-reporting enabled', () => {
			beforeEach(() => {
				vi.clearAllMocks();
				vi.spyOn(MockPairing1, 'can_self_report', 'get').mockReturnValue(true);
			});

			describe.each([
				[MockSelfReportPlayer1Sweep, 'I Swept'],
				[MockSelfReportCorpSplit, 'Corp Split'],
				[MockSelfReportRunnerSplit, 'Runner Split'],
				[MockSelfReportPlayer2Sweep, 'They Swept']
			])('using preset score', (scoreReport: SlimSelfReport, buttonText: string) => {
				it(scoreReport.label ?? '', async () => {
					const { rerender } = renderRounds();

					vi.spyOn(MockPairing1, 'can_self_report', 'get').mockReturnValue(false);
					vi.spyOn(MockPageData, 'selfReportsByPairingId', 'get').mockReturnValue(
						new Map([[MockPairing1.id, [scoreReport]]])
					);
					const table1Row = document.getElementsByClassName('table_1')[0] as HTMLElement;
					await user.click(getByRole(table1Row, 'button', { name: /report score/i }));

					const reportDialog = document.getElementById(`reportModal-${MockPairing1.id}`);
					expect(reportDialog).not.toBeNull();
					if (!reportDialog) {
						return;
					}
					await user.click(getByText(reportDialog, buttonText));

					await rerender({ data: structuredClone(MockPageData) });

					expect(betaApi.reportScore).toHaveBeenCalledOnce();
					expect(
						queryByRole(table1Row, 'button', { name: /report pairing/i })
					).toBeNull();
					expect(
						getByText(table1Row, `Report: ${scoreReport.label ?? ''}`)
					).not.toBeNull();
				});
			});
		});

		describe('pairings', () => {
			const table1Row = () => document.getElementsByClassName('table_1')[0] as HTMLElement;

			function mockPairing(overrides: Partial<SlimPairing>, reports: SlimSelfReport[] = []) {
				const pairing = makeSlimPairing(overrides);
				vi.spyOn(MockPageData, 'pairingsByRoundId', 'get').mockReturnValue(
					new Map([[MockRound1.id, [pairing]]])
				);
				vi.spyOn(MockPageData, 'selfReportsByPairingId', 'get').mockReturnValue(
					new Map([[pairing.id, reports]])
				);
			}

			it('puts the corp player on the left with side labels when single-sided', () => {
				vi.spyOn(MockSwissStage, 'is_single_sided', 'get').mockReturnValue(true);
				mockPairing({ side: 'player1_is_runner' });
				renderRounds();

				expect(table1Row().querySelector('.left_player_name')).toHaveTextContent(
					/Bob.*\(Corp\)/
				);
				expect(table1Row().querySelector('.right_player_name')).toHaveTextContent(
					/Alice.*\(Runner\)/
				);
			});

			it.each([[true], [false]])(
				'highlights the row when the viewer is in the pairing: %s',
				(isMine) => {
					mockPairing({ viewer_in_pairing: isMine });
					renderRounds();

					expect(table1Row().classList.contains('current_user_row')).toBe(isMine);
				}
			);

			it('shows a tournament organizer who is playing their own report', () => {
				mockPairing({ viewer_in_pairing: true }, [
					makeSlimSelfReport({ id: 1, report_player_id: 2, score2: 6 }),
					makeSlimSelfReport({ id: 2, report_player_id: 1, score1: 6 })
				]);
				renderRounds();

				expect(getByText(table1Row(), 'Report: 6 - 0')).toBeInTheDocument();
			});

			it("does not show a tournament organizer other players' reports", () => {
				mockPairing({}, [makeSlimSelfReport({ report_player_id: 2 })]);
				renderRounds();

				expect(table1Row()).not.toHaveTextContent('Report:');
			});

			it('shows a bye without a deck link', () => {
				vi.spyOn(MockSwissStage, 'view_decks', 'get').mockReturnValue(true);
				mockPairing({ player2_id: null });
				renderRounds();

				expect(table1Row()).toHaveTextContent('(Bye)');
				expect(within(table1Row()).getAllByRole('link')).toHaveLength(1);
			});

			it('counts the reported pairings', () => {
				mockPairing({ reported: true, score1: 6, score2: 0 });
				renderRounds();

				expect(screen.getByText('1 / 1 pairings reported')).toBeInTheDocument();
			});
		});

		it('links to the player meeting before the first round', () => {
			vi.spyOn(MockPageData, 'roundsByStageId', 'get').mockReturnValue(new Map());
			renderRounds();

			expect(screen.getByRole('link', { name: 'Player meeting' })).toBeInTheDocument();
		});
	});
});
