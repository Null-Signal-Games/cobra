<script lang="ts">
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import SelfReportOptions from '#lib/components/SelfReportOptions.svelte';
	import type { SlimStage } from '#lib/model/Stage.ts';
	import type { SlimRound } from '#lib/model/Round.ts';
	import { player2OnLeft, sideOf, type SlimPairing } from '#lib/model/Pairing.ts';
	import { Player } from '#lib/model/Player.ts';
	import type { Tournament } from '#lib/model/Tournament.ts';
	import {
		selfReportDisplay,
		type ScoreReport,
		type SlimSelfReport
	} from '#lib/model/ScoreReport.ts';
	import { page } from '$app/state';
	import PlayerDisplay from '#lib/components/PlayerDisplay.svelte';
	import { resolve } from '$app/paths';
	import ScoreDisplay from '#lib/components/ScoreDisplay.svelte';

	let {
		tournament,
		stage,
		round,
		pairing,
		playersById,
		selfReports,
		reportScoreCallback
	}: {
		tournament: Tournament;
		stage: SlimStage;
		round: SlimRound;
		pairing: SlimPairing;
		playersById: Map<number | null, Player>;
		selfReports: SlimSelfReport[];
		reportScoreCallback?: (pairingId: number, report: ScoreReport, selfReport: boolean) => void;
	} = $props();

	let player1 = $derived(playersById.get(pairing.player1_id) ?? new Player());
	let player2 = $derived(playersById.get(pairing.player2_id) ?? new Player());
	let player1Side = $derived(sideOf(pairing, pairing.player1_id));
	let swapped = $derived(player2OnLeft(stage, pairing));
	let leftPlayer = $derived(swapped ? player2 : player1);
	let rightPlayer = $derived(swapped ? player1 : player2);
	// The tournament organizer gets everyone's reports, so pick out the viewer's own.
	let myReport = $derived(
		pairing.viewer_in_pairing
			? selfReports.find((r) => r.report_player_id === page.data.user?.id)
			: undefined
	);
</script>

<div
	class="row m-1 round_pairing align-items-center table_{pairing.table_number} {pairing.viewer_in_pairing
		? 'current_user_row'
		: ''}"
>
	<!-- Table label -->
	<div class="col-md-2 {pairing.viewer_in_pairing ? 'font-weight-bold' : ''}">
		{pairing.table_label}

		{#if stage.view_decks && stage.is_single_sided}
			<div class="d-inline d-md-block float-right float-md-none">
				<a
					href={resolve(
						`tournaments/${tournament.id}/rounds/${round.id}/pairings/${pairing.id}/view_decks?back_to=rounds`
					)}
				>
					<FontAwesomeIcon icon="eye" /> View decks
				</a>
			</div>
		{/if}
	</div>

	<!-- Left player -->
	<div class="col-4 col-md-3 px-2">
		<PlayerDisplay
			player={leftPlayer}
			{pairing}
			side={sideOf(pairing, leftPlayer.id)}
			left_or_right="left"
			is_single_sided={stage.is_single_sided}
			show_ids={!stage.is_single_sided || pairing.side !== null}
		/>
		{#if stage.view_decks && !stage.is_single_sided && leftPlayer.id}
			<div class="float-right">
				<a
					href={resolve(
						`tournaments/${tournament.id}/players/${leftPlayer.id}/view_decks?back_to=rounds`
					)}
				>
					<FontAwesomeIcon icon="eye" /> View decks
				</a>
			</div>
		{/if}
	</div>

	<!-- Score -->
	<div class="col-4 col-md-2 centre_score px-2">
		<!-- Self-reporting -->
		{#if pairing.can_self_report}
			<SelfReportOptions
				{stage}
				{pairing}
				{player1}
				{player2}
				{player1Side}
				{reportScoreCallback}
			/>
		{:else if myReport}
			Report: {selfReportDisplay(
				stage,
				player1Side,
				player1,
				player2,
				myReport,
				page.data.user?.id
			)}
		{:else}
			<ScoreDisplay {pairing} isSingleSided={stage.is_single_sided} />
		{/if}
	</div>

	<!-- Right player -->
	<div class="col-4 col-md-3 px-2">
		<PlayerDisplay
			player={rightPlayer}
			{pairing}
			side={sideOf(pairing, rightPlayer.id)}
			left_or_right="right"
			is_single_sided={stage.is_single_sided}
			show_ids={!stage.is_single_sided || pairing.side !== null}
		/>
		{#if stage.view_decks && !stage.is_single_sided && rightPlayer.id}
			<a
				href={resolve(
					`tournaments/${tournament.id}/players/${rightPlayer.id}/view_decks?back_to=rounds`
				)}
			>
				<FontAwesomeIcon icon="eye" /> View decks
			</a>
		{/if}
	</div>
</div>
