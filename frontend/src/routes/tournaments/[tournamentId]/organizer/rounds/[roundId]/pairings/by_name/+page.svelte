<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import PairingsByName from '../../../../../PairingsByName.svelte';

	let { data, params }: PageProps = $props();
</script>

<PairingsByName
	tournamentId={parseInt(params.tournamentId)}
	roundId={parseInt(params.roundId)}
	stages={data.stages}
	roundsByStageId={data.roundsByStageId}
	pairingsByRoundId={data.pairingsByRoundId}
	playersById={data.playersById}
	backHref={resolve(`tournaments/${params.tournamentId}/organizer/rounds`)}
/>
