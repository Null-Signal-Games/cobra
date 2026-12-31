<script lang="ts">
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import ModalDialog from '#lib/components/ModalDialog.svelte';
	import { sideOf, type Pairing, type SlimPairing } from '#lib/model/Pairing.ts';
	import { Player } from '#lib/model/Player.ts';
	import {
		readableReportScore,
		type ScoreReport,
		type SlimSelfReport
	} from '#lib/model/ScoreReport.ts';
	import type { SlimStage, Stage } from '#lib/model/Stage.ts';
	import AdminReportOptions from './AdminReportOptions.svelte';

	let {
		id,
		pairing,
		stage,
		leftPlayer,
		rightPlayer,
		selfReports,
		self_reporting_enabled,
		reportScoreCallback,
		resetReportsCallback,
		changePlayerSideCallback,
		deleteCallback
	}: {
		id: string;
		pairing: SlimPairing;
		stage: SlimStage;
		leftPlayer: Player;
		rightPlayer: Player;
		selfReports: SlimSelfReport[];
		self_reporting_enabled: boolean;
		reportScoreCallback?: (
			pairingId: number,
			report: ScoreReport,
			selfReport: boolean
		) => Promise<boolean>;
		resetReportsCallback?: (pairingId: number) => void;
		changePlayerSideCallback?: (player: Player, side: string) => void;
		deleteCallback?: (pairingId: number) => void;
	} = $props();

	let dialog = $state<ModalDialog>();

	let leftPlayerReport = $derived(
		selfReports?.find((r) => r.report_player_id === leftPlayer.user_id)
	);
	let rightPlayerReport = $derived(
		selfReports?.find((r) => r.report_player_id === rightPlayer.user_id)
	);
	let playersReported = $derived(
		leftPlayerReport !== undefined && rightPlayerReport !== undefined
	);
	let selfReportsMatch = $derived(
		leftPlayerReport?.score1 === rightPlayerReport?.score1 &&
			leftPlayerReport?.score2 === rightPlayerReport?.score2 &&
			leftPlayerReport?.score1_corp === rightPlayerReport?.score1_corp &&
			leftPlayerReport?.score2_corp === rightPlayerReport?.score2_corp &&
			leftPlayerReport?.score1_runner === rightPlayerReport?.score1_runner &&
			leftPlayerReport?.score2_runner === rightPlayerReport?.score2_runner
	);

	async function reportScore(pairingId: number, report: ScoreReport, selfReport: boolean) {
		if (await reportScoreCallback?.(pairingId, report, selfReport)) {
			dialog?.close();
		}
	}

	function changePlayerSide(player: Player, side: string) {
		if (!confirm(`Are you sure you want to switch ${player.name} to ${side}?`)) {
			return;
		}

		changePlayerSideCallback?.(player, side);
		dialog?.close();
	}

	function deletePairing() {
		if (!confirm('Are you sure? This cannot be reversed.')) {
			return;
		}

		deleteCallback?.(pairing.id);
		dialog?.close();
	}
</script>

{#snippet playerReportRow(player: Player, report: ScoreReport | undefined)}
	<div class="row mb-2 align-items-center">
		<div class="col-6">
			{player.name}
		</div>
		<div class="col-3">
			{#if report}
				{readableReportScore(
					report,
					sideOf(pairing, pairing.player1_id),
					stage.is_single_sided
				)}
				{#if playersReported && !selfReportsMatch}
					<FontAwesomeIcon icon="times" />
				{/if}
			{:else}
				<FontAwesomeIcon icon="hourglass" />
			{/if}
		</div>
		<div class="col-3">
			<button
				type="button"
				class="btn btn-primary"
				data-dismiss="modal"
				onclick={() => {
					if (report) {
						reportScoreCallback?.(pairing.id, report, false);
					}
				}}
				disabled={!report || pairing.reported}
				aria-label={`accept ${player.name}`}
			>
				Accept
			</button>
		</div>
	</div>
{/snippet}

{#snippet setSideButton(player: Player, side: string)}
	<button
		class="btn btn-sm {sideOf(pairing, player.id) === side
			? 'btn-secondary'
			: 'btn-outline-secondary'} w-100"
		onclick={() => {
			changePlayerSide?.(player, side);
		}}
		aria-label={`change ${player.name} to ${side}`}
	>
		{#if sideOf(pairing, player.id) === side}
			<FontAwesomeIcon icon="check" dataTestId="selected" />
		{/if}
		{side == 'corp' ? 'Corp' : 'Runner'}
	</button>
{/snippet}

<ModalDialog bind:this={dialog} {id} headerText="Table {pairing.table_number}">
	{#if self_reporting_enabled}
		<h5>Player Self Reports</h5>
		<div class="container">
			{@render playerReportRow(leftPlayer, leftPlayerReport)}
			{@render playerReportRow(rightPlayer, rightPlayerReport)}

			{#if playersReported && !selfReportsMatch}
				<div class="row mb-2 align-items-center">
					<div class="col-8">
						<button
							type="button"
							class="btn btn-primary"
							onclick={() => {
								resetReportsCallback?.(pairing.id);
							}}
							title="Reset self reports of pairing"
						>
							<FontAwesomeIcon icon="undo" /> Reset
						</button>
					</div>
				</div>
			{/if}
		</div>

		<hr />
	{/if}

	<h5>Manual Score Reporting</h5>
	<AdminReportOptions {stage} {pairing} reportScoreCallback={reportScore} />
	<hr />

	{#if
		changePlayerSideCallback &&
		stage.is_single_sided &&
		pairing.player1_id &&
		pairing.player2_id
	}
		<h5>Change Player Sides</h5>
		<div class="container">
			<div class="row mb-2 align-items-center">
				<div class="col-6">{leftPlayer.name}:</div>
				<div class="col-3">{@render setSideButton(leftPlayer, 'corp')}</div>
				<div class="col-3">{@render setSideButton(leftPlayer, 'runner')}</div>
			</div>
			<div class="row mb-2 align-items-center">
				<div class="col-6">{rightPlayer.name}:</div>
				<div class="col-3">{@render setSideButton(rightPlayer, 'corp')}</div>
				<div class="col-3">{@render setSideButton(rightPlayer, 'runner')}</div>
			</div>
		</div>
		<hr />
	{/if}

	<h5>Danger Zone</h5>
	<button class="btn btn-danger" onclick={deletePairing} aria-label="delete">
		<FontAwesomeIcon icon="trash" /> Delete Pairing
	</button>
</ModalDialog>
