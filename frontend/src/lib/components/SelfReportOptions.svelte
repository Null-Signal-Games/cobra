<script lang="ts">
	import type { SlimPairing } from '#lib/model/Pairing.ts';
	import type { Player } from '#lib/model/Player.ts';
	import type { SlimStage } from '#lib/model/Stage.ts';
	import { page } from '$app/state';
	import { type ScoreReport, selfReportPresets } from '#lib/model/ScoreReport.ts';
	import ModalDialog from './ModalDialog.svelte';

	let {
		stage,
		pairing,
		player1,
		player2,
		player1Side,
		reportScoreCallback
	}: {
		stage: SlimStage;
		pairing: Pick<SlimPairing, 'id' | 'score1' | 'score2' | 'intentional_draw'>;
		player1: Player;
		player2: Player;
		player1Side: string | null;
		reportScoreCallback?: (pairingId: number, report: ScoreReport, selfReport: boolean) => void;
	} = $props();

	let customReporting = $state(false);
	let iAmPlayer1 = $derived(player1.user_id === page.data.user?.id);
	let opponent = $derived(iAmPlayer1 ? player2 : player1);
	// svelte-ignore state_referenced_locally
	let customReport: ScoreReport = $state({
		score1: pairing.score1,
		score2: pairing.score2,
		intentional_draw: pairing.intentional_draw,
		score1_corp: 0,
		score2_runner: 0,
		score1_runner: 0,
		score2_corp: 0
	});

	let presets = $derived(
		selfReportPresets(stage, player1Side, player1, player2, page.data.user?.id)
	);

	function onCustomReportClicked() {
		customReporting = !customReporting;
	}
</script>

<button
	type="button"
	class="btn btn-primary"
	data-toggle="modal"
	data-target="#reportModal-{pairing.id}"
>
	Report Score
</button>

<ModalDialog id="reportModal-{pairing.id}" headerText="Report Score" class="modal-lg">
	<div style="gap: 20px;" class="d-flex flex-row flex-wrap w-100 justify-content-center">
		{#if !customReporting}
			{#each presets as report (report.label)}
				{@render presetButton(report)}
			{/each}
			{@render customToggle()}
		{:else}
			<div class="d-flex flex-row align-items-center" style="gap: 8px;">
				<label for="myScore-{pairing.id}" class="mb-0 text-nowrap">My Points:</label>
				{@render scoreInput(`myScore-${pairing.id}`, iAmPlayer1 ? 'score1' : 'score2')}
			</div>
			<div class="d-flex flex-row align-items-center" style="gap: 8px;">
				<label for="opponentScore-{pairing.id}" class="mb-0 text-nowrap">
					{opponent.name}'s Points:
				</label>
				{@render scoreInput(
					`opponentScore-${pairing.id}`,
					iAmPlayer1 ? 'score2' : 'score1'
				)}
			</div>
			<button
				type="button"
				class="btn btn-primary text-nowrap"
				data-dismiss="modal"
				id="option-custom"
				onclick={() => {
					reportScoreCallback?.(pairing.id, customReport, true);
				}}
			>
				Submit
			</button>
			{@render customToggle()}
		{/if}
	</div>
</ModalDialog>

{#snippet presetButton(report: ScoreReport)}
	<button
		type="button"
		class="btn btn-primary text-nowrap"
		data-dismiss="modal"
		onclick={() => {
			reportScoreCallback?.(pairing.id, report, true);
		}}
	>
		{report.extra_self_report_label ?? report.label}
	</button>
{/snippet}

{#snippet customToggle()}
	<button
		type="button"
		class="btn btn-primary text-nowrap"
		id="option-custom"
		onclick={onCustomReportClicked}
	>
		{customReporting ? 'Back to Presets' : 'Custom'}
	</button>
{/snippet}

{#snippet scoreInput(id: string, field: 'score1' | 'score2')}
	<input
		type="number"
		min="0"
		{id}
		style="width: 4em;"
		class="form-control score-input"
		bind:value={customReport[field]}
	/>
{/snippet}

<style>
	/* Hide the number spinner arrows on the custom score inputs. */
	.score-input {
		appearance: textfield;
		-moz-appearance: textfield;
	}

	.score-input::-webkit-outer-spin-button,
	.score-input::-webkit-inner-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}
</style>
