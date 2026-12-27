<script lang="ts">
	import Pairing from './Pairing.svelte';
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import type { Tournament } from '#lib/model/Tournament.ts';
	import type { SlimPairing } from '#lib/model/Pairing.ts';
	import type { Player } from '#lib/model/Player.ts';
	import type { SlimRound } from '#lib/model/Round.ts';
	import type { ScoreReport, SlimSelfReport } from '#lib/model/ScoreReport.ts';
	import type { SlimStage } from '#lib/model/Stage.ts';
	import { resolve } from '$app/paths';

	let {
		tournament,
		stage,
		round,
		pairings,
		playersById,
		selfReportsByPairingId,
		startExpanded,
		reportScoreCallback
	}: {
		tournament: Tournament;
		stage: SlimStage;
		round: SlimRound;
		pairings: SlimPairing[];
		playersById: Map<number | null, Player>;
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

<div class="card">
	<div class="card-header" role="tab">
		<div class="row">
			<div class="col-sm-9">
				<a data-toggle="collapse" href="#round{round.id}">
					<h5 class="mb-0">Round {round.number}</h5>
				</a>
			</div>
			<div class="col-sm-3">
				{pairings.filter((p) => p.reported).length} / {pairings.length} pairings reported
			</div>
		</div>
	</div>

	<div class="collapse{startExpanded ? ' show' : ''}" id="round{round.id}">
		<div class="col-12 my-3">
			<div aria-label="round controls">
				<a
					class="btn btn-primary"
					href={resolve(
						`tournaments/${tournament.id}/rounds/${round.id}/pairings/by_name`
					)}
				>
					<FontAwesomeIcon icon="list-ul" /> Pairings by name
				</a>
			</div>

			<!-- Pairings -->
			{#each pairings as pairing (pairing.id)}
				<Pairing
					{tournament}
					{pairing}
					{playersById}
					selfReports={selfReportsByPairingId.get(pairing.id) ?? []}
					{round}
					{stage}
					reportScoreCallback={(
						pairingId: number,
						report: ScoreReport,
						selfReport: boolean
					) => {
						reportScoreCallback?.(round.id, pairingId, report, selfReport);
					}}
				/>
			{/each}
		</div>
	</div>
</div>
