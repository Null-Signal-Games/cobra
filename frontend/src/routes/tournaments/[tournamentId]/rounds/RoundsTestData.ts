import { Identity } from '#lib/model/Identity.ts';
import type { SlimPairing } from '#lib/model/Pairing.ts';
import type { Player } from '#lib/model/Player.ts';
import type { SlimRound } from '#lib/model/Round.ts';
import type { SlimSelfReport } from '#lib/model/ScoreReport.ts';
import type { SlimStage } from '#lib/model/Stage.ts';
import { Tournament } from '#lib/model/Tournament.ts';
import {
	makeRound,
	makeSlimPairing,
	makeSlimSelfReport,
	makeStage
} from '#lib/testing/fixtures.ts';

export const MockTournament = new Tournament({
	id: 1,
	name: 'Mock Tournament',
	slug: 'ABC1',
	user_id: 1,
	tournament_organizer: 'Alice',
	date: '2026-04-21',
	registration_starts: '2026-04-21T10:00:00',
	tournament_starts: '2026-04-21T11:00:00',
	description: 'This is a test tournament.',
	official_prize_kit_id: 1,
	official_prize_kit_name: '2026 Test Tournament Kit',
	self_registration: true,
	all_players_unlocked: true,
	any_player_unlocked: true,
	allow_streaming_opt_out: true,
	swiss_format: 'single_sided',
	registration_closed: false,
	active_player_count: 17,
	dropped_player_count: 1
});

export const MockPlayerAlice: Player = {
	id: 1,
	name: 'Alice',
	pronouns: 'she/her',
	side: null,
	user_id: 1,
	side_label: null,
	corp_id: new Identity(),
	runner_id: new Identity(),
	registration_locked: false,
	include_in_stream: false,
	active: null,
	first_round_bye: false,
	manual_seed: null,
	fixed_table_number: null
};

export const MockPlayerBob: Player = {
	id: 2,
	name: 'Bob',
	pronouns: 'he/him',
	side: null,
	user_id: 2,
	side_label: null,
	corp_id: {
		name: 'BANGUN: When Disaster Strikes',
		faction: 'weyland-consortium'
	},
	runner_id: {
		name: 'Barry “Baz” Wong: Tri-Maf Veteran',
		faction: 'criminal'
	},
	registration_locked: false,
	include_in_stream: false,
	active: null,
	first_round_bye: false,
	manual_seed: null,
	fixed_table_number: null
};

export const MockPairing1: SlimPairing = makeSlimPairing({ viewer_in_pairing: true });

export const MockRound1: SlimRound = makeRound({ tournament_id: 1, stage_id: 1 });

export const MockSwissStage: SlimStage = makeStage({ tournament_id: 1 });

export const MockSelfReportPlayer1Sweep: SlimSelfReport = makeSlimSelfReport({
	report_player_id: 1,
	score1: 6,
	score2: 0,
	intentional_draw: false,
	label: '6 - 0',
	score1_corp: 3,
	score2_corp: null,
	score1_runner: 3,
	score2_runner: null
});

export const MockSelfReportCorpSplit: SlimSelfReport = makeSlimSelfReport({
	report_player_id: 1,
	score1: 3,
	score2: 3,
	intentional_draw: false,
	label: '3 - 3 (C)',
	score1_corp: 3,
	score2_corp: 3,
	score1_runner: null,
	score2_runner: null
});

export const MockSelfReportRunnerSplit: SlimSelfReport = makeSlimSelfReport({
	report_player_id: 1,
	score1: 3,
	score2: 3,
	intentional_draw: false,
	label: '3 - 3 (R)',
	score1_corp: null,
	score2_corp: null,
	score1_runner: 3,
	score2_runner: 3
});

export const MockSelfReportPlayer2Sweep: SlimSelfReport = makeSlimSelfReport({
	report_player_id: 1,
	score1: 0,
	score2: 6,
	intentional_draw: false,
	label: '0 - 6',
	score1_corp: null,
	score2_corp: 3,
	score1_runner: null,
	score2_runner: 3
});
