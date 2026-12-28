import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import SelfReportOptions from './SelfReportOptions.svelte';
import { sideOf, type Side, type SlimPairing } from '#lib/model/Pairing.ts';
import type { SlimStage } from '#lib/model/Stage.ts';
import { makePlayer, makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';

const mockPage = vi.hoisted(() => ({
	data: { user: null as { id: number } | null }
}));
vi.mock('$app/state', () => ({ page: mockPage }));

const plural = makePlayer({ id: 11, user_id: 1, name: 'plural' });
const spiderbro = makePlayer({ id: 12, user_id: 2, name: 'spiderbro' });

function stage(isSingleSided: boolean): SlimStage {
	return makeStage({ is_single_sided: isSingleSided });
}

function pairing(isSingleSided: boolean, player1Side: Side = 'runner'): SlimPairing {
	return makeSlimPairing({
		player1_id: plural.id,
		player2_id: spiderbro.id,
		side: isSingleSided ? `player1_is_${player1Side}` : null,
		can_self_report: true
	});
}

async function submitCustom(
	p: SlimPairing,
	isSingleSided: boolean,
	userId: number,
	opponentName: string,
	myScore: string,
	opponentScore: string
) {
	mockPage.data.user = { id: userId };
	const reportScoreCallback = vi.fn();
	render(SelfReportOptions, {
		props: {
			stage: stage(isSingleSided),
			pairing: p,
			player1: plural,
			player2: spiderbro,
			player1Side: sideOf(p, p.player1_id),
			reportScoreCallback
		}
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
