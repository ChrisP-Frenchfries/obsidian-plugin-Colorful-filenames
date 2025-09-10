# Colorful Filenames Plugin for Obsidian

## Overview

The "Colorful Filenames" plugin for Obsidian enhances your file explorer by allowing you to apply distinct colors and styles to different parts of your filenames. By using a customizable separator character, you can visually segment your file names, making it easier to organize and identify files at a glance.

## Features

- **Customizable Separator**: Define a character (e.g., `⟨`, `-`, `_`) to split your filenames into two distinct parts.
- **Independent Styling for Each Part**:
  - **Color**: Choose a unique color for the first and second parts of the filename.
  - **Bold/Italic**: Apply bold or italic formatting to either part.
  - **Font Family**: Specify a custom font family for each part.
  - **Opacity**: Adjust the transparency of each part.
- **Hover Effects**: Configure separate colors and opacities for each filename part when you hover over them in the file explorer.
- **Dynamic Updates**: The plugin automatically detects changes in the file explorer (e.g., new files, renamed files) and applies the coloring in real-time.
- **Renaming Support**: Intelligently handles file renaming by temporarily reverting to plain text during editing and reapplying colors once editing is complete.

## How to Use

1.  **Define a Separator**: In the plugin settings, choose a character that will act as a separator in your filenames. For example, if you choose `⟨` as your separator.
2.  **Name Your Files**: When naming your files, include the chosen separator to divide the name into two parts.
    - Example: `ProjectA⟨Task1.md`
    - The part before `⟨` (`ProjectA`) will be styled as "Part 1".
    - The part after `⟨` (`Task1.md`) will be styled as "Part 2".
3.  **Customize Styles**: Go to the plugin settings to configure the colors, boldness, italics, font families, and opacities for both "Part 1" and "Part 2", including their hover states.

## Settings

The plugin offers a comprehensive settings tab to customize the appearance of your colorful filenames:

### Separator Character

- **Separator Character**: The character used to split the filename into two parts for coloring (e.g., `⟨`).

### First Part Settings

- **First Part Color**: The primary color for the first part of the filename.
- **First Part Bold**: Toggle to make the first part bold.
- **First Part Italic**: Toggle to make the first part italic.
- **First Part Font Family**: Specify a custom font family (e.g., `"Arial"`, `"Courier New"`). Leave empty for the default font.
- **First Part Opacity**: Set the transparency (0.0 to 1.0).
- **First Part Hover Color**: The color for the first part when hovered over.
- **First Part Hover Opacity**: The transparency for the first part when hovered over.

### Second Part Settings

- **Second Part Color**: The primary color for the second part of the filename.
- **Second Part Bold**: Toggle to make the second part bold.
- **Second Part Italic**: Toggle to make the second part italic.
- **Second Part Font Family**: Specify a custom font family (e.g., `"Verdana"`). Leave empty for the default font.
- **Second Part Opacity**: Set the transparency (0.0 to 1.0).
- **Second Part Hover Color**: The color for the second part when hovered over.
- **Second Part Hover Opacity**: The transparency for the second part when hovered over.

## Installation

1.  **Manual Installation**:
    - Download the `colorful-filenames` plugin folder (which contains `main.js`, `manifest.json`, and `styles.css`) from the plugin's release page.
    - Navigate to your Obsidian vault's `.obsidian/plugins/` directory. If the `plugins` folder doesn't exist, create it.
    - Place the entire `colorful-filenames` folder into the `.obsidian/plugins/` directory.
    - Go to `Settings` -> `Community plugins` in Obsidian and enable "Colorful Filenames".
    - Go to `Settings` -> `Colorful Filenames` to customize the plugin.

## Compatibility

This plugin requires Obsidian **v0.15.0** or higher.

## Contributing

Feel free to open issues or submit pull requests on the GitHub repository if you have suggestions or find bugs.

## License

This project is licensed under the MIT License.
