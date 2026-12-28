<script lang="ts">
	import type { Pairing, SlimPairing } from '#lib/model/Pairing.ts';
	import { readablePairingScore } from '#lib/model/ScoreReport.ts';

	let {
		pairing,
		isSingleSided
	}: {
		pairing: Pairing | SlimPairing;
		isSingleSided: boolean;
	} = $props();
</script>

{readablePairingScore(pairing, isSingleSided)}
{#if pairing.intentional_draw}
	<span class="badge badge-pill badge-secondary score-badge"> ID </span>
{/if}
{#if pairing.two_for_one}
	<span class="badge badge-pill badge-secondary score-badge"> 2 for 1 </span>
{/if}
