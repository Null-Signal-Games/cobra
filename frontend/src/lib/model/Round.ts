import type { Pairing } from './Pairing.ts';
import type { Player } from './Player.ts';

export interface Round {
	id: number;
	tournament_id: number;
	stage_id: number;
	number: number;
	completed: boolean;
	weight: number;
	pairings: Pairing[];
	pairings_reported: number;
	unpaired_players?: Player[];
	length_minutes: number;
	timer: RoundTimer;
}

export interface RoundTimer {
	show: boolean;
	running: boolean;
	paused: boolean;
	started: boolean;
	state: {
		started: boolean;
		paused: boolean;
		finish_time?: string;
		remaining_seconds?: number;
		length_minutes?: number;
	};
}

// SlimRound is used for the v1 methods to flatten some of the deep nesting.
export type SlimRound = Omit<Round, 'pairings' | 'pairings_reported' | 'unpaired_players'>;
