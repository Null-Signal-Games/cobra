import { isHttpError } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import { makePlayer, makeRound, makeSlimPairing, makeStage } from '#lib/testing/fixtures.ts';
import { makeLoadEvent } from '#lib/testing/loaders.ts';
import { load } from './+page.ts';

describe('edit round page load', () => {
	const swiss = makeStage({ id: 1 });
	const cut = makeStage({ id: 2, number: 2 });
	const round = makeRound({ id: 12, stage_id: 1, number: 2 });
	const pairings = [
		makeSlimPairing({ id: 1, round_id: 12, player1_id: 1, player2_id: 2 }),
		makeSlimPairing({ id: 2, round_id: 12, player1_id: 3, player2_id: null })
	];
	const players = ['plural', 'spiderbro', 'jo_z', 'sindarin', 'evie'].map((name, i) =>
		makePlayer({ id: i + 1, name })
	);

	function loadRound(roundId: string) {
		return load(
			makeLoadEvent({
				params: { tournamentId: '7', roundId },
				parentData: {
					stages: [swiss, cut],
					roundsByStageId: new Map([
						[1, [makeRound({ id: 11, stage_id: 1 }), round]],
						[2, [makeRound({ id: 21, stage_id: 2 })]]
					]),
					pairingsByRoundId: new Map([[12, pairings]]),
					playersById: new Map(players.map((p) => [p.id, p]))
				}
			})
		);
	}

	it('returns the round with its stage, pairings and unpaired players by name', async () => {
		expect(await loadRound('12')).toEqual({
			stage: swiss,
			round,
			pairings,
			unpairedPlayers: [players[4], players[3]]
		});
	});

	it('leaves everyone unpaired when the round has no pairings', async () => {
		expect(await loadRound('21')).toMatchObject({
			stage: { id: 2 },
			pairings: [],
			unpairedPlayers: { length: 5 }
		});
	});

	it('is not found when the round is not in this tournament', async () => {
		const thrown: unknown = await Promise.resolve(loadRound('99')).catch((e: unknown) => e);

		expect(isHttpError(thrown, 404)).toBe(true);
	});
});
