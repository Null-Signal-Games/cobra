<script lang="ts">
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import SelfReportOptions from '#lib/components/SelfReportOptions.svelte';
	import type { Stage } from '#lib/model/Stage.ts';
	import type { Round } from '#lib/model/Round.ts';
	import { type Pairing } from '#lib/model/Pairing.ts';
	import type { Tournament } from '#lib/model/Tournament.ts';
	import { selfReportDisplay, type ScoreReport } from '#lib/model/ScoreReport.ts';
	import { page } from '$app/state';
	import PlayerDisplay from '#lib/components/PlayerDisplay.svelte';
	import { resolve } from '$app/paths';
	import ScoreDisplay from '#lib/components/ScoreDisplay.svelte';

	let {
		tournament,
		stage,
		round,
		pairing,
		reportScoreCallback
	}: {
		tournament: Tournament;
		stage: Stage;
		round: Round;
		pairing: Pairing;
		reportScoreCallback?: (pairingId: number, report: ScoreReport, selfReport: boolean) => void;
	} = $props();

	let leftPlayer = $derived(
		stage.is_single_sided && pairing.player2.side == 'corp' ? pairing.player2 : pairing.player1
	);
	let rightPlayer = $derived(
		stage.is_single_sided && pairing.player2.side == 'corp' ? pairing.player1 : pairing.player2
	);
	// Self-reports are only shown to the players in the pairing.
	let isMyPairing = $derived(
		page.data.user != null &&
			(pairing.player1.user_id === page.data.user.id ||
				pairing.player2.user_id === page.data.user.id)
	);
	// The tournament organizer gets everyone's reports, so pick out the viewer's own.
	let myReport = $derived(
		isMyPairing
			? pairing.self_reports?.find((r) => r.report_player_id === page.data.user?.id)
			: undefined
	);
</script>

<div
	class="row m-1 round_pairing align-items-center table_{pairing.table_number} {pairing
		.ui_metadata.row_highlighted
		? 'current_user_row'
		: ''}"
>
	<!-- Table label -->
	<div class="col-md-2 {pairing.ui_metadata.row_highlighted ? 'font-weight-bold' : ''}">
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

	<!-- Player 1 -->
	<div class="col-4 col-md-3 px-2">
		<PlayerDisplay
			player={leftPlayer}
			{pairing}
			left_or_right="left"
			is_single_sided={stage.is_single_sided}
			show_ids={!stage.is_single_sided || pairing.player1.side !== null}
		/>
		{#if stage.view_decks && !stage.is_single_sided}
			<div class="float-right">
				<a
					href={resolve(
						`tournaments/${tournament.id}/players/${pairing.player1.id}/view_decks?back_to=rounds`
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
		{#if pairing.policy.self_report}
			<SelfReportOptions
				{stage}
				{pairing}
				player1={pairing.player1}
				player2={pairing.player2}
				player1Side={pairing.player1.side}
				{reportScoreCallback}
			/>
		{:else if myReport}
			Report: {selfReportDisplay(
				stage,
				pairing.player1.side,
				pairing.player1,
				pairing.player2,
				myReport,
				page.data.user?.id
			)}
		{:else}
			<ScoreDisplay {pairing} isSingleSided={stage.is_single_sided} />
		{/if}
	</div>

	<!-- Player 2 -->
	<div class="col-4 col-md-3 px-2">
		<PlayerDisplay
			player={rightPlayer}
			{pairing}
			left_or_right="right"
			is_single_sided={stage.is_single_sided}
			show_ids={!stage.is_single_sided || pairing.player2.side !== null}
		/>
		{#if stage.view_decks && !stage.is_single_sided}
			<a
				href={resolve(
					`tournaments/${tournament.id}/players/${pairing.player2.id}/view_decks?back_to=rounds`
				)}
			>
				<FontAwesomeIcon icon="eye" /> View decks
			</a>
		{/if}
	</div>
</div>
