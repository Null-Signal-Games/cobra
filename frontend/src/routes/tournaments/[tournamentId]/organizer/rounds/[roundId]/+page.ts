import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// The rounds layout has already loaded everything so just grab what belongs to this round.
export const load: PageLoad = async ({ params, parent }) => {
	const { stages, roundsByStageId, pairingsByRoundId, playersById } = await parent();
	const roundId = parseInt(params.roundId);

	const round = [...roundsByStageId.values()].flat().find((r) => r.id === roundId);
	const stage = stages.find((s) => s.id === round?.stage_id);
	if (!round || !stage) {
		error(404, 'Round not found');
	}

	const pairings = pairingsByRoundId.get(roundId) ?? [];
	const pairedIds = new Set(pairings.flatMap((p) => [p.player1_id, p.player2_id]));

	return {
		stage,
		round,
		pairings,
		unpairedPlayers: [...playersById.values()]
			.filter((p) => !pairedIds.has(p.id))
			.sort((a, b) => a.name.localeCompare(b.name))
	};
};
