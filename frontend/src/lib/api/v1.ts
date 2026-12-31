import { api as defaultApi, type ApiBase } from '#lib/api/apiBase.ts';
import {
	DEFAULT_TIMER,
	type CurrentUserResponse,
	type DecksResponse,
	type IdentitiesResponse,
	type IdentityInfo,
	type NrdbPrintingDecksResponse,
	type PairingsResponse,
	type PlayerResponse,
	type PlayersResponse,
	type RoundsResponse,
	type StageResponse,
	type StageSideIdentityStatsResponse,
	type TournamentResponse,
	type TournamentsResponse,
	type TournamentTypeInfo,
	type TournamentTypesResponse
} from '#lib/api/v1ApiTypes.ts';
import type { Deck, NrdbPrintingDeck } from '#lib/model/Deck.ts';
import type { IdentityNames } from '#lib/model/Identity.ts';
import type { Side, SlimPairing } from '#lib/model/Pairing.ts';
import { Player } from '#lib/model/Player.ts';
import type { RoundTimer, SlimRound } from '#lib/model/Round.ts';
import type { SlimSelfReport } from '#lib/model/ScoreReport.ts';
import type { SlimStage } from '#lib/model/Stage.ts';
import type { StageSideIdentityStat } from '#lib/model/Stats.ts';
import type { Tournament } from '#lib/model/Tournament.ts';
import { v1Adapter } from '#lib/model/v1Adapter.ts';
import { addError } from '#lib/utils/GlobalMessageState.svelte.ts';
import { groupBy } from '#lib/utils/groupBy.ts';

const JSON_API_HEADERS = {
	Accept: 'application/vnd.api+json'
};

export class V1Api {
	constructor(private api: ApiBase = defaultApi) {}

	tournamentsApiUrl(tournamentTypeId?: string): string {
		const params = new URLSearchParams({
			'page[size]': '10',
			include: 'tournament_type',
			sort: '-date,name'
		});

		if (tournamentTypeId) {
			params.set('filter[tournament_type_id]', tournamentTypeId);
		}

		return `/api/v1/public/tournaments?${params.toString()}`;
	}

	async loadTournaments(
		url = this.tournamentsApiUrl(),
		altFetch = fetch
	): Promise<TournamentsResponse> {
		const res = await this.api.get<TournamentsResponse>(url, {
			altFetch,
			headers: JSON_API_HEADERS
		});

		if (!res.ok) {
			addError(`Failed to load tournaments: ${res.error.message}`);
			return { data: [] };
		}

		return res.data;
	}

	async loadTournament(
		tournamentId: number,
		altFetch = fetch
	): Promise<{ tournament: Tournament }> {
		const res = await this.api.getOrThrow<TournamentResponse>(
			`/api/v1/public/tournaments/${tournamentId}`,
			{ altFetch, headers: JSON_API_HEADERS }
		);
		return { tournament: v1Adapter.adaptTournament(res.data) };
	}

	loadTournamentBySlug(slug: string, altFetch = fetch): Promise<TournamentsResponse> {
		const params = new URLSearchParams({
			'filter[slug]': slug
		});

		return this.loadTournaments(`/api/v1/public/tournaments?${params.toString()}`, altFetch);
	}

	async loadTournamentTypes(altFetch = fetch): Promise<TournamentTypeInfo[]> {
		const res = await this.api.get<TournamentTypesResponse>('/api/v1/public/tournament_types', {
			altFetch,
			headers: JSON_API_HEADERS
		});

		if (!res.ok) {
			addError(`Failed to load tournament types: ${res.error.message}`);
			return [];
		}

		return res.data.data;
	}

	async loadUserTournaments(altFetch = fetch): Promise<TournamentsResponse> {
		const res = await this.api.get<TournamentsResponse>(
			'/api/v1/private/user/tournaments?sort=-date,name',
			{
				altFetch,
				headers: JSON_API_HEADERS
			}
		);

		if (!res.ok) {
			addError(`Failed to load user tournaments: ${res.error.message}`);
			return { data: [] };
		}

		return res.data;
	}

	async loadCurrentUser(altFetch = fetch): Promise<CurrentUserResponse | null> {
		const res = await this.api.get<CurrentUserResponse>('/api/v1/private/user', {
			altFetch,
			headers: JSON_API_HEADERS
		});

		if (!res.ok) {
			return null;
		}

		return res.data;
	}

	async loadCurrentRoundTimer(tournamentId: number, altFetch = fetch): Promise<RoundTimer> {
		const res = await this.api.get<RoundsResponse>(
			`/api/v1/public/tournaments/${tournamentId}/rounds?sort=-id&page[size]=1&extra_fields[rounds]=timer`,
			{
				altFetch,
				headers: JSON_API_HEADERS
			}
		);

		return res.data?.data[0]?.attributes.timer ?? DEFAULT_TIMER;
	}

	async loadIdentities(altFetch = fetch): Promise<IdentityInfo[]> {
		const res = await this.api.get<IdentitiesResponse>('/api/v1/public/identities', {
			altFetch,
			headers: JSON_API_HEADERS
		});

		if (!res.ok) {
			addError(`Failed to load identities: ${res.error.message}`);
			return [];
		}

		return res.data.data;
	}

	async loadIdentityNames(altFetch = fetch): Promise<IdentityNames> {
		const identities = await this.loadIdentities(altFetch);
		return v1Adapter.adaptIdentityNames(identities);
	}

	playersApiUrl(tournamentId: number, options?: { userId?: number }): string {
		const params = new URLSearchParams({
			include: 'corp_identity,runner_identity',
			'page[size]': '1000'
		});

		if (options?.userId !== undefined) {
			params.set('filter[user_id]', String(options.userId));
		}

		return `/api/v1/public/tournaments/${tournamentId}/players?${params.toString()}`;
	}

	async loadPlayers(
		tournamentId: number,
		options?: { userId?: number },
		altFetch = fetch
	): Promise<PlayersResponse> {
		const url = this.playersApiUrl(tournamentId, options);
		const res = await this.api.get<PlayersResponse>(url, {
			altFetch,
			headers: JSON_API_HEADERS
		});

		if (!res.ok) {
			addError(`Failed to load players: ${res.error.message}`);
			return { data: [] };
		}

		return res.data;
	}

	async loadPlayer(tournamentId: number, playerId: number, altFetch = fetch): Promise<Player> {
		const res = await this.api.getOrThrow<PlayerResponse>(
			`/api/v1/public/tournaments/${tournamentId}/players/${playerId}`,
			{ altFetch, headers: JSON_API_HEADERS }
		);
		return v1Adapter.adaptPlayer(res.data, res.included);
	}

	async loadPlayerByUserId(
		tournamentId: number,
		userId: number,
		altFetch = fetch
	): Promise<Player> {
		const res = await this.loadPlayers(tournamentId, { userId }, altFetch);
		if (res.data.length > 0) {
			return v1Adapter.adaptPlayer(res.data[0], res.included);
		}
		const player = new Player();
		player.user_id = userId;
		return player;
	}

	// Returns stages sorted by number.
	async loadStages(tournamentId: number, altFetch = fetch): Promise<SlimStage[]> {
		const res = await this.api.getOrThrow<StageResponse>(
			`/api/v1/public/tournaments/${tournamentId}/stages`,
			{ altFetch, headers: JSON_API_HEADERS }
		);

		return res.data.map((s) => v1Adapter.adaptStage(s)).sort((a, b) => a.number - b.number);
	}

	// The current stage's warning, which the API only sends to the tournament organizer.
	// TODO(plural): Revisit this as a separate API call once the full v1 migration is done.
	async loadTableCountWarning(tournamentId: number, altFetch = fetch): Promise<string | null> {
		const res = await this.api.get<StageResponse>(
			`/api/v1/public/tournaments/${tournamentId}/stages?sort=-number&page[size]=1&extra_fields[stages]=table_count_warning`,
			{ altFetch, headers: JSON_API_HEADERS }
		);

		return res.data?.data[0]?.attributes.table_count_warning ?? null;
	}

	// Returns nothing until the first round is paired (enforced by the backend).
	async loadStageSideIdentityStats(
		tournamentId: number,
		altFetch = fetch
	): Promise<StageSideIdentityStat[]> {
		const res = await this.api.getOrThrow<StageSideIdentityStatsResponse>(
			`/api/v1/public/tournaments/${tournamentId}/stage_side_identity_stats?sort=faction,identity`,
			{ altFetch, headers: JSON_API_HEADERS }
		);

		return res.data.map((s) => v1Adapter.adaptStageSideIdentityStat(s));
	}

	// Returns rounds sorted by stage
	async loadRounds(tournamentId: number, altFetch = fetch): Promise<SlimRound[]> {
		const res = await this.api.getOrThrow<RoundsResponse>(
			`/api/v1/public/tournaments/${tournamentId}/rounds?extra_fields[rounds]=timer`,
			{ altFetch, headers: JSON_API_HEADERS }
		);

		return res.data
			.map((r) => v1Adapter.adaptRound(r))
			.sort((a, b) => a.stage_id - b.stage_id || a.number - b.number);
	}

	// Loads every page of pairings.
	// TODO(plural): Load pairings by round when needed instead of all at once.
	async loadPairings(
		tournamentId: number,
		options?: { stageId?: number; roundId?: number; userId?: number },
		altFetch = fetch
	): Promise<{ pairings: SlimPairing[]; selfReports: SlimSelfReport[] }> {
		const params = new URLSearchParams({
			include: 'self_reports',
			'page[size]': '5000', // The most the API allows.
			sort: 'id'
		});

		if (options?.stageId !== undefined) {
			params.set('filter[stage_id]', String(options.stageId));
		}

		if (options?.roundId !== undefined) {
			params.set('filter[round_id]', String(options.roundId));
		}

		if (options?.userId !== undefined) {
			params.set('filter[user_id]', String(options.userId));
		}

		const pairings: SlimPairing[] = [];
		const selfReports: SlimSelfReport[] = [];
		let url: string | null | undefined =
			`/api/v1/public/tournaments/${tournamentId}/pairings?${params.toString()}`;

		while (url) {
			const res: PairingsResponse = await this.api.getOrThrow<PairingsResponse>(url, {
				altFetch,
				headers: JSON_API_HEADERS
			});
			pairings.push(...res.data.map((p) => v1Adapter.adaptPairing(p)));
			selfReports.push(...(res.included ?? []).map((r) => v1Adapter.adaptSelfReport(r)));
			url = res.links?.next;
		}

		return { pairings, selfReports };
	}

	// Loads every page of the decks the viewer can see, with their cards.
	// Permissions and visibility are handled server-side.
	async loadDecks(
		tournamentId: number,
		options?: { playerId?: number; sideId?: Side },
		altFetch = fetch
	): Promise<Deck[]> {
		const params = new URLSearchParams({
			include: 'cards',
			'page[size]': '1000',
			sort: 'id'
		});

		if (options?.playerId !== undefined) {
			params.set('filter[player_id]', String(options.playerId));
		}

		if (options?.sideId !== undefined) {
			params.set('filter[side_id]', options.sideId);
		}

		const decks: Deck[] = [];
		let url: string | null | undefined =
			`/api/v1/public/tournaments/${tournamentId}/decks?${params.toString()}`;

		while (url) {
			const res: DecksResponse = await this.api.getOrThrow<DecksResponse>(url, {
				altFetch,
				headers: JSON_API_HEADERS
			});
			const cardsByDeckId = groupBy(res.included ?? [], (c) => c.attributes.deck_id);
			decks.push(
				...res.data.map((d) =>
					v1Adapter.adaptDeck(d, cardsByDeckId.get(Number(d.id)) ?? [])
				)
			);
			url = res.links?.next;
		}

		return decks;
	}

	// Loads the signed-in user's NetrunnerDB decks, most recently updated first.
	async loadNrdbPrintingDecks(altFetch = fetch): Promise<NrdbPrintingDeck[]> {
		const res = await this.api.getOrThrow<NrdbPrintingDecksResponse>(
			'/api/v1/private/user/nrdb_printing_decks',
			{ altFetch, headers: JSON_API_HEADERS }
		);

		return res.data.map((d) => v1Adapter.adaptNrdbPrintingDeck(d));
	}
}

export const v1Api = new V1Api();
