import {
	Plugin,
} from 'obsidian';
import {
	DEFAULT_SETTINGS,
	type VideoImporterPluginSettings,
	VideoImporterPluginSettingTab,
} from './settings';
import { ImportModal } from './import_modal.svelte';

export default class VideoImporterPlugin extends Plugin {
	settings!: VideoImporterPluginSettings;

	async onload() {
		await this.loadSettings();

		this.addCommand({
			id: 'import-video-from-youtube',
			name: 'Import video from YouTube',
			callback: () => {
				new ImportModal(this.app, this.settings).open();
			},
		});

		this.addSettingTab(new VideoImporterPluginSettingTab(this.app, this));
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
