import { v1Api } from '#lib/api/v1.ts';
import { loadPlayerDecks } from '#lib/utils/deckData.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	const { user } = await parent();
	const tournamentId = parseInt(params.tournamentId);

	const player = await v1Api.loadPlayer(tournamentId, parseInt(params.playerId), fetch);
	const decks = await loadPlayerDecks(
		tournamentId,
		player,
		user?.id,
		undefined /* options */,
		fetch
	);

	return { registrationPlayer: player, ...decks };
};
