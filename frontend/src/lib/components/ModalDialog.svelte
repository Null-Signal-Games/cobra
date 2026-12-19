<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import FontAwesomeIcon from './FontAwesomeIcon.svelte';

	let {
		id,
		headerText,
		class: className = '',
		children,
		footer
	}: {
		id: string;
		headerText: string;
		class?: string;
		children?: Snippet;
		footer?: Snippet;
	} = $props();

	let closeButton = $state<HTMLButtonElement | undefined>();

	onMount(() => {
		return () => {
			// Ensure that the Bootstrap backdrop is always removed when this is destroyed
			document.querySelectorAll('.modal-backdrop').forEach((e) => e.remove());
			document.body.classList.remove('modal-open');
			document.body.style.removeProperty('overflow');
			document.body.style.removeProperty('padding-right');
		};
	});

	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return {
			destroy() {
				if (node.parentNode) {
					node.parentNode.removeChild(node);
				}
			}
		};
	}

	export function close() {
		closeButton?.click();
	}
</script>

<div {id} class="modal fade" role="dialog" tabindex="-1" use:portal>
	<div class="modal-dialog modal-dialog-centered {className}" role="document">
		<div class="modal-content">
			<div class="modal-header">
				<h4>{headerText}</h4>
				<button
					bind:this={closeButton}
					type="button"
					class="close"
					data-dismiss="modal"
					aria-label="Close"
				>
					<FontAwesomeIcon icon="times" />
				</button>
			</div>

			<div class="modal-body">
				{@render children?.()}
			</div>

			{#if footer}
				<div class="modal-footer">
					{@render footer()}
				</div>
			{/if}
		</div>
	</div>
</div>
