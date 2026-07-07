<script lang="ts">
	interface Props {
		onkeypress?: (event: KeyboardEvent, paperUri: string) => void;
		states: Record<string, any>;
	}
	let { onkeypress, states }: Props = $props();

	let videoUri: string = $state('');
	let logContainer: HTMLDivElement | null = $state(null);

	function getLogLevelStyle(logLevel: string) {
		const level = logLevel.toLowerCase();

		switch (level) {
			case 'error':
			case 'err':
				return {
					bg: 'rgba(255, 59, 48, 0.1)',
					color: 'rgb(255, 69, 58)',
				};
			case 'warn':
			case 'warning':
				return {
					bg: 'rgba(255, 149, 0, 0.1)',
					color: 'rgb(255, 159, 10)',
				};
			case 'info':
			case 'information':
				return {
					bg: 'rgba(0, 122, 255, 0.1)',
					color: 'rgb(10, 132, 255)',
				};
			case 'success':
			case 'ok':
				return {
					bg: 'rgba(52, 199, 89, 0.1)',
					color: 'rgb(48, 209, 88)',
				};
			case 'debug':
				return {
					bg: 'rgba(175, 82, 222, 0.1)',
					color: 'rgb(191, 90, 242)',
				};
			default:
				return {
					bg: 'var(--background-modifier-border)',
					color: 'var(--text-muted)',
				};
		}
	}
</script>

<h4>Import video from youtube</h4>
<p style="margin-bottom: 20px; color: grey">
	Enter the Youtube ID or URL of the video you want to import. Press Enter to
	confirm.
</p>

<input
	type="text"
	bind:value={videoUri}
	onkeypress={(event: KeyboardEvent) => {
		onkeypress?.(event, videoUri);
	}}
	placeholder="YouTube ID or URL"
	style="width: 100%;"
/>

{#if states.logs && states.logs.length > 0}
	<div style="margin-top: 20px;">
		<div
			style="font-size: 14px; color: var(--text-muted); margin-bottom: 8px;"
		>
			Status:
		</div>
		<div
			bind:this={logContainer}
			style="max-height: 120px; overflow-y: auto; background-color: var(--background-secondary); border: 1px solid var(--background-modifier-border); border-radius: 4px; padding: 10px;"
		>
			{#each states.logs as [logLevel, message]}
				{@const logStyle = getLogLevelStyle(logLevel)}
				<div
					style="font-size: 13px; margin-bottom: 4px; font-family: var(--font-monospace); display: flex; align-items: flex-start; gap: 8px;"
				>
					<span
						style="background-color: {logStyle.bg}; color: {logStyle.color}; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: 500; min-width: 50px; text-align: center; text-transform: uppercase; flex-shrink: 0;"
					>
						{logLevel}
					</span>
					<span
						style="color: var(--text-normal); flex: 1; line-height: 1.4;"
					>
						{message}
					</span>
				</div>
			{/each}
		</div>
	</div>
{/if}
