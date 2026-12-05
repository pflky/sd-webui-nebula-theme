<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/072d6c25-f82f-4ec9-bc20-70e7a5f04b0f" />





# Nebula Theme for Forge Neo

A dark, cyan-accented UI theme and quality-of-life extension for **Stable Diffusion WebUI Forge Neo**.

Nebula restyles the interface, adds LoRA chips under the prompt, optional minimal fullscreen viewing, brightness controls, and a settings panel for accents and custom CSS.

---

## Features

### Visual theme
- Deep-space dark surfaces with cyan accents
- Polished buttons, dropdowns, sliders, tabs, and progress bar
- Interrupt / Skip styled to join cleanly while generating
- Context menu and gallery chrome tuned for a cleaner look
- Optional baked layout polish (sampler/scheduler text, progress alignment, etc.)

### LoRA chips
- `<lora:name:weight>` tags appear as **chips under the prompt**
- Strength via **up / down** or by typing (including **negative** weights)
- Configurable step size (default **0.1**)
- Optional **hide tags in the prompt field** (chips stay primary; tags are still applied on generate)
- Chip **text color**, **size scale (%)**, and **vertical offset** are configurable

### Brightness controls
| Control | What it does |
|--------|----------------|
| **Nebula UI Brightness** | Linear brightness for UI chrome (not gallery images) |
| **Nebula UI Dynamic Brightness** | Non-linear: darker elements dim less; brighter elements brighten less (and the reverse when raising brightness) |
| **Nebula Image Brightness** | Preview-only brightness for generated / img2img / PNG Info / fullscreen images |

Optional under-gallery image brightness strip (☾ / ☀), with enable toggle and vertical offset.

### Fullscreen & minimalism
- **Minimalist Fullscreen Image Viewer** (on by default) — hides lightbox chrome for a cleaner viewer
- **The Creator's finishing touch** (off by default) — extra minimalism (hides some controls, scales some text, larger Forge toolbar)

### Settings → Nebula Theme

<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/bff258a9-b5c4-4408-b7fc-0d562f1250eb" />

- Enable / configure LoRA chips
- Accent colors (Generate, hover, glow, slider thumb/track, selected tab, chip text, progress bar, dropdown hover/selected)
- Color pickers where supported (glow hex is converted to `rgba` for shadows)
- Restore-default accents toggle
- **Custom CSS** (multi-line) with enable switch

**CSS cascade (later wins):**  
theme styles → Minimalist Fullscreen → Creator's touch → **Enable Custom CSS**

### Quicksettings
Add any of these keys under **Settings → User interface → Quicksettings list**:

- `nebula_ui_brightness`
- `nebula_ui_dynamic_brightness`
- `nebula_img_brightness`

---

## Requirements

- [Forge Neo](https://github.com) (or a Forge build that loads extension `style.css` + `javascript/` + `scripts/` the same way)
- No extra Python packages beyond the WebUI environment

---

## Installation

1. **Close** the WebUI if it is running.
2. Disable or remove **other theme extensions** to avoid CSS fights.
3. Copy the `sd-webui-nebula-theme` folder into your WebUI `extensions` directory:

   ```text
   <forge-neo>/extensions/sd-webui-nebula-theme/
   ```

   Typical layout:

   ```text
   sd-webui-nebula-theme/
   ├── README.md
   ├── style.css
   ├── assets/
   ├── javascript/
   └── scripts/
       └── nebula_settings.py
   ```

4. Start Forge Neo.
5. Hard-refresh the browser: **Ctrl+F5** (or Ctrl+Shift+R).
6. Open **Settings → Nebula Theme** and click **Apply settings** after changes.

### Optional: Quicksettings

**Settings → User interface → Quicksettings list** — add:

```text
nebula_ui_brightness, nebula_ui_dynamic_brightness, nebula_img_brightness
```

(plus any other options you already use), then apply and reload.

---

## Usage notes

### LoRA chips
- Add LoRAs from Extra Networks (or type tags) as usual; chips appear under the positive prompt.
- With **Hide LoRA tags** enabled, the textarea stays clean; tags are re-injected when you hit Generate.

### Image brightness
- Affects **display only** (CSS `filter`), not saved files.
- Covers txt2img/img2img galleries, img2img inputs, PNG Info, extras, and fullscreen/lightbox when possible.

### Custom CSS
1. Enable **Enable custom CSS**
2. Paste rules into **Custom CSS**
3. **Apply settings**

Custom CSS is injected last so it can override Minimalist Fullscreen and Creator’s touch.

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
| `javascript/nebula_lora_chips.js` | LoRA chip UI + prompt sync |
| `javascript/nebula_settings_apply.js` | Accents, optional feature CSS, custom CSS |
| `javascript/nebula_image_brightness.js` | Image / gallery brightness |
| `javascript/nebula_dynamic_brightness.js` | Dynamic UI brightness |
| `javascript/nebula_gallery_hide.js` | Hide gallery Download / Clear controls |
| `javascript/favicon.js` | Favicon helper |
| `javascript/prompt-bracket-checker.js` | Prompt bracket helper |

---

## Note

If you experience any bugs, check back later and it will probably be fixed.

---

## Credits

Built with Grok as a Forge Neo–oriented theme extension with iterative UI polish (dropdown structure, generate/interrupt behavior, LoRA chips, and settings-driven accents).

---

## License

Use and modify freely with your WebUI install. If you redistribute, keeping this README and crediting the theme name is appreciated but not required.

---

## Recommended Extensions to pair with this theme

https://github.com/gutris1/sd-simple-dimension-preset

https://github.com/Panchovix/sd_forge_neo_extra_samplers

