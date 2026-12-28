import { type Round } from './Round.ts';

export interface Stage {
	id: number;
	tournament_id: number;
	name: string;
	number: number;
	format: string;
	is_single_sided: boolean;
	is_elimination: boolean;
	view_decks: boolean;
	rounds: Round[];
}

// SlimStage is used for the v1 methods to flatten some of the deep nesting.
export type SlimStage = Omit<Stage, 'rounds'>;
