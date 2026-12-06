import type { Identity } from '#lib/model/Identity.ts';

// TODO: Merge / unify types in here with the types in src/lib/model/.
export interface BracketData {
	stages: BracketStage[];
}

export interface BracketStage {
	name: string;
	format: string;
	is_single_sided: boolean;
	is_elimination: boolean;
	rounds: BracketRound[];
	player_count: number;
}

export interface BracketRound {
	id: null;
	number: number;
	pairings: BracketPairing[];
}

export interface BracketPairing {
	id: null;
	table_number: number;
	round: number;
	winner_game: number | null;
	loser_game: number | null;
	bracket_type: string;
	player1?: Player;
	player2?: Player;
	score1: number;
	score1_corp: number;
	score1_runner: number;
	score2: number;
	score2_corp: number;
	score2_runner: number;
	player1_seed?: number;
	player2_seed?: number;
}

export interface Player {
	id: number;
	name: string;
	pronouns: string;
	seed?: number;
	side: string | null;
	user_id: string | null;
	side_label: string | null;
	corp_id: Identity | null;
	runner_id: Identity | null;
}

export interface PlayerSource {
	method: 'winner' | 'loser';
	game: number;
}

export type PredecessorMap = Record<number, PlayerSource[]>;

export function name_with_pronouns(player: Player) {
	if (!player.id) {
		return '(Bye)';
	}
	return player.pronouns ? `${player.name} (${player.pronouns})` : player.name;
}
