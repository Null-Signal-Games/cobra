import type { RoundTimer } from '#lib/model/Round.ts';
import type { Tournament } from '#lib/model/Tournament.ts';

// The JSON::API response types common between all entity types.
export interface ApiResponse<T, I = never> {
	data: T[];
	included?: I[];
	links?: {
		self?: string;
		first?: string;
		last?: string;
		next?: string | null;
		prev?: string | null;
	};
	meta?: {
		stats?: {
			total?: {
				count?: number;
			};
		};
	};
}

export interface TournamentInfo {
	id: string;
	type?: string;
	attributes: Tournament;
}

export interface TournamentTypeInfo {
	id: string;
	type: string;
	attributes: {
		name: string;
		nsg_format: boolean;
	};
}

export interface StageInfo {
	id: string;
	type: string;
	attributes: {
		tournament_id: number;
		number: number;
		format: string;
		name: string;
		is_single_sided: boolean;
		is_elimination: boolean;
		view_decks: boolean;
	};
}

export type StageResponse = ApiResponse<StageInfo, RoundInfo>;

export interface Printing {
	id: string;
	type: string;
	attributes: {
		card_id: string;
		title: string;
		card_type_id: string;
		side_id: string;
		faction_id: string;
		influence_cost: number | null;
		influence_limit: number | null;
		minimum_deck_size: number | null;
	};
}

export type TournamentsResponse = ApiResponse<TournamentInfo, TournamentTypeInfo>;
export interface TournamentResponse {
	data: TournamentInfo;
}
export type TournamentTypesResponse = ApiResponse<TournamentTypeInfo>;
export type PrintingsResponse = ApiResponse<Printing>;

export interface UserInfo {
	id: string;
	type?: string;
	attributes: {
		nrdb_id: number;
		nrdb_username: string;
		features?: UserFeatures;
	};
}

export interface UserFeatures {
	create_demo_tournaments?: boolean;
}

export interface CurrentUserResponse {
	data: UserInfo;
}

export interface IdentityInfo {
	id: string;
	type?: string;
	attributes: {
		name: string;
		autocomplete: string;
		faction: string;
		nrdb_code: string;
		side: string;
	};
}

export type IdentitiesResponse = ApiResponse<IdentityInfo>;

export interface PlayerAttributes {
	tournament_id: number;
	user_id: number;
	name: string;
	pronouns?: string | null;
	active: boolean | null;
	seed?: number | null;
	fixed_table_number?: number | null;
	manual_seed?: number | null;
	first_round_bye?: boolean;
	include_in_stream?: boolean;
	registration_locked?: boolean;
	corp_identity_id?: number | null;
	runner_identity_id?: number | null;
}

export interface PlayerInfo {
	id: string;
	type?: string;
	attributes: PlayerAttributes;
}

export type PlayersResponse = ApiResponse<PlayerInfo, IdentityInfo>;
export interface PlayerResponse {
	data: PlayerInfo;
	included?: IdentityInfo[];
}

export const DEFAULT_TIMER: RoundTimer = {
	show: false,
	running: false,
	paused: false,
	started: false,
	state: { started: false, paused: false }
};

export interface RoundAttributes {
	tournament_id: number;
	stage_id: number;
	number: number;
	completed: boolean;
	length_minutes: number;
	weight: number;
	timer?: RoundTimer;
}

export interface RoundInfo {
	id: string;
	type?: string;
	attributes: RoundAttributes;
}

export type RoundsResponse = ApiResponse<RoundInfo>;
export interface RoundResponse {
	data: RoundInfo;
}
