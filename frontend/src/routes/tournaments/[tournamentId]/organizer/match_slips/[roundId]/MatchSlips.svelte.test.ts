import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import MatchSlips from './+page.svelte';
import { makePlayer, makeRound, makeSlimPairing } from '#lib/testing/fixtures.ts';

const user = userEvent.setup();

describe('MatchSlips', () => {
	const players = Array.from({ length: 17 }, (_, i) =>
		makePlayer({ id: i + 1, name: `Player ${i + 1}`, pronouns: 'they/them' })
	);
	const pairings = Array.from({ length: 8 }, (_, i) =>
		makeSlimPairing({
			id: i + 1,
			table_number: i + 1,
			player1_id: i * 2 + 1,
			player2_id: i * 2 + 2
		})
	);
	const bye = makeSlimPairing({ id: 9, table_number: 9, player1_id: 17, player2_id: null });

	const player1Name = (i: number) => `Player ${i * 2 + 1} (they/them)`;
	const player2Name = (i: number) => `Player ${i * 2 + 2} (they/them)`;

	beforeEach(() => {
		cleanup();

		render(MatchSlips, {
			props: {
				params: { tournamentId: '1', roundId: '1' },
				// @ts-expect-error PageProps additional layout data
				data: {
					round: makeRound(),
					// Out of order, since the page sorts by table.
					pairings: [bye, ...pairings.toReversed()],
					playersById: new Map(players.map((p) => [p.id, p]))
				}
			}
		});
	});

	it('displays blank match slips', () => {
		const matchSlips = document.getElementsByClassName('match_slip');

		expect(matchSlips.length).toBe(8);
		for (let i = 0; i < 8; i++) {
			expect(matchSlips[i]).toHaveTextContent(`Round ____ - Table ____`);
			expect(matchSlips[i]).not.toHaveTextContent(player1Name(i));
			expect(matchSlips[i]).not.toHaveTextContent(player2Name(i));
		}
	});

	it('displays pre-populated match slips', async () => {
		await user.click(screen.getByRole('button', { name: /pre-populated/i }));

		const matchSlips = document.getElementsByClassName('match_slip');

		expect(matchSlips.length).toBe(8);
		for (let i = 0; i < 8; i++) {
			expect(matchSlips[i]).toHaveTextContent(`Round 1 - Table ${i + 1}`);
			expect(matchSlips[i]).toHaveTextContent(player1Name(i));
			expect(matchSlips[i]).toHaveTextContent(player2Name(i));
		}
	});

	it('displays collated match slips', async () => {
		await user.click(screen.getByRole('button', { name: /pre-populated/i }));
		await user.click(screen.getByRole('button', { name: /collate/i }));

		const matchSlips = document.getElementsByClassName('match_slip');

		expect(matchSlips.length).toBe(8);
		const collatedOrder = [0, 2, 4, 6, 1, 3, 5, 7];
		for (let i = 0; i < 8; i++) {
			const tableIndex = collatedOrder[i];
			expect(matchSlips[i]).toHaveTextContent(`Round 1 - Table ${tableIndex + 1}`);
			expect(matchSlips[i]).toHaveTextContent(player1Name(tableIndex));
			expect(matchSlips[i]).toHaveTextContent(player2Name(tableIndex));
		}
	});

	it('includes byes when asked', async () => {
		await user.click(screen.getByRole('button', { name: /pre-populated/i }));
		await user.click(screen.getByRole('button', { name: /show byes/i }));

		const matchSlips = document.getElementsByClassName('match_slip');

		expect(matchSlips.length).toBe(9);
		expect(matchSlips[8]).toHaveTextContent('Round 1 - Table 9');
		expect(matchSlips[8]).toHaveTextContent('Player 17 (they/them)');
		expect(matchSlips[8]).toHaveTextContent('(Bye)');
	});
});
