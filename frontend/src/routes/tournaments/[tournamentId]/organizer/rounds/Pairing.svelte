<script lang="ts">
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import type { SlimStage, Stage } from '#lib/model/Stage.ts';
	import type { Round, SlimRound } from '#lib/model/Round.ts';
	import { player2OnLeft, sideOf, type Pairing, type SlimPairing } from '#lib/model/Pairing.ts';
	import type { Tournament } from '#lib/model/Tournament.ts';
	import {
		isPreset,
		reportsMatch,
		type ScoreReport,
		type SlimSelfReport
	} from '#lib/model/ScoreReport.ts';
	import PlayerDisplay from '#lib/components/PlayerDisplay.svelte';
	import { Player } from '#lib/model/Player.ts';
	import { resolve } from '$app/paths';
	import EditPairingDialog from './EditPairingDialog.svelte';
	import ScoreDisplay from '#lib/components/ScoreDisplay.svelte';

	let {
		tournament,
		playersById,
		stage,
		round,
		pairing,
		selfReportsByPairingId,
		deleteCallback,
		changePlayerSideCallback,
		reportScoreCallback,
		resetReportsCallback
	}: {
		tournament: Tournament;
		playersById: Map<number | null, Player>;
		stage: SlimStage;
		round: SlimRound;
		pairing: SlimPairing;
		selfReportsByPairingId: Map<number, SlimSelfReport[]>;
		deleteCallback?: (pairingId: number) => void;
		changePlayerSideCallback?: (pairingId: number, side: string) => void;
		reportScoreCallback?: (
			pairingId: number,
			report: ScoreReport,
			selfReport: boolean
		) => Promise<boolean>;
		resetReportsCallback?: (pairingId: number) => void;
	} = $props();

	let player1 = $derived(playersById.get(pairing.player1_id) ?? new Player());
	let player2 = $derived(playersById.get(pairing.player2_id) ?? new Player());
	let swapped = $derived(player2OnLeft(stage, pairing));
	let leftPlayer = $derived(swapped ? player2 : player1);
	let rightPlayer = $derived(swapped ? player1 : player2);

	let selfReports = $derived(selfReportsByPairingId.get(pairing.id) ?? []);

	async function changePlayerSide(player: Player, side: string) {
		let adjSide = side;
		if (player.id !== pairing.player1_id) {
			adjSide = side === 'corp' ? 'runner' : 'corp';
		}

		changePlayerSideCallback?.(pairing.id, adjSide);
	}
</script>

<div
	class="row m-1 round_pairing align-items-center table_{pairing.table_number} {pairing.viewer_in_pairing
		? 'current_user_row'
		: ''}"
>
	<!-- Table label -->
	<div class="col-md-2 {pairing.viewer_in_pairing ? 'font-weight-bold' : ''}">
		{pairing.table_label}

		{#if tournament.allow_streaming_opt_out}
			{#if
				playersById.get(pairing.player1_id)?.include_in_stream &&
				playersById.get(pairing.player2_id)?.include_in_stream
			}
				<span title="May be included in video coverage.">
					<FontAwesomeIcon icon="video-camera" cssClass="text-success" />
				</span>
			{:else if stage.is_elimination}
				<span
					title="One or both players request not to be included in video coverage, but were informed this may not be possible in the cut."
				>
					<FontAwesomeIcon icon="video-camera" cssClass="text-warning" />
				</span>
			{:else}
				<span title="One or both players request not to not be included in video coverage.">
					<FontAwesomeIcon icon="video-camera" cssClass="text-secondary" />
					<FontAwesomeIcon icon="ban" cssClass="text-danger" />
				</span>
			{/if}
		{/if}

		{#if stage.view_decks && stage.is_single_sided}
			<div class="d-inline d-md-block float-right float-md-none">
				<a
					href={resolve(
						`tournaments/${tournament.id}/rounds/${pairing.round_id}/pairings/${pairing.id}/view_decks?back_to=pairings`
					)}
				>
					<FontAwesomeIcon icon="eye" /> View decks
				</a>
			</div>
		{/if}
	</div>

	<!-- Left Player -->
	<div class="col-4 col-md-3 px-2">
		<PlayerDisplay
			player={leftPlayer}
			{pairing}
			side={sideOf(pairing, leftPlayer.id)}
			left_or_right="left"
			is_single_sided={stage.is_single_sided}
			show_ids={!stage.is_single_sided || pairing.side !== null}
		/>
		{#if stage.view_decks && !stage.is_single_sided}
			<div class="float-right">
				<a
					href={resolve(
						`tournaments/${tournament.id}/players/${pairing.player1_id}/view_decks?back_to=pairings`
					)}
				>
					<FontAwesomeIcon icon="eye" /> View decks
				</a>
			</div>
		{/if}
	</div>

	<!-- Edit -->
	<div class="col-4 col-md-2 centre_score px-2">
		<button
			type="button"
			class="btn btn-primary mr-2"
			data-toggle="modal"
			data-target="#editPairing{pairing.id}"
		>
			<FontAwesomeIcon icon="pencil" /> Edit
		</button>

		<!-- Player report status badges -->
		<div>
			<ScoreDisplay {pairing} isSingleSided={stage.is_single_sided} />
		</div>
		{#if selfReports.length > 0}
			<div>
				{#if !pairing.reported}
					{#if selfReports.length === 1}
						<div class="badge badge-warning">Partial</div>
					{:else if
						selfReports.length === 2 && !reportsMatch(selfReports[0], selfReports[1])
					}
						<div class="badge badge-warning">Mismatch</div>
					{/if}
				{/if}
				{#if
					(selfReports.length > 0 && !isPreset(stage, selfReports[0])) ||
					(selfReports.length > 1 && !isPreset(stage, selfReports[1]))
				}
					<div class="badge badge-secondary">Custom</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Right Player -->
	<div class="col-4 col-md-3 px-2">
		<PlayerDisplay
			player={rightPlayer}
			{pairing}
			side={sideOf(pairing, rightPlayer.id)}
			left_or_right="right"
			is_single_sided={stage.is_single_sided}
			show_ids={!stage.is_single_sided || pairing.side !== null}
		/>
		{#if stage.view_decks && !stage.is_single_sided}
			<a
				href={resolve(
					`tournaments/${tournament.id}/players/${pairing.player2_id}/view_decks?back_to=pairings`
				)}
			>
				<FontAwesomeIcon icon="eye" /> View decks
			</a>
		{/if}
	</div>

	<EditPairingDialog
		id="editPairing{pairing.id}"
		{pairing}
		{stage}
		{leftPlayer}
		{rightPlayer}
		{selfReports}
		self_reporting_enabled={tournament.allow_self_reporting}
		{reportScoreCallback}
		{resetReportsCallback}
		changePlayerSideCallback={changePlayerSide}
		{deleteCallback}
	/>
</div>
