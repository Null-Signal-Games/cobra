import { Identity } from '#lib/model/Identity.ts';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import type { Player } from '#lib/model/Player.ts';
import type { RoundTimer, SlimRound } from '#lib/model/Round.ts';
import type { SlimSelfReport } from '#lib/model/ScoreReport.ts';
import type { SlimStage } from '#lib/model/Stage.ts';
import {
	makeRound,
	makeRoundTimer,
	makeSlimPairing,
	makeSlimSelfReport,
	makeStage
} from '#lib/testing/fixtures.ts';

export const MockPlayerAlice: Player = {
	id: 1,
	name: 'Alice',
	side: null,
	user_id: 1,
	side_label: null,
	corp_id: new Identity(),
	runner_id: new Identity(),
	include_in_stream: false,
	active: null,
	pronouns: '',
	registration_locked: false,
	first_round_bye: false,
	manual_seed: null,
	fixed_table_number: null
};

export const MockPlayerBob: Player = {
	id: 2,
	name: 'Bob',
	side: null,
	user_id: 2,
	side_label: null,
	corp_id: new Identity(),
	runner_id: new Identity(),
	include_in_stream: false,
	active: null,
	pronouns: '',
	registration_locked: false,
	first_round_bye: false,
	manual_seed: null,
	fixed_table_number: null
};

export const MockSelfReport1: SlimSelfReport = makeSlimSelfReport({
	id: 1,
	report_player_id: MockPlayerAlice.user_id,
	score1: 3,
	score1_corp: 3
});

export const MockSelfReport2: SlimSelfReport = makeSlimSelfReport({
	id: 2,
	report_player_id: MockPlayerBob.user_id,
	score1: 3,
	score1_corp: 3
});

export const Pairing1: SlimPairing = makeSlimPairing({ side: 'player1_is_corp' });

export const MockRound1Timer: RoundTimer = makeRoundTimer();

export const MockStage: SlimStage = makeStage({
	tournament_id: 1,
	name: 'Single Sided Swiss',
	format: 'single_sided_swiss',
	is_single_sided: true
});

export const MockRound1: SlimRound = makeRound({
	tournament_id: 1,
	stage_id: MockStage.id,
	timer: MockRound1Timer
});
