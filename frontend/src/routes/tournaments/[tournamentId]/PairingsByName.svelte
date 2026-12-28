<script lang="ts">
	import { resolve } from '$app/paths';
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import { generatePairingsByName, type SlimPairing } from '#lib/model/Pairing.ts';
	import type { Player } from '#lib/model/Player.ts';
	import type { SlimRound } from '#lib/model/Round.ts';
	import type { SlimStage } from '#lib/model/Stage.ts';

	let {
		tournamentId,
		roundId,
		stages,
		roundsByStageId,
		pairingsByRoundId,
		playersById,
		backHref
	}: {
		tournamentId: number;
		roundId: number;
		stages: SlimStage[];
		roundsByStageId: Map<number, SlimRound[]>;
		pairingsByRoundId: Map<number, SlimPairing[]>;
		playersById: Map<number | null, Player>;
		backHref: string;
	} = $props();

	let round = $derived([...roundsByStageId.values()].flat().find((r) => r.id === roundId));
	let stage = $derived(stages.find((s) => s.id === round?.stage_id));
	let pairingsByName = $derived(
		generatePairingsByName(
			pairingsByRoundId.get(roundId) ?? [],
			playersById,
			stage?.is_single_sided ?? false
		)
	);
</script>

<div class="col-12">
	<p class="dontprint">
		<a href={backHref} class="btn btn-primary">
			<FontAwesomeIcon icon="arrow-left" /> Back to pairings
		</a>
	</p>

	{#if round && stage}
		<h3>Round {round.number} pairings</h3>

		<table class="table table-striped">
			<thead>
				<tr>
					<th>Table</th>
					{#if stage.view_decks}
						<th>Decks</th>
					{/if}
					<th>Player Name</th>
					<th>Opponent</th>
				</tr>
			</thead>
			<tbody>
				{#each pairingsByName as row, i (`${row.pairingId}-${row.playerName}-${i}`)}
					<tr>
						<td>{row.tableNumber}</td>
						{#if stage.view_decks}
							<td>
								<a
									href={resolve(
										`tournaments/${tournamentId}/rounds/${round.id}/pairings/${row.pairingId}/view_decks?back_to=pairings`
									)}
									class="ml-2"
								>
									<FontAwesomeIcon icon="eye" /> View decks
								</a>
							</td>
						{/if}
						<td>{row.playerName}</td>
						<td>{row.opponentName}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{:else}
		<div class="alert alert-warning">Round not found.</div>
	{/if}
</div>
