import { App, Modal, Notice } from "obsidian";
import { mount, unmount } from "svelte";

import ImportDialog from "./component/ImportDialog.svelte"

import { VideoImporterSettings } from "./settings";

export class ImportModal extends Modal {
	settings: VideoImporterSettings;
	importDialog: ReturnType<typeof ImportDialog> | null = null;
	states: Record<string, any> = $state({
		logs: []
	});

	constructor(app: App, settings: VideoImporterSettings) {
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

						new Notice(videoUri);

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
}
