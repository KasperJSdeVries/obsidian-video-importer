import {
	Plugin,
} from 'obsidian';
import {
	DEFAULT_SETTINGS,
	VideoImporterSettings,
	VideoImporterSettingTab,
} from './settings';
import { ImportModal } from './import_modal.svelte';

export default class VideoImporterPlugin extends Plugin {
	settings!: VideoImporterSettings;

	async onload() {
		await this.loadSettings();

		this.addCommand({
			id: 'import-video-from-youtube',
			name: 'Import video from YouTube',
			callback: () => {
				new ImportModal(this.app, this.settings).open();
			},
		});

		this.addSettingTab(new VideoImporterSettingTab(this.app, this));
	}

	onunload() { }

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData(),
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
