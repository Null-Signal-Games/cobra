import { isHttpError } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v1Api } from '#lib/api/v1.ts';
import { Deck } from '#lib/model/Deck.ts';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import { makePlayer, makeRound, makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import { load } from './+page.ts';

vi.mock('#lib/api/v1.ts', () => ({ v1Api: { loadDecks: vi.fn() } }));

describe('pairing view_decks load', () => {
	const plural = makePlayer({ id: 1, name: 'plural' });
	const spiderbro = makePlayer({ id: 2, name: 'spiderbro' });

	function deck(name: string, side: string) {
		const d = new Deck(side);
		d.details.name = name;
		return d;
	}

	function loadPairing(overrides: Partial<SlimPairing>, pairingId = '5') {
		return load(
			makeLoadEvent({
				params: { tournamentId: '7', roundId: '31', pairingId },
				parentData: {
					user: null,
					stages: [makeStage({ id: 1, name: 'Swiss' })],
					roundsByStageId: new Map([
						[1, [makeRound({ id: 31, stage_id: 1, number: 3 })]]
					]),
					pairingsByRoundId: new Map([
						[
							31,
							[
								makeSlimPairing({
									id: 5,
									round_id: 31,
									table_number: 4,
									...overrides
								})
							]
						]
					]),
					playersById: new Map([plural, spiderbro].map((p) => [p.id, p]))
				}
			})
		);
	}

	beforeEach(() => {
		vi.resetAllMocks();
		vi.mocked(v1Api.loadDecks).mockImplementation((_tournamentId, options) =>
			Promise.resolve([
				deck(
					`${String(options?.playerId)} ${String(options?.sideId)}`,
					options?.sideId ?? ''
				)
			])
		);
	});

	it.each([
		['player1_is_corp', plural, spiderbro],
		['player1_is_runner', spiderbro, plural]
	] as const)('loads the deck each player used when %s', async (side, corp, runner) => {
		expect(await loadPairing({ side })).toMatchObject({
			stageName: 'Swiss',
			roundNumber: 3,
			tableLabel: 'Table 4',
			corpPlayer: corp,
			corpPlayerDeck: { details: { name: `${String(corp.id)} corp` } },
			runnerPlayer: runner,
			runnerPlayerDeck: { details: { name: `${String(runner.id)} runner` } }
		});
	});

	it('loads no deck for a bye', async () => {
		const result = await loadPairing({ side: 'player1_is_corp', player2_id: null });

		expect(v1Api.loadDecks).toHaveBeenCalledOnce();
		expect(result).toMatchObject({ runnerPlayerDeck: { cards: [] } });
	});

	it('is not found when the pairing is not in this round', async () => {
		const thrown: unknown = await Promise.resolve(loadPairing({}, '99')).catch(
			(e: unknown) => e
		);

		expect(isHttpError(thrown, 404)).toBe(true);
	});
});
