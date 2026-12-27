import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import SelfReportOptions from './SelfReportOptions.svelte';
import type { Pairing } from '#lib/model/Pairing.ts';
import type { Player } from '#lib/model/Player.ts';
import type { Stage } from '#lib/model/Stage.ts';
import {
	MockPairing1,
	MockPlayerAlice,
	MockPlayerBob
} from '../../routes/tournaments/[tournamentId]/rounds/RoundsTestData.ts';

const mockPage = vi.hoisted(() => ({
	data: { user: null as { id: number } | null }
}));
vi.mock('$app/state', () => ({ page: mockPage }));

const plural: Player = {
	...MockPlayerAlice,
	name: 'plural',
	pronouns: 'he/him',
	user_id: 1
};
const spiderbro: Player = {
	...MockPlayerBob,
	name: 'spiderbro',
	pronouns: 'he/him',
	user_id: 2
};

function stage(isSingleSided: boolean): Stage {
	return {
		id: 1,
		tournament_id: 1,
		number: 1,
		name: 'Swiss',
		format: isSingleSided ? 'single_sided_swiss' : 'swiss',
		is_single_sided: isSingleSided,
		is_elimination: false,
		view_decks: false,
		rounds: []
	};
}

function pairing(isSingleSided: boolean, player1Side: 'corp' | 'runner' = 'runner'): Pairing {
	const player2Side = player1Side === 'corp' ? 'runner' : 'corp';
	return {
		...MockPairing1,
		policy: { self_report: true },
		player1: { ...plural, side: isSingleSided ? player1Side : null },
		player2: { ...spiderbro, side: isSingleSided ? player2Side : null }
	};
}

async function submitCustom(
	p: Pairing,
	isSingleSided: boolean,
	userId: number,
	opponentName: string,
	myScore: string,
	opponentScore: string
) {
	mockPage.data.user = { id: userId };
	const reportScoreCallback = vi.fn();
	render(SelfReportOptions, {
		props: { stage: stage(isSingleSided), pairing: p, reportScoreCallback }
	});

	await fireEvent.click(screen.getByRole('button', { name: 'Custom', hidden: true }));

	const myInput = screen.getByLabelText('My Points:');
	const opponentInput = screen.getByLabelText(`${opponentName}'s Points:`);
	// The reporting player's box comes first.
	expect(screen.getAllByRole('spinbutton', { hidden: true })).toEqual([myInput, opponentInput]);
	expect(
		screen.getByRole('button', { name: 'Back to Presets', hidden: true })
	).toBeInTheDocument();

	await fireEvent.input(myInput, { target: { value: myScore } });
	await fireEvent.input(opponentInput, { target: { value: opponentScore } });
	await fireEvent.click(screen.getByRole('button', { name: 'Submit', hidden: true }));

	expect(reportScoreCallback).toHaveBeenCalledOnce();
	return reportScoreCallback.mock.calls[0][1];
}

describe('SelfReportOptions custom report', () => {
	afterEach(() => {
		cleanup();
	});

	describe.each([
		['single-sided swiss, player 1 as runner', true, 'runner'],
		['single-sided swiss, player 1 as corp', true, 'corp'],
		['double-sided swiss', false, 'runner']
	] as const)('%s', (_name, isSingleSided, player1Side) => {
		it('maps my points to score1 when I am player 1', async () => {
			const report = await submitCustom(
				pairing(isSingleSided, player1Side),
				isSingleSided,
				plural.user_id,
				'spiderbro',
				'4',
				'1'
			);
			expect(report).toMatchObject({ score1: 4, score2: 1 });
		});

		it('maps my points to score2 when I am player 2', async () => {
			const report = await submitCustom(
				pairing(isSingleSided, player1Side),
				isSingleSided,
				spiderbro.user_id,
				'plural',
				'4',
				'1'
			);
			expect(report).toMatchObject({ score1: 1, score2: 4 });
		});
	});
});
