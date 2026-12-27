<script lang="ts">
	import Round from './Round.svelte';
	import type { SlimPairing } from '#lib/model/Pairing.ts';
	import type { Player } from '#lib/model/Player.ts';
	import type { SlimRound } from '#lib/model/Round.ts';
	import type { ScoreReport, SlimSelfReport } from '#lib/model/ScoreReport.ts';
	import type { SlimStage } from '#lib/model/Stage.ts';
	import type { Tournament } from '#lib/model/Tournament.ts';

	let {
		tournament,
		stage,
		rounds,
		playersById,
		pairingsByRoundId,
		selfReportsByPairingId,
		startExpanded,
		reportScoreCallback
	}: {
		tournament: Tournament;
		stage: SlimStage;
		rounds: SlimRound[];
		playersById: Map<number | null, Player>;
		pairingsByRoundId: Map<number, SlimPairing[]>;
		selfReportsByPairingId: Map<number, SlimSelfReport[]>;
		startExpanded: boolean;
		reportScoreCallback?: (
			roundId: number,
			pairingId: number,
			report: ScoreReport,
			selfReport: boolean
		) => void;
	} = $props();
</script>

<div id={`stage${stage.id}`} class="accordion mb-3" role="tablist">
	<div class="row mb-1">
		<div class="col-sm-6 d-flex align-items-baseline gap-2">
			<h4>{stage.name}</h4>
		</div>
	</div>

	<!-- Rounds -->
	{#each rounds as round, index (round.id)}
		<Round
			{tournament}
			{round}
			{stage}
			pairings={pairingsByRoundId.get(round.id) ?? []}
			{playersById}
			{selfReportsByPairingId}
			startExpanded={startExpanded && index === rounds.length - 1}
			{reportScoreCallback}
		/>
	{/each}
</div>
