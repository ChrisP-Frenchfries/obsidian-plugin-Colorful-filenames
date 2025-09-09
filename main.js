const obsidian = require('obsidian');

// Debounce utility function
function debounce(func, wait) {
    let timeout;
    return function (...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), wait);
    };
}

const DEFAULT_SETTINGS = {
    separator: '⟨',
    part1Color: '#FFD700', // Golden Yellow
    part2Color: '#FFB6C1', // Light Pink
    part1Bold: true,
    part1Italic: false,
    part1FontFamily: '', // Empty string means default font
    part1Opacity: 1.0,
    part1HoverColor: '#FFD700', // Default to same as non-hover
    part1HoverOpacity: 1.0,

    part2Bold: false, // Default to false for part2
    part2Italic: false,
    part2FontFamily: '',
    part2Opacity: 1.0,
    part2HoverColor: '#FFB6C1', // Default to same as non-hover
    part2HoverOpacity: 1.0,
};

module.exports = class ColorfulFilenamesPlugin extends obsidian.Plugin {
    settings;
    fileExplorerObserver; // Store the observer instance
    debouncedRefreshFileExplorerColors; // Store the debounced function

    async onload() {
        console.log("Colorful Filenames Plugin: Loading...");
        await this.loadSettings();
        this.addSettingTab(new ColorfulFilenamesSettingTab(this.app, this));
        await this.applySettingsCss(); // Apply initial CSS based on settings
        this.setupFileExplorerObserver(); // Setup observer once
    }

    onunload() {
        console.log("Colorful Filenames Plugin: Unloading...");
        if (this.fileExplorerObserver) {
            this.fileExplorerObserver.disconnect();
        }
        // Clean up dynamic style element
        const styleEl = document.getElementById('colorful-filenames-dynamic-style');
        if (styleEl) {
            styleEl.remove();
        }
        // Remove event listeners
        const fileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');
        if (fileExplorer && this._handleFocusChange) {
            fileExplorer.removeEventListener('focusin', this._handleFocusChange, true);
            fileExplorer.removeEventListener('focusout', this._handleFocusChange, true);
        }
    }

    async loadSettings() {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    }

    async saveSettings() {
        await this.saveData(this.settings);
        await this.applySettingsCss(); // Re-apply CSS when settings change
        if (this.debouncedRefreshFileExplorerColors) {
            this.debouncedRefreshFileExplorerColors(); // Trigger a debounced re-scan of the file explorer to update colors
        } else {
            this.refreshFileExplorerColors(); // Fallback if debounced function not yet initialized
        }
    }

    async applySettingsCss() {
        const styleElId = 'colorful-filenames-dynamic-style';
        let styleEl = document.getElementById(styleElId);
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = styleElId;
            document.head.appendChild(styleEl);
        }

        styleEl.textContent = `
            .filename-part1 {
                color: ${this.settings.part1Color};
                ${this.settings.part1Bold ? 'font-weight: bold;' : ''}
                ${this.settings.part1Italic ? 'font-style: italic;' : ''}
                ${this.settings.part1FontFamily ? `font-family: "${this.settings.part1FontFamily}";` : ''}
                opacity: ${this.settings.part1Opacity};
            }
            .filename-part2 {
                color: ${this.settings.part2Color};
                ${this.settings.part2Bold ? 'font-weight: bold;' : ''}
                ${this.settings.part2Italic ? 'font-style: italic;' : ''}
                ${this.settings.part2FontFamily ? `font-family: "${this.settings.part2FontFamily}";` : ''}
                opacity: ${this.settings.part2Opacity};
            }

            /* Hover styles */
            .nav-file-title:hover .filename-part1 {
                color: ${this.settings.part1HoverColor};
                opacity: ${this.settings.part1HoverOpacity};
            }
            .nav-file-title:hover .filename-part2 {
                color: ${this.settings.part2HoverColor};
                opacity: ${this.settings.part2HoverOpacity};
            }
        `;
        console.log("Colorful Filenames Plugin: Dynamic CSS applied.");
    }

    // New method to refresh colors without re-creating observer
    refreshFileExplorerColors() {
        const fileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');
        if (fileExplorer) {
            fileExplorer.querySelectorAll('.nav-file').forEach(fileElement => this.colorizeFilename(fileElement, this.fileExplorerObserver));
        }
    }

    // Handle focus changes to temporarily disconnect/reconnect the observer during renaming
    _handleFocusChange = (event) => {
        const fileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');
        if (!fileExplorer) return;

        const target = event.target;
        const isEditableElement = target.isContentEditable ||
            target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.hasAttribute('contenteditable') ||
            target.hasAttribute('spellcheck');

        // Check if the focused/blurred element is within the file explorer and is editable
        if (fileExplorer.contains(target) && isEditableElement) {
            if (event.type === 'focusin') {
                if (this.fileExplorerObserver) {
                    console.log("Colorful Filenames: Editable element focused in file explorer. Disconnecting observer.");
                    this.fileExplorerObserver.disconnect();
                }
                // When an element becomes editable, revert its content to plain text
                const titleEl = target.closest('.nav-file-title-content');
                if (titleEl && titleEl.children.length > 0 && (titleEl.children[0].classList.contains('filename-part1') || titleEl.children[0].classList.contains('filename-part2'))) {
                    titleEl.innerHTML = titleEl.textContent;
                    titleEl.style.color = ''; // Clear any inline color set by the plugin
                }
            } else if (event.type === 'focusout') {
                // Reconnect after a short delay to allow Obsidian's DOM to settle
                setTimeout(() => {
                    if (this.fileExplorerObserver) {
                        console.log("Colorful Filenames: Editable element blurred in file explorer. Reconnecting observer and refreshing colors.");
                        // Ensure the file explorer is still available before observing
                        const currentFileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');
                        if (currentFileExplorer) {
                            this.fileExplorerObserver.observe(currentFileExplorer, { childList: true, subtree: true, characterData: true, attributes: true });
                        }
                        if (this.debouncedRefreshFileExplorerColors) {
                            this.debouncedRefreshFileExplorerColors(); // Use the debounced version here
                        } else {
                            this.refreshFileExplorerColors(); // Fallback if debounced function not yet initialized
                        }
                    }
                }, 100); // Small delay
            }
        }
    };

    colorizeFilename(fileElement, observer = null) {
        const titleEl = fileElement.querySelector('.nav-file-title-content');
        if (!titleEl) return;

        // If the element is currently being edited, _handleFocusChange should have already reverted it to plain text.
        // We can skip the isContentEditable check here as _handleFocusChange manages the state.

        const currentText = titleEl.textContent;
        if (!currentText) return;

        const separator = this.settings.separator;
        const splitIndex = currentText.indexOf(separator);

        // Temporarily disconnect the observer to prevent self-triggering
        if (observer) {
            observer.disconnect();
        }

        try {
            if (splitIndex !== -1) {
                const part1 = currentText.substring(0, splitIndex);
                const part2 = currentText.substring(splitIndex);

                // Check if the content is already correctly structured with spans and text
                if (titleEl.children.length === 2 &&
                    titleEl.children[0].classList.contains('filename-part1') &&
                    titleEl.children[1].classList.contains('filename-part2') &&
                    titleEl.children[0].textContent === part1 &&
                    titleEl.children[1].textContent === part2) {
                    // Already correctly colored, no need to re-render
                    fileElement.dataset.originalText = currentText; // Keep this updated
                    // Ensure the parent color is set correctly even if not re-rendering
                    titleEl.style.color = this.settings.part2Color;
                    return; // Exit early if already correct
                }

                console.log(`Colorful Filenames: Found separator in "${currentText}". Applying colors.`);
                titleEl.innerHTML = ''; // Clear existing content

                const span1 = document.createElement('span');
                span1.className = 'filename-part1';
                span1.textContent = part1;

                const span2 = document.createElement('span');
                span2.className = 'filename-part2';
                span2.textContent = part2;

                titleEl.appendChild(span1);
                titleEl.appendChild(span2);

                // Set the parent color for the ellipsis to match part2
                titleEl.style.color = this.settings.part2Color;

                fileElement.dataset.originalText = currentText;
            } else {
                // No separator found. If it was previously colored, we need to revert it.
                if (fileElement.dataset.originalText) {
                    console.log(`Colorful Filenames: Reverting "${currentText}" to plain text.`);
                    titleEl.innerHTML = currentText;
                    delete fileElement.dataset.originalText;
                }
                // Set the parent color for the ellipsis to match part1 (since there's only one part)
                titleEl.style.color = this.settings.part1Color;
            }
        } finally {
            // Reconnect the observer after changes are made
            if (observer && this.fileExplorerObserver) { // Ensure this.fileExplorerObserver is still valid
                const fileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');
                if (fileExplorer) {
                    observer.observe(fileExplorer, { childList: true, subtree: true, characterData: true, attributes: true });
                }
            }
        }
    }

    setupFileExplorerObserver() {
        const setup = () => {
            const fileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');

            if (!fileExplorer) {
                console.log("Colorful Filenames: File explorer not found, trying again in 250ms...");
                setTimeout(setup, 250);
                return;
            }
            console.log("Colorful Filenames: File explorer found. Setting up observer.", fileExplorer);

            // Create a debounced version of refreshFileExplorerColors
            this.debouncedRefreshFileExplorerColors = debounce(this.refreshFileExplorerColors.bind(this), 400); // 400ms debounce time

            this.fileExplorerObserver = new MutationObserver((mutationsList) => {
                // Re-query fileExplorer in case it was removed/re-added
                const currentFileExplorer = document.querySelector('.workspace-leaf-content[data-type="file-explorer"] .nav-files-container');
                if (!currentFileExplorer) {
                    console.log("Colorful Filenames: File explorer not found during mutation, skipping.");
                    return;
                }

                // Only trigger the debounced function if actual changes occurred that might affect filenames
                const relevantMutation = mutationsList.some(mutation =>
                    mutation.type === 'childList' ||
                    (mutation.type === 'attributes' && (mutation.attributeName === 'class' || mutation.attributeName === 'style')) ||
                    mutation.type === 'characterData'
                );

                if (relevantMutation) {
                    console.log("Colorful Filenames: Mutation detected in file explorer! Triggering debounced re-scan.");
                    this.debouncedRefreshFileExplorerColors();
                }
            });

            // Observe all types of changes for maximum robustness.
            this.fileExplorerObserver.observe(fileExplorer, { childList: true, subtree: true, characterData: true, attributes: true });
            console.log("Colorful Filenames: Observer is now watching the file explorer with full options.");

            // Add event listeners for focus changes to control the observer
            fileExplorer.addEventListener('focusin', this._handleFocusChange, true);
            fileExplorer.addEventListener('focusout', this._handleFocusChange, true);
            console.log("Colorful Filenames: Added focusin/focusout listeners to file explorer.");

            console.log("Colorful Filenames: Performing initial scan of visible files.");
            fileExplorer.querySelectorAll('.nav-file').forEach(fileElement => this.colorizeFilename(fileElement, this.fileExplorerObserver));
        };

        this.app.workspace.onLayoutReady(() => {
            console.log("Colorful Filenames: Workspace is ready. Starting setup.");
            setup();
        });
    }
}

class ColorfulFilenamesSettingTab extends obsidian.PluginSettingTab {
    plugin;

    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display() {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl('h2', { text: 'Colorful Filenames Settings' });

        // Separator setting
        new obsidian.Setting(containerEl)
            .setName('Separator Character')
            .setDesc('The character used to split the filename into two parts for coloring.')
            .addText(text => text
                .setPlaceholder('e.g., ⟨')
                .setValue(this.plugin.settings.separator)
                .onChange(async (value) => {
                    this.plugin.settings.separator = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Color setting
        new obsidian.Setting(containerEl)
            .setName('First Part Color')
            .setDesc('The color for the first part of the filename.')
            .addColorPicker(color => color
                .setValue(this.plugin.settings.part1Color)
                .onChange(async (value) => {
                    this.plugin.settings.part1Color = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Bold setting
        new obsidian.Setting(containerEl)
            .setName('First Part Bold')
            .setDesc('Make the first part of the filename bold.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.part1Bold)
                .onChange(async (value) => {
                    this.plugin.settings.part1Bold = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Italic setting
        new obsidian.Setting(containerEl)
            .setName('First Part Italic')
            .setDesc('Make the first part of the filename italic.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.part1Italic)
                .onChange(async (value) => {
                    this.plugin.settings.part1Italic = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Font Family setting
        new obsidian.Setting(containerEl)
            .setName('First Part Font Family')
            .setDesc('Specify a font family for the first part of the filename (e.g., "Arial", "Courier New"). Leave empty for default.')
            .addText(text => text
                .setPlaceholder('e.g., "Arial"')
                .setValue(this.plugin.settings.part1FontFamily)
                .onChange(async (value) => {
                    this.plugin.settings.part1FontFamily = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Opacity setting
        new obsidian.Setting(containerEl)
            .setName('First Part Opacity')
            .setDesc('Set the transparency for the first part of the filename (0.0 to 1.0).')
            .addSlider(slider => slider
                .setLimits(0, 1, 0.05)
                .setValue(this.plugin.settings.part1Opacity)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.part1Opacity = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Hover Color setting
        new obsidian.Setting(containerEl)
            .setName('First Part Hover Color')
            .setDesc('The color for the first part of the filename when hovered over.')
            .addColorPicker(color => color
                .setValue(this.plugin.settings.part1HoverColor)
                .onChange(async (value) => {
                    this.plugin.settings.part1HoverColor = value;
                    await this.plugin.saveSettings();
                }));

        // Part 1 Hover Opacity setting
        new obsidian.Setting(containerEl)
            .setName('First Part Hover Opacity')
            .setDesc('Set the transparency for the first part of the filename when hovered over (0.0 to 1.0).')
            .addSlider(slider => slider
                .setLimits(0, 1, 0.05)
                .setValue(this.plugin.settings.part1HoverOpacity)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.part1HoverOpacity = value;
                    await this.plugin.saveSettings();
                }));

        containerEl.createEl('h3', { text: 'Second Part Settings' });

        // Part 2 Color setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Color')
            .setDesc('The color for the second part of the filename.')
            .addColorPicker(color => color
                .setValue(this.plugin.settings.part2Color)
                .onChange(async (value) => {
                    this.plugin.settings.part2Color = value;
                    await this.plugin.saveSettings();
                }));

        // Part 2 Bold setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Bold')
            .setDesc('Make the second part of the filename bold.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.part2Bold)
                .onChange(async (value) => {
                    this.plugin.settings.part2Bold = value;
                    await this.plugin.saveSettings();
                }));

        // Part 2 Italic setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Italic')
            .setDesc('Make the second part of the filename italic.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.part2Italic)
                .onChange(async (value) => {
                    this.plugin.settings.part2Italic = value;
                    await this.plugin.saveSettings();
                }));

        // Part 2 Font Family setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Font Family')
            .setDesc('Specify a font family for the second part of the filename (e.g., "Arial", "Courier New"). Leave empty for default.')
            .addText(text => text
                .setPlaceholder('e.g., "Verdana"')
                .setValue(this.plugin.settings.part2FontFamily)
                .onChange(async (value) => {
                    this.plugin.settings.part2FontFamily = value;
                    await this.plugin.saveSettings();
                }));

        // Part 2 Opacity setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Opacity')
            .setDesc('Set the transparency for the second part of the filename (0.0 to 1.0).')
            .addSlider(slider => slider
                .setLimits(0, 1, 0.05)
                .setValue(this.plugin.settings.part2Opacity)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.part2Opacity = value;
                    await this.plugin.saveSettings();
                }));

        // Part 2 Hover Color setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Hover Color')
            .setDesc('The color for the second part of the filename when hovered over.')
            .addColorPicker(color => color
                .setValue(this.plugin.settings.part2HoverColor)
                .onChange(async (value) => {
                    this.plugin.settings.part2HoverColor = value;
                    await this.plugin.saveSettings();
                }));

        // Part 2 Hover Opacity setting
        new obsidian.Setting(containerEl)
            .setName('Second Part Hover Opacity')
            .setDesc('Set the transparency for the second part of the filename when hovered over (0.0 to 1.0).')
            .addSlider(slider => slider
                .setLimits(0, 1, 0.05)
                .setValue(this.plugin.settings.part2HoverOpacity)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    this.plugin.settings.part2HoverOpacity = value;
                    await this.plugin.saveSettings();
                }));
    }
}
