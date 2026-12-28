<script lang="ts">
	import type { SlimPairing, Side } from '#lib/model/Pairing.ts';
	import { name_with_pronouns, type Player } from '#lib/model/Player.ts';
	import Identity from './identity/Identity.svelte';
	import { showIdentities } from '#lib/utils/ShowIdentities.ts';

	let {
		player,
		pairing,
		side,
		left_or_right,
		is_single_sided,
		show_ids = true
	}: {
		player: Player;
		pairing?: SlimPairing;
		side?: Side | null;
		left_or_right: string;
		is_single_sided: boolean;
		show_ids?: boolean;
	} = $props();

	let identityClass = $derived(
		left_or_right === 'left' ? 'justify-content-end' : 'justify-content-start'
	);
</script>

<div class="{left_or_right}_player_name">
	<!-- Name -->
	{name_with_pronouns(player)}

	<!-- Side -->
	{#if is_single_sided && pairing?.player1_id && pairing?.player2_id}
		<br />
		{side ? (side === 'corp' ? '(Corp)' : '(Runner)') : ''}
	{/if}

	<!-- IDs -->
	{#if show_ids}
		<div class="ids" style={$showIdentities ? 'display: block;' : 'display: none;'}>
			{#if is_single_sided}
				<Identity
					identity={side === 'corp' ? player.corp_id : player.runner_id}
					name_if_missing="Unspecified"
					icon_if_missing="interrupt"
					class={identityClass}
				/>
			{:else}
				<Identity
					identity={player.corp_id}
					name_if_missing="Unspecified"
					icon_if_missing="interrupt"
					class={identityClass}
				/>
				<Identity
					identity={player.runner_id}
					name_if_missing="Unspecified"
					icon_if_missing="interrupt"
					class={identityClass}
				/>
			{/if}
		</div>
	{/if}
</div>

<style>
	.left_player_name {
		text-align: right;
	}

	.right_player_name {
		text-align: left;
	}
</style>
