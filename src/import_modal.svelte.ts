import { App, Modal, Notice, normalizePath } from "obsidian";
import { mount, unmount } from "svelte";

import ImportDialog from "./component/ImportDialog.svelte"

import { extractYouTubeVideoId, searchYouTube } from "./youtube";
import { DEFAULT_TEMPLATE } from "./default_template";
import type { VideoImporterPluginSettings } from "./settings";

function sanitizeForFrontmatter(value?: string | null): string {
	if (!value) {
		return '""';
	}

	const trimmed = value.trim();

	if (!trimmed) {
		return '""';
	}

	const needsQuoting =
		/[:{}[],&*#?|-<>=!%@`"'\\]/.test(trimmed) ||
		trimmed.startsWith(" ") ||
		trimmed.endsWith(" ") ||
		/^\d/.test(trimmed) ||
		/^(true|false|yes|no|null)$/i.test(trimmed);

	const hasNewLines = /[\r\n]/.test(trimmed);

	if (hasNewLines) {
		const indented = trimmed
			.split("\n")
			.map((line) => "  " + line)
			.join("\n");
		return "|\n" + indented;
	}

	if (needsQuoting) {
		const escaped = trimmed
			.replace(/\\/g, "\\\\")
			.replace(/"/g, '\\"');
		return `"${escaped}"`;
	}

	return trimmed;
}

function sanitizeFilename(filename: string): string {
	return filename
		.replace(/[/\\?%*:|"<>]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

function formatDateForObsidian(dateString: string): string {
	const date = new Date(dateString);
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	const day = String(date.getUTCDate()).padStart(2, "0");

	return `${year}-${month}-${day}`;
}

export class ImportModal extends Modal {
	settings: VideoImporterPluginSettings;
	importDialog: ReturnType<typeof ImportDialog> | null = null;
	states: Record<string, any> = $state({
		logs: []
	});

	constructor(app: App, settings: VideoImporterPluginSettings) {
		super(app);
		this.settings = settings;
	}

	onOpen() {
		let { contentEl } = this;

		this.importDialog = mount(ImportDialog, {
			target: contentEl,
			props: {
				states: this.states,
				onkeypress: async (e: KeyboardEvent, videoUri: string) => {
					if (e.key == "Enter") {
						this.states.logs.length = 0;
						this.states.logs.push([
							"info",
							"importing video...",
						]);

						const videoId = extractYouTubeVideoId(videoUri);
						if (!videoId) {
							new Notice("Invalid YouTube video ID or URL");
							return;
						}

						try {
							const notePath = await this.searchAndImportVideo(videoId);
							await this.app.workspace.openLinkText(notePath, "", true);
						} catch {
							return;
						}

						this.states.logs.push(["success", "Import completed!"]);

						const lastLog = this.states.logs[this.states.logs.length - 1];
						if (lastLog && lastLog[0] === "success") {
							new Notice(lastLog[1]);
						}

						this.close();
					}
				}
			}
		})
	}

	onClose() {
		if (this.importDialog) {
			unmount(this.importDialog);
		}
	}

	async searchAndImportVideo(videoId: string): Promise<string> {
		const video = await searchYouTube(videoId);

		const notePath = await this.createNoteFromVideo(video);

		return notePath;
	}

	private async createNoteFromVideo(video: any): Promise<string> {
		const noteFolder = normalizePath(this.settings.noteFolder);

		let noteFolderPath = this.app.vault.getFolderByPath(noteFolder)!;
		if (!noteFolderPath) {
			noteFolderPath = await this.app.vault.createFolder(noteFolder);
		}

		const noteFilename = sanitizeFilename(`${video.title}.md`);
		const notePath = normalizePath(`${noteFolderPath.path}/${noteFilename}`);

		const noteExists = await this.app.vault.adapter.exists(notePath);
		if (noteExists) {
			this.states.logs.push(["warn", `Note already exists: ${notePath}`]);
			new Notice(`Note already exists: ${noteFilename}. Opening existing note.`);
			return notePath;
		}

		const template = await this.loadTemplate();

		const noteContent = template
			.replace(/{{\s*title\s*}}/g, sanitizeForFrontmatter(video.title))
			.replace(/{{\s*channel_name\s*}}/g, sanitizeForFrontmatter(video.channel_name))
			.replace(/{{\s*date\s*}}/g, formatDateForObsidian(video.date))
			.replace(/{{\s*video_url\s*}}/g, video.video_url)
			.replace(/{{\s*thumbnail_url\s*}}/g, video.thumbnail_url);

		await this.app.vault.adapter.write(notePath, noteContent);

		this.states.logs.push(["info", `Note created: ${notePath}`]);

		return notePath;
	}

	private async loadTemplate(): Promise<string> {
		if (this.settings.templateFilePath && this.settings.templateFilePath.trim()) {
			try {
				const templatePath = normalizePath(this.settings.templateFilePath);

				const exists = await this.app.vault.adapter.exists(templatePath);

				if (exists) {
					const template = await this.app.vault.adapter.read(templatePath);

					this.states.logs.push(["info", `Using custom template: ${templatePath}`]);

					return template;
				} else {
					this.states.logs.push(["warn", `Template file not found: ${templatePath}, using default template`]);
				}
			} catch (error: any) {
				this.states.logs.push(["error", `Failed to read template file: ${error.message}, using default template`]);
			}
		}

		this.states.logs.push(["info", "Using default template"]);
		return this.getDefaultTemplate();
	}

	getDefaultTemplate(): string {
		return DEFAULT_TEMPLATE;
	}
}
