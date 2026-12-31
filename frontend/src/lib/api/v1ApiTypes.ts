import type { PairingSide } from '#lib/model/Pairing.ts';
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
		table_count_warning?: string | null;
	};
}

export type StageResponse = ApiResponse<StageInfo, RoundInfo>;

export interface StageSideIdentityStatInfo {
	id: string;
	type?: string;
	attributes: {
		tournament_id: number;
		stage_id: number;
		stage_number: number;
		stage_format: string;
		side: 'corp' | 'runner';
		identity_id: number | null;
		// identity and faction will never be null, returning Undefined and undefined respectively.
		identity: string;
		faction: string;
		num_players: number;
	};
}

export type StageSideIdentityStatsResponse = ApiResponse<StageSideIdentityStatInfo>;

export interface DeckInfo {
	id: string;
	type?: string;
	attributes: {
		tournament_id: number;
		player_id: number;
		user_id: number | null;
		side_id: string;
		name: string | null;
		identity_title: string | null;
		identity_nrdb_card_id: string | null;
		identity_nrdb_printing_id: string | null;
		faction_id: string | null;
		min_deck_size: number | null;
		max_influence: number | null;
		nrdb_uuid: string | null;
		created_at: string;
		updated_at: string;
	};
}

export interface DeckCardInfo {
	id: string;
	type?: string;
	attributes: {
		tournament_id: number;
		player_id: number;
		deck_id: number;
		title: string;
		quantity: number;
		influence: number;
		influence_cost: number;
		card_type_id: string;
		faction_id: string;
		nrdb_card_id: string;
		nrdb_printing_id: string | null;
	};
}

export type DecksResponse = ApiResponse<DeckInfo, DeckCardInfo>;

export interface NrdbPrintingDeckInfo {
	id: string;
	type?: string;
	attributes: {
		name: string;
		cards: { nrdb_printing_id: string; quantity: number }[];
		created_at: string;
		updated_at: string;
	};
}

export type NrdbPrintingDecksResponse = ApiResponse<NrdbPrintingDeckInfo>;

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

export interface PairingInfo {
	id: string;
	type?: string;
	attributes: PairingAttributes;
}

export interface PairingAttributes {
	tournament_id: number;
	stage_id: number;
	round_id: number;
	table_number: number;
	side: PairingSide | null;
	score1: number | null;
	score2: number | null;
	score1_corp: number | null;
	score1_runner: number | null;
	score2_corp: number | null;
	score2_runner: number | null;
	table_label: string;
	player1_id: number | null; // null is a Bye
	player2_id: number | null; // null is a Bye
	reported: boolean;
	intentional_draw: boolean;
	two_for_one: boolean;
	viewer_in_pairing: boolean;
	can_self_report: boolean;
}

export interface SelfReportInfo {
	id: string;
	type?: string;
	attributes: SelfReportAttributes;
}

export interface SelfReportAttributes {
	tournament_id: number;
	stage_id: number;
	round_id: number;
	pairing_id: number;
	report_player_id: number; // actually a user id, despite the name.
	score1: number | null;
	score1_corp: number | null;
	score1_runner: number | null;
	score2: number | null;
	score2_corp: number | null;
	score2_runner: number | null;
	intentional_draw: boolean;
}

export type PairingsResponse = ApiResponse<PairingInfo, SelfReportInfo>;
