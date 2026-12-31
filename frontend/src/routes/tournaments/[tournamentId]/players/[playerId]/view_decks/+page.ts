import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { loadPlayerDecks } from '#lib/utils/deckData.ts';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const { user } = await parent();
	const tournamentId = parseInt(params.tournamentId);
	const playerId = parseInt(params.playerId);

	const player = await v1Api.loadPlayer(tournamentId, playerId, fetch);
	const decks = await loadPlayerDecks(
		tournamentId,
		player,
		user?.id,
		undefined /* options */,
		fetch
	);

	return { playerName: player.name, ...decks };
};
