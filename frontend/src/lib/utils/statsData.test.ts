import { describe, expect, it } from 'vitest';
import type { StageSideIdentityStat } from '#lib/model/Stats.ts';
import { buildCutStats, buildStageStats } from '#lib/utils/statsData.ts';

function row(
	side: 'corp' | 'runner',
	identity: string,
	faction: string,
	num_players: number
): StageSideIdentityStat {
	return { stage_id: 1, side, identity, faction, num_players };
}

const swiss = [
	row('corp', 'A Teia', 'jinteki', 1),
	row('corp', 'MirrorMorph', 'haas-bioroid', 1),
	row('corp', 'Thunderbolt', 'haas-bioroid', 3),
	row('runner', 'Esâ', 'anarch', 5)
];

describe('buildStageStats', () => {
	it('splits identities by side and adds up factions', () => {
		expect(buildStageStats(swiss)).toEqual({
			num_players: 5,
			corp: {
				ids: [
					{ identity: { name: 'A Teia', faction: 'jinteki' }, count: 1 },
					{ identity: { name: 'MirrorMorph', faction: 'haas-bioroid' }, count: 1 },
					{ identity: { name: 'Thunderbolt', faction: 'haas-bioroid' }, count: 3 }
				],
				factions: [
					{ name: 'jinteki', count: 1 },
					{ name: 'haas-bioroid', count: 4 }
				]
			},
			runner: {
				ids: [{ identity: { name: 'Esâ', faction: 'anarch' }, count: 5 }],
				factions: [{ name: 'anarch', count: 5 }]
			}
		});
	});

	it('is empty without any rows', () => {
		const empty = { ids: [], factions: [] };
		expect(buildStageStats([])).toEqual({ num_players: 0, corp: empty, runner: empty });
	});
});

describe('buildCutStats', () => {
	it('works out conversion rates for identities and factions', () => {
		const elim = [
			row('corp', 'MirrorMorph', 'haas-bioroid', 1),
			row('runner', 'Esâ', 'anarch', 1)
		];

		expect(buildCutStats(swiss, elim)).toEqual({
			corp: {
				ids: [
					{
						identity: { name: 'A Teia', faction: 'jinteki' },
						numSwissPlayers: 1,
						numCutPlayers: 0,
						cutConversion: 0
					},
					{
						identity: { name: 'MirrorMorph', faction: 'haas-bioroid' },
						numSwissPlayers: 1,
						numCutPlayers: 1,
						cutConversion: 100
					},
					{
						identity: { name: 'Thunderbolt', faction: 'haas-bioroid' },
						numSwissPlayers: 3,
						numCutPlayers: 0,
						cutConversion: 0
					}
				],
				factions: [
					{ name: 'jinteki', numSwissPlayers: 1, numCutPlayers: 0, cutConversion: 0 },
					{
						name: 'haas-bioroid',
						numSwissPlayers: 4,
						numCutPlayers: 1,
						cutConversion: 25
					}
				]
			},
			runner: {
				ids: [
					{
						identity: { name: 'Esâ', faction: 'anarch' },
						numSwissPlayers: 5,
						numCutPlayers: 1,
						cutConversion: 20
					}
				],
				factions: [
					{ name: 'anarch', numSwissPlayers: 5, numCutPlayers: 1, cutConversion: 20 }
				]
			}
		});
	});

	// Defensive test - this case should not occur, generally.
	it('uses a rate of 0 for an identity that is only in the cut', () => {
		const { corp } = buildCutStats([], [row('corp', 'A Teia', 'jinteki', 1)]);

		const rates = { numSwissPlayers: 0, numCutPlayers: 1, cutConversion: 0 };
		expect(corp.ids).toEqual([{ identity: { name: 'A Teia', faction: 'jinteki' }, ...rates }]);
		expect(corp.factions).toEqual([{ name: 'jinteki', ...rates }]);
	});
});
