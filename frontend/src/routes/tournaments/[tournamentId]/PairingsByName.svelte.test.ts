import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import PlayerPage from './rounds/[roundId]/pairings/by_name/+page.svelte';
import OrganizerPage from './organizer/rounds/[roundId]/pairings/by_name/+page.svelte';
import { makePlayer, makeRound, makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';

describe.each([
	['player', PlayerPage, '/tournaments/7/rounds'],
	['tournament organizer', OrganizerPage, '/tournaments/7/organizer/rounds']
])('Pairings by name, %s page', (_, Page, backHref) => {
	afterEach(() => {
		cleanup();
	});

	function renderPage(roundId = '10', viewDecks = false) {
		const players = [
			makePlayer({ id: 1, name: 'plural' }),
			makePlayer({ id: 2, name: 'spiderbro' }),
			makePlayer({ id: 3, name: 'jo_z' }),
			makePlayer({ id: 4, name: 'lia' })
		];
		render(Page, {
			props: {
				params: { tournamentId: '7', roundId },
				// @ts-expect-error PageProps includes additional layout properties
				data: {
					stages: [makeStage({ id: 5, view_decks: viewDecks }), makeStage({ id: 6 })],
					roundsByStageId: new Map([
						[5, [makeRound({ id: 10, stage_id: 5, number: 2 })]],
						[6, [makeRound({ id: 11, stage_id: 6, number: 1 })]]
					]),
					pairingsByRoundId: new Map([
						[
							10,
							[
								makeSlimPairing({ id: 1, table_number: 1 }),
								makeSlimPairing({
									id: 2,
									table_number: 2,
									player1_id: 3,
									player2_id: 4
								})
							]
						]
					]),
					playersById: new Map(players.map((p) => [p.id, p]))
				}
			}
		});
	}

	it("shows the round's pairings sorted by player name", () => {
		renderPage();

		expect(screen.getByRole('heading', { name: 'Round 2 pairings' })).toBeInTheDocument();
		expect(screen.queryByText('Decks')).not.toBeInTheDocument();
		const cells = screen
			.getAllByRole('row')
			.slice(1)
			.map((row) => [...row.querySelectorAll('td')].map((td) => td.textContent));
		expect(cells).toEqual([
			['2', 'jo_z', 'lia'],
			['2', 'lia', 'jo_z'],
			['1', 'plural', 'spiderbro'],
			['1', 'spiderbro', 'plural']
		]);
	});

	it('links back to its own rounds page', () => {
		renderPage();

		expect(screen.getByRole('link', { name: /Back to pairings/ })).toHaveAttribute(
			'href',
			backHref
		);
	});

	it('links to decks when they are viewable', () => {
		renderPage('10', true);

		const links = screen.getAllByRole('link', { name: /View decks/ });
		expect(links).toHaveLength(4);
		expect(links[0]).toHaveAttribute(
			'href',
			'/tournaments/7/rounds/10/pairings/2/view_decks?back_to=pairings'
		);
	});

	it('says when the round does not exist', () => {
		renderPage('99');

		expect(screen.getByText('Round not found.')).toBeInTheDocument();
	});
});
