import type { CutStats, StageSideIdentityStat, StageStats } from '#lib/model/Stats.ts';

type Side = StageSideIdentityStat['side'];

// Sums the players in each group.
function countPlayersBy(
	rows: StageSideIdentityStat[],
	key: (row: StageSideIdentityStat) => string
): Map<string, number> {
	const counts = new Map<string, number>();
	for (const row of rows) {
		counts.set(key(row), (counts.get(key(row)) ?? 0) + row.num_players);
	}
	return counts;
}

// Identity and faction counts for a single stage.
export function buildStageStats(rows: StageSideIdentityStat[]): StageStats {
	const buildSide = (side: Side) => {
		const sideRows = rows.filter((r) => r.side === side);
		return {
			ids: sideRows.map((r) => ({
				identity: { name: r.identity, faction: r.faction },
				count: r.num_players
			})),
			factions: [...countPlayersBy(sideRows, (r) => r.faction)].map(([name, count]) => ({
				name,
				count
			}))
		};
	};

	const corp = buildSide('corp');
	return {
		// Total number of players in this stage - counting just corp or runner gets the same result.
		num_players: corp.ids.reduce((total, id) => total + id.count, 0),
		corp,
		runner: buildSide('runner')
	};
}

function buildConversionRates(
	swissRows: StageSideIdentityStat[],
	elimRows: StageSideIdentityStat[],
	key: (row: StageSideIdentityStat) => string
) {
	const swiss = countPlayersBy(swissRows, key);
	const elim = countPlayersBy(elimRows, key);

	return [...new Set([...swiss.keys(), ...elim.keys()])].map((name) => {
		const numSwissPlayers = swiss.get(name) ?? 0;
		const numCutPlayers = elim.get(name) ?? 0;
		return {
			name,
			numSwissPlayers,
			numCutPlayers,
			// Identities don't change in the cut, but be defensive here anyway.
			cutConversion: numSwissPlayers === 0 ? 0 : (numCutPlayers / numSwissPlayers) * 100
		};
	});
}

// How many players on each identity / faction made the cut?
export function buildCutStats(
	swissRows: StageSideIdentityStat[],
	elimRows: StageSideIdentityStat[]
): CutStats {
	const buildSide = (side: Side) => {
		const swiss = swissRows.filter((r) => r.side === side);
		const elim = elimRows.filter((r) => r.side === side);
		const factions = new Map([...swiss, ...elim].map((r) => [r.identity, r.faction]));

		return {
			ids: buildConversionRates(swiss, elim, (r) => r.identity).map(({ name, ...rates }) => ({
				identity: { name, faction: factions.get(name) ?? 'unspecified' },
				...rates
			})),
			factions: buildConversionRates(swiss, elim, (r) => r.faction)
		};
	};

	return { corp: buildSide('corp'), runner: buildSide('runner') };
}
