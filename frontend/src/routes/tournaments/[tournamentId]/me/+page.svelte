<script lang="ts">
	import type { PageProps } from './$types';
	import { refreshAll } from '$app/navigation';
	import FontAwesomeIcon from '#lib/components/FontAwesomeIcon.svelte';
	import PlayerDisplay from '#lib/components/PlayerDisplay.svelte';
	import SelfReportOptions from '#lib/components/SelfReportOptions.svelte';
	import { betaApi } from '#lib/api/beta.ts';
	import { isBye, resultFor, sideOf } from '#lib/model/Pairing.ts';
	import { Player } from '#lib/model/Player.ts';
	import { selfReportDisplay } from '#lib/model/ScoreReport.ts';
	import type { Identity as IdentityType } from '#lib/model/Identity.ts';
	import Identity from '#lib/components/identity/Identity.svelte';
	import { CreateMyTournamentSummary, type ScoreSummary } from '#lib/utils/transformations.ts';

	const RESULT_STYLES = {
		W: 'background-color: limegreen; color: black;',
		L: 'background-color: orangered; color: black;',
		T: 'background-color: lightgrey; color: black;'
	};

	let { data }: PageProps = $props();

	let tournament = $derived(data.tournamentData.tournament);
	let myId = $derived(data.player?.id ?? null);
	let summary = $derived(CreateMyTournamentSummary(data.pairings, data.stagesById, myId));
	let showSides = $derived(
		data.pairings.some((p) => data.stagesById.get(p.stage_id)?.is_single_sided)
	);

	let showPreviousRounds = $state(false);
</script>

{#snippet record(score: ScoreSummary)}
	<h4 class="text-bold">{score.wins} - {score.losses} - {score.ties}</h4>
{/snippet}

{#snippet sideSummary(title: string, identity: IdentityType, score: ScoreSummary)}
	<div class="col-12 col-md-4 d-flex flex-column justify-content-center text-center mt-3 mt-md-0">
		<h2>{title}</h2>
		{#if identity.name}
			<div class="text-muted mb-2">
				<Identity {identity} />
			</div>
		{/if}
		{@render record(score)}
	</div>
{/snippet}

{#snippet badge(text: string)}
	<span class="badge badge-pill badge-secondary score-badge">{text}</span>
{/snippet}

<div class="col-12">
	{#if !data.player}
		<div class="alert alert-warning">
			<FontAwesomeIcon icon="exclamation-triangle" />
			You are not registered as a player in this tournament.
		</div>
	{:else if data.pairings.length === 0}
		<div class="container">
			<div class="alert alert-info">
				<FontAwesomeIcon icon="info-circle" />
				You don't have any pairings in this tournament yet.
			</div>
		</div>
	{:else}
		<div class="container">
			<div class="row mb-3 align-items-center">
				{@render sideSummary('Corp', data.player.corp_id, summary.corp)}
				<div
					class="col-12 col-md-4 d-flex flex-column justify-content-center text-center mt-3 mt-md-0"
				>
					<h4>Total Points</h4>
					<h1>{summary.total.points}</h1>
					{@render record(summary.total)}
				</div>
				{@render sideSummary('Runner', data.player.runner_id, summary.runner)}
			</div>

			{#if data.pairings.length > 1}
				<button
					class="btn btn-link btn-sm p-0 mb-2 d-flex align-items-center small"
					onclick={() => (showPreviousRounds = !showPreviousRounds)}
				>
					<FontAwesomeIcon icon={showPreviousRounds ? 'chevron-down' : 'chevron-right'} />
					<span class="ml-2">{showPreviousRounds ? 'Hide' : 'Show'} previous rounds</span>
				</button>
			{/if}

			<div class="row col-12 table-responsive">
				<table id="rounds_table" class="table">
					<thead>
						<tr>
							<th>Round</th>
							<th>Table</th>
							{#if showSides}
								<th>Side</th>
							{/if}
							<th>Opponent</th>
							<th class="text-center">Result</th>
							<th class="text-center">Points</th>
						</tr>
					</thead>
					<tbody>
						{#each data.pairings as pairing (pairing.id)}
							{const stage = $derived(data.stagesById.get(pairing.stage_id))}
							{const round = $derived(data.roundsById.get(pairing.round_id))}
							{const player1 = $derived(
								data.playersById.get(pairing.player1_id) ?? new Player()
							)}
							{const player2 = $derived(
								data.playersById.get(pairing.player2_id) ?? new Player()
							)}
							{const opponent = $derived(
								pairing.player1_id === myId ? player2 : player1
							)}
							{const player1Side = $derived(sideOf(pairing, pairing.player1_id))}
							{const result = $derived(resultFor(pairing, myId))}
							{const myReport = $derived(data.myReportsByPairingId.get(pairing.id))}
							{#if
								stage &&
								round &&
								(showPreviousRounds || round.id === data.latestRoundId)
							}
								<tr>
									<td>{stage.is_elimination ? 'Cut ' : ''}{round.number}</td>
									<td>{isBye(pairing) ? '' : pairing.table_number}</td>
									{#if showSides}
										<td class={result === 'W' ? 'font-weight-bold' : ''}>
											{#if stage.is_single_sided && !isBye(pairing)}
												<PlayerDisplay
													player={data.player}
													{pairing}
													side={sideOf(pairing, myId)}
													left_or_right="right"
													is_single_sided={stage.is_single_sided}
												/>
											{/if}
										</td>
									{/if}
									<td class={result === 'L' ? 'font-weight-bold' : ''}>
										{#if isBye(pairing)}
											(Bye)
										{:else}
											<PlayerDisplay
												player={opponent}
												{pairing}
												side={sideOf(pairing, opponent.id)}
												left_or_right="right"
												is_single_sided={stage.is_single_sided}
											/>
										{/if}
									</td>
									<td
										class="text-center align-middle"
										style={result ? RESULT_STYLES[result] : ''}
									>
										{#if result}
											<div class="h4 mb-0 font-weight-bold">{result}</div>
											{#if pairing.intentional_draw}{@render badge('ID')}{/if}
											{#if pairing.two_for_one}{@render badge('2 for 1')}{/if}
										{:else}
											{#if pairing.can_self_report}
												<SelfReportOptions
													{stage}
													{pairing}
													{player1}
													{player2}
													{player1Side}
													reportScoreCallback={async (
														pairingId,
														report,
														selfReport
													) => {
														const success = await betaApi.reportScore(
															tournament.id,
															round.id,
															pairingId,
															report,
															selfReport
														);
														if (success) await refreshAll();
													}}
												/>
											{/if}
											{#if myReport}
												Report:
												{selfReportDisplay(
													stage,
													player1Side,
													player1,
													player2,
													myReport,
													data.user?.id
												)}
											{/if}
										{/if}
									</td>
									<td class="text-center align-middle">
										{summary.pointsByPairingId.get(pairing.id) ?? ''}
									</td>
								</tr>
							{/if}
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}
</div>
