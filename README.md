<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/072d6c25-f82f-4ec9-bc20-70e7a5f04b0f" />

# Nebula Theme for Forge Neo

A dark, cyan-accented UI theme and quality-of-life extension.

---

## Overview

Nebula restyles the interface, adds a new visual LoRA handling system, a minimalist fullscreen viewer, advanced UI brightness controls, adjustable accent colors, a plethora of optional toggleable customization features, a new PNG Info system, and more.

---

## Features

### Visual theme
- Deep-space dark surfaces with cyan accents
- Polished buttons, dropdowns, sliders, tabs, progress bar, context menu, and gallery
- Optional layout features

### LoRA chips
- `<lora:name:weight>` tags appear as **chips under the prompt**
- Strength via **up / down**
- Configurable step size (default **0.1**)
- Optional **hide LoRA tags in the prompt field** (chips stay primary; tags are still applied on generate)
- Chip **text color**, **size scale (%)**, and **vertical position** are configurable

<img width="374" height="55" alt="image" src="https://github.com/user-attachments/assets/300f3e7a-897a-4680-bbf9-086ae3159c61" />

### Brightness controls
| Control | What it does |
|--------|----------------|
| **Nebula UI Brightness** | Linear brightness for UI chrome |
| **Nebula Image Brightness** | Preview-only brightness adjustment for generated / img2img / PNG Info |
| **Nebula UI Dynamic Brightness** | Non-linear: darker elements dim less; brighter elements brighten less |


<img width="816" height="74" alt="image" src="https://github.com/user-attachments/assets/6f32a4fc-b739-4ea4-8253-fa976c50b74e" />

Under-gallery mouseover dynamic image brightness strip (☾ / ☀), with toggle and vertical position settings.

<img width="1209" height="32" alt="image" src="https://github.com/user-attachments/assets/9b3cf7d8-402b-440b-9561-8cc2f3c94619" />

### Fullscreen & minimalism
- **Minimalist Fullscreen Image Viewer** (on by default) — hides lightbox buttons and puts the generated image on a black background for a cleaner view
- **The Creator's finishing touch** (off by default) — extra minimalism (hides some controls, scales some text, larger Forge toolbar)

---

### Settings → Nebula Theme

<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/cbec033b-b1df-477a-aef3-08794e244def" />

---

- Configure LoRA chips
- Customizable UI accent colors and font sizes
- ComfyUI to Forge PNG Info metadata handling (with some limitations)
- New custom UI Reload animation
- Toggles for customizing various UI elements in Forge
- Custom CSS injection (multi-line)
- And more

---

### PNG Info layout

<img width="2532" height="1179" alt="image" src="https://github.com/user-attachments/assets/bb2ed96b-f7d9-475e-a24c-cc3cda3c70e8" />

- Customizable accent options
- "Send to" buttons kept above generation parameters so they never move
- Large image preview size (toggleable)
- New PNG Info layout is toggleable (disabling restores default Forge layout)

<img width="1230" height="87" alt="image" src="https://github.com/user-attachments/assets/c091ade7-0a82-4889-a410-028dee5cf277" />

- PNG Info Styles display card

Styles are treated as their own card and no longer shown as part of the prompt (unless the style is not present in styles.csv), allowing the user to get a clean visual separation between base prompt and styles used. 

---

### Custom gallery browser

<img width="1220" height="1163" alt="image" src="https://github.com/user-attachments/assets/65a53680-eac6-46ba-aa8f-81c9cd0b5dab" />

- Completely replaces Forge's stock gallery browser
- - For **batch size 2+** in txt2img / img2img galleries
- Multiple customization options in Settings → Nebula Theme
- Options:
  - **Fit previews to fill cells**
  - **Scale grid to fit gallery** (cell size fills the gallery area)
  - **Accent color** for hover on the toggle, cells, and toolbar

New gallery browser button appears in the top right corner of the gallery when multiple images are generated:

<img width="50" height="50" alt="image" src="https://github.com/user-attachments/assets/77ba485b-d626-44bc-bb8b-7b97e98babc8" />

---

### Quicksettings
Add any of these keys under **Settings → User interface → Quicksettings list**:

- `nebula_ui_brightness`
- `nebula_ui_dynamic_brightness`
- `nebula_img_brightness`

---

## Requirements

- [Forge Neo](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo)

---

## Installation

1. **Close** the WebUI if it is running
2. Disable or remove **other theme extensions** to avoid conflicts
3. Copy the `sd-webui-nebula-theme` folder into your WebUI `extensions` directory:

   ```text
   <forge-neo>/extensions/sd-webui-nebula-theme/
   ```

4. Start Forge Neo


Alternative installation method:

1. Navigate to Forge Extensions tab → Install from URL
2. Copy and paste Nebula Theme Github repository link into the GitHub Repository URL field
3. Click Install

---

## Usage notes

### LoRA chips
- Add LoRAs from Extra Networks as usual; chips appear under the selected prompt field (supports negative prompt chips too)
- With **Hide LoRA tags** enabled, the prompt field stays clean

### Custom CSS
1. Enable **Custom CSS**
2. Paste code into **Custom CSS**
3. **Apply settings**
4. **Reload UI**

---

## Troubleshooting

| Issue | What to try |
|--------|-------------|
| Theme doesn’t load | Confirm the folder is under `extensions/`, restart WebUI, Ctrl+F5. Disable other themes. |
| Settings missing | Ensure `scripts/nebula_settings.py` is present; fully restart the WebUI (not only browser refresh). |
| Colors / custom CSS not applying | Click **Apply settings** in the Settings tab after edits. |
| LoRA chips missing | Check **Enable LoRA chips** in Nebula Theme settings; confirm tags use `<lora:name:weight>`. |
| Layout looks broken | Temporarily disable **Creator's finishing touch** and clear **Custom CSS**. |

---

## File overview

| Path | Role |
|------|------|
| `style.css` | Main theme + baked layout polish |
| `scripts/nebula_settings.py` | Settings / Quicksettings registration |
| `scripts/nebula_lora_bridge.py` | LoRA prompt bridge helpers |
| `scripts/nebula_styles_bridge.py` | Styles bridge helpers |
| `javascript/nebula_lora_chips.js` | LoRA chip UI + prompt sync |
| `javascript/nebula_settings_apply.js` | Accents, feature CSS, custom CSS, settings cards |
| `javascript/nebula_image_brightness.js` | Image / gallery brightness |
| `javascript/nebula_dynamic_brightness.js` | Dynamic UI brightness |
| `javascript/nebula_grid_gallery.js` | Batch grid gallery browser |
| `javascript/nebula_pnginfo.js` | PNG Info cards + Comfy handling |
| `javascript/nebula_welcome_screen.js` | Welcome animation |
| `javascript/nebula_reload_screen.js` | Reload UI animation lifecycle |
| `javascript/nebula_fullscreen_viewer.js` | Fullscreen Viewer Auto |
| `javascript/nebula_forge_toolbar.js` | Forge toolbar scale / theme |
| `javascript/nebula_gallery_hide.js` | Hide gallery Download / Clear controls |
| `javascript/favicon.js` | Favicon helper |
| `javascript/prompt-bracket-checker.js` | Prompt bracket helper |

---

## Note

If you experience any bugs, check back later and it will probably be fixed.

---

## Credits

Coded with Grok. Guided by human creativity. 

---

## License

Use and modify freely with your WebUI install. If you redistribute, keeping this README and crediting the theme name is appreciated but not required.

---

## Recommended Extensions to pair with this theme

https://github.com/gutris1/sd-simple-dimension-preset

https://github.com/Panchovix/sd_forge_neo_extra_samplers

https://github.com/butaixianran/Stable-Diffusion-Webui-Civitai-Helper

https://github.com/pflky/BBox-Studio

