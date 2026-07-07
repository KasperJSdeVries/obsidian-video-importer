import { App, Notice, PluginSettingTab, Setting, normalizePath, requestUrl } from 'obsidian';
import { DEFAULT_TEMPLATE } from './default_template';
import VideoImporterPlugin from './main';
import { Innertube, UniversalCache } from 'youtubei.js';
import { obsidianFetch } from './obsidian_fetch';

export interface VideoImporterSettings {
	videoFolder: string;
	noteFolder: string;
	templateFilePath: string;
}

export const DEFAULT_SETTINGS: VideoImporterSettings = {
	videoFolder: "Assets",
	noteFolder: "",
	templateFilePath: "",
};

export class VideoImporterSettingTab extends PluginSettingTab {
	plugin: VideoImporterPlugin;

	constructor(app: App, plugin: VideoImporterPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Video Folder')
			.setDesc("Folder to save imported videos")
			.addText((text) =>
				text
					.setPlaceholder('Example: Assets')
					.setValue(this.plugin.settings.videoFolder)
					.onChange(async (value) => {
						this.plugin.settings.videoFolder = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Notes Folder')
			.setDesc("Folder to save auto-generated notes for imported videos")
			.addText((text) =>
				text
					.setPlaceholder('Example: Notes')
					.setValue(this.plugin.settings.noteFolder)
					.onChange(async (value) => {
						this.plugin.settings.noteFolder = value;
						await this.plugin.saveSettings();
					}),
			);

		new Setting(containerEl)
			.setName('Custom Template File')
			.setDesc("Path to a custom template file (relative to vault root or absolute path), leave empty to use the default template.")
			.addText((text) =>
				text
					.setPlaceholder('Example: Templates/note_template.md')
					.setValue(this.plugin.settings.templateFilePath)
					.onChange(async (value) => {
						this.plugin.settings.templateFilePath = value;
						await this.plugin.saveSettings();
					}),
			)
			.addButton((button) =>
				button
					.setButtonText("Create template file")
					.setTooltip("Create a template file with the default template content")
					.onClick(async () => {
						await this.createTemplateFile();
					})
			);
	}

	async createTemplateFile(): Promise<void> {
		try {
			if (!this.plugin.settings.templateFilePath.trim()) {
				new Notice("Please specify a template file path first!");
				return;
			}

			const templatePath = normalizePath(this.plugin.settings.templateFilePath);

			const exists = await this.app.vault.adapter.exists(templatePath);
			if (exists) {
				new Notice("Template file already exists!");
				return;
			}

			const lastSlashIndex = templatePath.lastIndexOf("/");
			if (lastSlashIndex > 0) {
				const folderPath = templatePath.substring(0, lastSlashIndex);

				const folderExists = await this.app.vault.adapter.exists(folderPath);

				if (!folderExists) {
					await this.app.vault.createFolder(folderPath);
					new Notice(`Created folder: ${folderPath}`);
				}
			}

			await this.app.vault.adapter.write(templatePath, DEFAULT_TEMPLATE);
			new Notice(`Template file created: ${templatePath}`);


		} catch (error) {
			new Notice(`Failed to create template file: ${error.message}`);
		}
	}
}
