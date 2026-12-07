<script lang="ts">
	import type { Pairing } from '#lib/model/Pairing.ts';

	let {
		pairing,
		isSingleSided
	}: {
		pairing: Pairing;
		isSingleSided: boolean;
	} = $props();

	let winningSide = $derived.by(() => {
		const corp_score = (pairing.score1_corp || 0) + (pairing.score2_corp || 0);
		const runner_score = (pairing.score1_runner || 0) + (pairing.score2_runner || 0);
		if (corp_score - runner_score === 0) {
			return null;
		} else if (corp_score - runner_score < 0) {
			return 'R';
		}
		return 'C';
	});
	let scoreLabel = $derived.by(() => {
		if (!pairing.score1 && !pairing.score2) {
			return '-';
		}

		if (!winningSide) {
			return `${pairing.score1} - ${pairing.score2}`;
		}

		return isSingleSided && pairing.player1.side !== 'corp'
			? `${pairing.score2} - ${pairing.score1} (${winningSide})`
			: `${pairing.score1} - ${pairing.score2} (${winningSide})`;
	});
</script>

{scoreLabel}
{#if pairing.intentional_draw}
	<span class="badge badge-pill badge-secondary score-badge"> ID </span>
{/if}
{#if pairing.two_for_one}
	<span class="badge badge-pill badge-secondary score-badge"> 2 for 1 </span>
{/if}
