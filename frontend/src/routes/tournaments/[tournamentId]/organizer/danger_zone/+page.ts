import type { PageLoad } from './$types';
import { v1Api } from '#lib/api/v1.ts';

export const load: PageLoad = async ({ params, fetch, parent }) => {
	await parent();
	const tournamentId = parseInt(params.tournamentId, 10);
	const stages = await v1Api.loadStages(tournamentId, fetch);

	return {
		stages: stages
	};
};
