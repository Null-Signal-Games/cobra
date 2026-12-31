import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	await parent();
	const [playersResponse, identities] = await Promise.all([
		v1Api.loadPlayers(parseInt(params.tournamentId), undefined /* options */, fetch),
		v1Api.loadIdentityNames(fetch)
	]);

	const players = playersResponse.data
		.map((p) => v1Adapter.adaptPlayer(p, playersResponse.included))
		.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

	return {
		activePlayers: players.filter((p) => p.active),
		droppedPlayers: players.filter((p) => !p.active),
		identities
	};
};
