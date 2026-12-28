import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import type { SlimRound } from '#lib/model/Round.ts';
import type { Stage } from '#lib/model/Stage.ts';
import {
	makePlayer,
	makeRound,
	makeSlimPairing,
	makeStage,
	makeTournament
} from '#lib/testing/fixtures.ts';
import Round from './Round.svelte';

vi.mock('$app/env/public', () => ({ CLIENT_COBRA_API_ENDPOINT: 'http://localhost:3000' }));

describe('Organizer round', () => {
	const playersById = new Map(
		[
			makePlayer({ id: 1, name: 'plural' }),
			makePlayer({ id: 2, name: 'spiderbro', user_id: 2 })
		].map((p) => [p.id, p])
	);
	const completeCallback = vi.fn();

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		completeCallback.mockClear();
	});

	function renderRound({
		round = makeRound(),
		pairings = [],
		stage = makeStage(),
		allowStreamingOptOut = false
	}: {
		round?: SlimRound;
		pairings?: SlimPairing[];
		stage?: Stage;
		allowStreamingOptOut?: boolean;
	} = {}) {
		return render(Round, {
			props: {
				tournament: makeTournament({ allow_streaming_opt_out: allowStreamingOptOut }),
				playersById,
				stage,
				round,
				pairings,
				selfReportsByPairingId: new Map(),
				startExpanded: true,
				changePlayerSideCallback: vi.fn(),
				updateTimerCallback: vi.fn(),
				completeCallback
			}
		});
	}

	describe('round controls', () => {
		it('shows the timer form and Complete button while the round is open', () => {
			const { container } = renderRound();

			expect(container.querySelector('.round-timer-form')).toBeInTheDocument();
			expect(screen.getByRole('button', { name: /Complete/ })).toBeInTheDocument();
		});

		it('hides the timer form and Complete button once the round is completed', () => {
			const { container } = renderRound({ round: makeRound({ completed: true }) });

			expect(container.querySelector('.round-timer-form')).not.toBeInTheDocument();
			expect(screen.queryByRole('button', { name: /Complete/ })).not.toBeInTheDocument();
		});
	});

	describe('completing the round', () => {
		const reported = makeSlimPairing({ id: 1, reported: true });
		const unreported = makeSlimPairing({ id: 2 });

		it('asks first when some pairings are unreported', async () => {
			const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
			renderRound({ round: makeRound({ id: 8 }), pairings: [reported, unreported] });
			expect(screen.getByText('1 / 2 pairings reported')).toBeInTheDocument();

			await fireEvent.click(screen.getByRole('button', { name: /Complete/ }));
			expect(confirm).toHaveBeenCalledWith(
				expect.stringContaining('1 pairings have not been reported')
			);
			expect(completeCallback).not.toHaveBeenCalled();

			confirm.mockReturnValue(true);
			await fireEvent.click(screen.getByRole('button', { name: /Complete/ }));
			expect(completeCallback).toHaveBeenCalledExactlyOnceWith(8);
		});

		it('does not ask when every pairing is reported', async () => {
			const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
			renderRound({ round: makeRound({ id: 8 }), pairings: [reported] });

			await fireEvent.click(screen.getByRole('button', { name: /Complete/ }));

			expect(confirm).not.toHaveBeenCalled();
			expect(completeCallback).toHaveBeenCalledExactlyOnceWith(8);
		});
	});

	describe('row highlight', () => {
		it.each([[true], [false]])('when the viewer is in the pairing is %s', (isMine) => {
			const { container } = renderRound({
				pairings: [makeSlimPairing({ viewer_in_pairing: isMine })]
			});

			expect(container.querySelectorAll('.current_user_row')).toHaveLength(isMine ? 1 : 0);
		});
	});

	describe('bye', () => {
		const bye = makeSlimPairing({ player2_id: null });

		it('shows (Bye) when streaming opt-out is on', () => {
			renderRound({ pairings: [bye], allowStreamingOptOut: true });

			expect(screen.getByText('(Bye)')).toBeInTheDocument();
			expect(screen.getByText('plural')).toBeInTheDocument();
		});

		it('offers no side buttons for a bye in an elimination stage', () => {
			renderRound({
				pairings: [bye],
				stage: makeStage({ is_single_sided: true, is_elimination: true })
			});

			expect(screen.getByText('plural')).toBeInTheDocument();
			expect(screen.getByText('(Bye)')).toBeInTheDocument();
			expect(
				screen.queryByRole('button', { name: /change plural to/ })
			).not.toBeInTheDocument();
		});
	});

	describe('double elimination', () => {
		const stage = makeStage({
			format: 'double_elim',
			is_single_sided: true,
			is_elimination: true
		});

		it('offers Corp and Runner side buttons for each player', () => {
			renderRound({ pairings: [makeSlimPairing()], stage });

			for (const name of ['plural', 'spiderbro']) {
				expect(
					screen.getByRole('button', { name: `change ${name} to corp` })
				).toBeInTheDocument();
				expect(
					screen.getByRole('button', { name: `change ${name} to runner` })
				).toBeInTheDocument();
			}
		});

		it('offers winner presets once sides are chosen', () => {
			renderRound({ pairings: [makeSlimPairing({ side: 'player1_is_corp' })], stage });

			expect(screen.getByRole('button', { name: '3-0' })).toBeInTheDocument();
			expect(screen.getByRole('button', { name: '0-3' })).toBeInTheDocument();
		});

		it('puts the corp player on the left with side labels', () => {
			const { container } = renderRound({
				pairings: [makeSlimPairing({ side: 'player1_is_runner' })],
				stage
			});

			expect(container.querySelector('.left_player_name')).toHaveTextContent(
				/spiderbro.*\(Corp\)/
			);
			expect(container.querySelector('.right_player_name')).toHaveTextContent(
				/plural.*\(Runner\)/
			);
		});
	});
});
