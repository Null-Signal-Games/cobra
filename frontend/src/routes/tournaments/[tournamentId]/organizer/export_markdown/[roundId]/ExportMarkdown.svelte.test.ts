import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import ExportMarkdownPage from './+page.svelte';
import { generateMarkdownPages } from './markdown.ts';
import type { Player } from '#lib/model/Player.ts';
import {
	makePlayer,
	makeRound,
	makeRoundTimer,
	makeSlimPairing,
	makeStage,
	makeTournament
} from '#lib/testing/fixtures.ts';

function byId(players: Player[]): Map<number | null, Player> {
	return new Map(players.map((p) => [p.id, p]));
}

const playersById = byId([
	makePlayer({ id: 1, name: 'plural', pronouns: 'they/them' }),
	makePlayer({ id: 2, name: 'spiderbro' })
]);

describe('generateMarkdownPages', () => {
	it('generates markdown for pairings in a round', () => {
		const pairing = makeSlimPairing({ table_number: 4, side: 'player1_is_corp' });

		expect(generateMarkdownPages('Swiss', 1, [pairing], playersById, false)).toEqual([
			'# Swiss - Round 1 Pairings\n### Table 4\n- **plural (they/them)**\n- **spiderbro**'
		]);
	});

	it('includes side labels when single-sided', () => {
		const pairing = makeSlimPairing({ side: 'player1_is_runner' });

		const [page] = generateMarkdownPages('Swiss', 1, [pairing], playersById, true);

		expect(page).toContain('- **plural (they/them)** - (Runner)');
		expect(page).toContain('- **spiderbro** - (Corp)');
	});

	it('shows a bye', () => {
		const pairing = makeSlimPairing({ player2_id: null });

		const [page] = generateMarkdownPages('Swiss', 1, [pairing], playersById, true);

		expect(page).toContain('- **(Bye)**');
	});

	it('splits markdown into multiple pages when exceeding maxLength', () => {
		const pairings = Array.from({ length: 20 }, (_, i) =>
			makeSlimPairing({ id: i + 1, table_number: i + 1 })
		);

		const pages = generateMarkdownPages('Swiss', 1, pairings, playersById, false, 300);

		expect(pages.length).toBeGreaterThan(1);
		for (const page of pages) {
			expect(page).toContain('# Swiss - Round 1 Pairings');
			expect(page.length).toBeLessThan(300);
		}
		// No table is lost or repeated between pages.
		expect(pages.join('\n').match(/### Table \d+/g)).toEqual(
			pairings.map((p) => `### Table ${p.table_number}`)
		);
	});

	it('returns no pages when there are no pairings', () => {
		expect(generateMarkdownPages('Swiss', 1, [], playersById, false)).toEqual([]);
	});
});

describe('ExportMarkdown page', () => {
	const user = userEvent.setup();
	const layoutData = {
		user: null,
		player: null,
		timer: makeRoundTimer(),
		tournamentTypes: [],
		tournamentData: { tournament: makeTournament({ id: 14 }) }
	};

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	function renderPage() {
		render(ExportMarkdownPage, {
			props: {
				params: { tournamentId: '14', roundId: '10' },
				data: {
					...layoutData,
					round: makeRound({ id: 10, number: 3 }),
					stage: makeStage({ format: 'Swiss' }),
					pairings: [makeSlimPairing()],
					playersById
				}
			}
		});
	}

	it('renders export markdown heading and text', () => {
		renderPage();

		expect(
			screen.getByRole('heading', { level: 2, name: 'Export Pairings as Markdown' })
		).toBeInTheDocument();
		expect(screen.getByText('Page 1')).toBeInTheDocument();

		const { value } = screen.getByRole<HTMLTextAreaElement>('textbox');
		expect(value).toContain('# Swiss - Round 3 Pairings');
		expect(value).toContain('### Table 1');
		expect(value).toContain('- **plural (they/them)**');
	});

	it('copies markdown text when clicking Copy button', async () => {
		const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
		renderPage();

		await user.click(screen.getByRole('button', { name: /Copy/i }));

		expect(writeTextSpy).toHaveBeenCalledExactlyOnceWith(
			expect.stringContaining('# Swiss - Round 3 Pairings')
		);
	});

	it('renders round not found message if round or stage is missing', () => {
		render(ExportMarkdownPage, {
			props: {
				params: { tournamentId: '14', roundId: '99' },
				data: {
					...layoutData,
					round: undefined,
					stage: undefined,
					pairings: [],
					playersById
				}
			}
		});

		expect(screen.getByText('Round not found.')).toBeInTheDocument();
	});
});
