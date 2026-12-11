"""
Nebula Theme — Settings (Settings tab)
Organized into focused groups for a clearer Settings UI.
"""
from modules import shared, script_callbacks

try:
    import gradio as gr
except Exception:
    gr = None

# Single page under Settings → Extensions → Nebula Theme
SECTION = ("nebula_theme", "Nebula Theme")
SEC_LORA = SECTION
SEC_BRIGHT = SECTION
SEC_COLORS = SECTION
SEC_TYPE = SECTION
SEC_STYLES = SECTION
SEC_PNG = SECTION
SEC_UI = SECTION
SEC_ADV = SECTION


def _slider(default, label, minimum, maximum, step, section, info=None):
    if gr is not None:
        opt = shared.OptionInfo(
            default,
            label,
            gr.Slider,
            {"minimum": minimum, "maximum": maximum, "step": step},
            section=section,
        )
    else:
        opt = shared.OptionInfo(default, label, section=section)
    if info:
        opt = opt.info(info)
    return opt


def _number(default, label, minimum, maximum, step, section, info=None):
    if gr is not None:
        opt = shared.OptionInfo(
            default,
            label,
            gr.Number,
            {"minimum": minimum, "maximum": maximum, "step": step},
            section=section,
        )
    else:
        opt = shared.OptionInfo(default, label, section=section)
    if info:
        opt = opt.info(info)
    return opt


def _check(default, label, section, info=None):
    opt = shared.OptionInfo(default, label, section=section)
    if info:
        opt = opt.info(info)
    return opt


def _color(default, label, section, info=None):
    if gr is not None and hasattr(gr, "ColorPicker"):
        opt = shared.OptionInfo(default, label, gr.ColorPicker, {}, section=section)
    else:
        opt = shared.OptionInfo(default, label, section=section)
    if info:
        opt = opt.info(info)
    return opt


def on_ui_settings():
    # ── LoRA chips ──────────────────────────────────────────────
    shared.opts.add_option(
        "nebula_chips_enabled",
        _check(
            True,
            "Enable LoRA chips under the prompt",
            SEC_LORA,
            "Shows editable strength chips when <lora:name:weight> tags are present.",
        ),
    )
    shared.opts.add_option(
        "nebula_chips_hide_tags",
        _check(
            True,
            "Hide LoRA tags in the prompt field (chips are primary)",
            SEC_LORA,
            "Visible prompt stays clean; tags are kept in memory and applied when generating.",
        ),
    )
    shared.opts.add_option(
        "nebula_chips_step",
        _number(0.1, "LoRA chip strength step", 0.01, 1.0, 0.05, SEC_LORA),
    )
    shared.opts.add_option(
        "nebula_chips_scale",
        _slider(
            100,
            "LoRA chips size scale (%)",
            50,
            200,
            5,
            SEC_LORA,
            "Scales chip text and controls together. Border thickness stays the same.",
        ),
    )
    shared.opts.add_option(
        "nebula_chips_offset_y",
        _number(
            0,
            "LoRA chips vertical offset (pixels)",
            -300,
            300,
            1,
            SEC_LORA,
            "Negative moves chips up; positive moves them down.",
        ),
    )
    shared.opts.add_option(
        "nebula_color_chip_text",
        _color("#22d3ee", "LoRA chip name text color", SEC_LORA),
    )

    # ── Brightness ──────────────────────────────────────────────
    shared.opts.add_option(
        "nebula_ui_brightness",
        _slider(
            50,
            "Nebula UI Brightness",
            0,
            100,
            1,
            SEC_BRIGHT,
            "0 = dim, 50 = default, 100 = bright. Add nebula_ui_brightness to Quicksettings for a top-bar control.",
        ),
    )
    shared.opts.add_option(
        "nebula_ui_dynamic_brightness",
        _slider(
            50,
            "Nebula UI Dynamic Brightness",
            0,
            100,
            1,
            SEC_BRIGHT,
            "Non-linear brightness for UI chrome. Add nebula_ui_dynamic_brightness to Quicksettings for a top-bar control.",
        ),
    )
    shared.opts.add_option(
        "nebula_img_brightness",
        _slider(
            50,
            "Nebula Image Brightness",
            0,
            100,
            1,
            SEC_BRIGHT,
            "Brightness of generated/preview images only (0–100, default 50). "
            "Add nebula_img_brightness to Quicksettings for a top-bar control.",
        ),
    )
    shared.opts.add_option(
        "nebula_img_brightness_slider_enabled",
        _check(
            True,
            "Show gallery image-brightness slider under the gallery",
            SEC_BRIGHT,
            "Hover strip under the gallery with moon/sun icons. Independent of the quicksetting value.",
        ),
    )
    shared.opts.add_option(
        "nebula_img_brightness_offset_y",
        _number(
            -10,
            "Gallery image-brightness slider vertical offset (pixels)",
            -500,
            500,
            1,
            SEC_BRIGHT,
            "Negative moves the strip up; positive moves it down.",
        ),
    )

    # ── Colors (primary accents) ────────────────────────────────
    shared.opts.add_option("nebula_color_generate", _color("#167e92", "Generate button color", SEC_COLORS))
    shared.opts.add_option(
        "nebula_color_generate_hover",
        _color("#1a9bb0", "Generate button hover color", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_generate_glow",
        _color("#22d3ee", "Generate hover glow color", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_slider_thumb",
        _color("#7dd3e8", "Slider thumb (dot) color", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_slider_track",
        _color("#2a2a38", "Slider track color", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_tab_selected",
        _color("#22d3ee", "Selected tab accent", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_progress",
        _color("#0891b2", "Progress bar color (start)", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_progress_end",
        _color("#22d3ee", "Progress bar color (end)", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_dropdown_hover",
        _color("#1a3a44", "Dropdown item hover background", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_dropdown_selected",
        _color("#0e4a5c", "Dropdown item selected background", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_color_dropdown_selected_text",
        _color("#22d3ee", "Dropdown item selected text", SEC_COLORS),
    )
    shared.opts.add_option(
        "nebula_colors_restore_defaults",
        _check(
            False,
            "Restore default accent colors on next apply (toggle on, save, then off)",
            SEC_COLORS,
        ),
    )

    # ── Typography ──────────────────────────────────────────────
    shared.opts.add_option(
        "nebula_font_prompt",
        _slider(
            0,
            "Prompt field font size (px)",
            0,
            28,
            1,
            SEC_TYPE,
            "0 = leave theme default (including Creator's finishing touch). "
            "Any value above 0 overrides prompt field font size on txt2img and img2img (positive and negative).",
        ),
    )
    shared.opts.add_option(
        "nebula_font_size_sampler_dd",
        _slider(
            0,
            "Sampler / Scheduler dropdown font size (px)",
            0,
            28,
            1,
            SEC_TYPE,
            "0 = leave theme default. Any value above 0 sets the closed Sampler and Scheduler "
            "dropdown value size (not the open list items), and overrides Creator's finishing touch. "
            "Minimum is 0 (not negative).",
        ),
    )
    shared.opts.add_option(
        "nebula_font_styles_chip",
        _slider(
            0,
            "Styles chip font size (px)",
            0,
            28,
            1,
            SEC_TYPE,
            "0 = leave theme default. Any value above 0 sets style chip text size on txt2img and img2img.",
        ),
    )
    shared.opts.add_option(
        "nebula_font_styles_dropdown_list",
        _slider(
            0,
            "Styles open dropdown list font size (px)",
            0,
            28,
            1,
            SEC_TYPE,
            "0 = leave theme default. Font size for items in the open Styles dropdown list "
            "(txt2img and img2img), not the closed bar.",
        ),
    )
    shared.opts.add_option(
        "nebula_prompt_min_height",
        _slider(
            0,
            "Positive prompt min height (px)",
            0,
            600,
            10,
            SEC_TYPE,
            "0 = leave theme default. Minimum height for txt2img and img2img positive prompt boxes.",
        ),
    )
    shared.opts.add_option(
        "nebula_sampler_text_margin_y",
        _slider(
            0,
            "Sampler / Scheduler text vertical margin (px)",
            -12,
            12,
            1,
            SEC_TYPE,
            "Top and bottom margin for the text inside Sampler and Scheduler dropdown inputs "
            "(txt2img and img2img). 0 = theme default.",
        ),
    )

    # ── Styles chips look ───────────────────────────────────────
    shared.opts.add_option(
        "nebula_styles_chip_stylize",
        _check(
            False,
            "Stylize Styles chips (PNG Info look)",
            SEC_STYLES,
            "When enabled, txt2img/img2img Styles chips match the PNG Info style-chip look. "
            "When disabled, Styles chips keep the normal Gradio token look.",
        ),
    )
    shared.opts.add_option(
        "nebula_styles_chip_color_text",
        _color(
            "#22d3ee",
            "Styles chip text color",
            SEC_STYLES,
            "Used for stylized Styles chips and PNG Info style chips.",
        ),
    )
    shared.opts.add_option(
        "nebula_styles_chip_color_border",
        _color(
            "#5eead4",
            "Styles chip border color",
            SEC_STYLES,
            "Used for stylized Styles chips and PNG Info style chips.",
        ),
    )
    shared.opts.add_option(
        "nebula_styles_chip_color_bg",
        _color(
            "#0e3a44",
            "Styles chip background color",
            SEC_STYLES,
            "Used for stylized Styles chips and PNG Info style chips.",
        ),
    )

    # ── PNG Info ────────────────────────────────────────────────
    shared.opts.add_option(
        "nebula_pnginfo_cards",
        _check(
            True,
            "PNG Info card stack styling",
            SEC_PNG,
            "Show generation parameters as Nebula cards on the PNG Info tab.",
        ),
    )
    shared.opts.add_option(
        "nebula_pnginfo_comfy",
        _check(
            True,
            "Convert ComfyUI PNG metadata to Forge format",
            SEC_PNG,
            "When enabled, ComfyUI workflow metadata in PNG Info is mapped to Forge-compatible "
            "parameters for display and Send buttons. Unknown samplers/schedulers are omitted; "
            "hires-upscaler data is ignored.",
        ),
    )
    shared.opts.add_option(
        "nebula_pnginfo_accent_bar",
        _check(
            False,
            "PNG Info card left accent bar",
            SEC_PNG,
            "Show the colored bar on the left edge of PNG Info cards.",
        ),
    )
    shared.opts.add_option(
        "nebula_pnginfo_accent",
        _color(
            "#22d3ee",
            "PNG Info card left accent bar color",
            SEC_PNG,
            "Color of the vertical strip on the left edge of PNG Info cards.",
        ),
    )
    shared.opts.add_option(
        "nebula_pnginfo_title_color",
        _color(
            "#22d3ee",
            "PNG Info card title text color",
            SEC_PNG,
            "Color of section titles (Prompt, LoRAs, etc.) on PNG Info cards.",
        ),
    )
    shared.opts.add_option(
        "nebula_pnginfo_preview_size",
        _check(
            True,
            "Increase PNG Info preview size",
            SEC_PNG,
            "Makes the PNG Info image preview taller (about 75vh).",
        ),
    )

    # ── Interface ───────────────────────────────────────────────
    shared.opts.add_option(
        "nebula_forge_toolbar_scale",
        _slider(
            100,
            "Forge Toolbar scale (%)",
            50,
            250,
            5,
            SEC_UI,
            "Scales the Forge image toolbar from its top-left corner over the image area "
            "(txt2img and img2img / sketch / inpaint). 100 = default size.",
        ),
    )
    shared.opts.add_option(
        "nebula_reload_screen",
        _check(
            True,
            "Custom Nebula Reload UI screen",
            SEC_UI,
            "Cinematic particle nebula / black-hole screen for Reload UI and Apply and Restart UI.",
        ),
    )
    shared.opts.add_option(
        "nebula_fullscreen_viewer_auto",
        _check(
            False,
            "Fullscreen Viewer Auto",
            SEC_UI,
            "When opening a generated image in the lightbox, request true browser fullscreen "
            "if the browser is not already fullscreen. Exiting the viewer restores the prior state.",
        ),
    )
    shared.opts.add_option(
        "nebula_minimalist_fullscreen",
        _check(
            True,
            "Minimalist Fullscreen Image Viewer",
            SEC_UI,
            "Hides lightbox chrome (save/zoom/live preview, etc.). Custom CSS still overrides this when enabled.",
        ),
    )
    shared.opts.add_option(
        "nebula_style_other_settings",
        _check(
            True,
            "Style other Settings pages like Nebula Theme",
            SEC_UI,
            "Applies Nebula card chrome and screen-centering to all Forge Settings pages. "
            "Does not change the Nebula Theme page itself (always styled). "
            "Does not reorder options on any page.",
        ),
    )
    shared.opts.add_option(
        "nebula_style_extensions",
        _check(
            True,
            "Style Extensions tab like Nebula Theme",
            SEC_UI,
            "Applies Nebula card chrome and screen-centering to the Extensions tab and its sub-tabs "
            "(Installed, Available, etc.). Does not reorder extension lists or controls.",
        ),
    )
    shared.opts.add_option(
        "nebula_hide_footer",
        _check(False, "Hide Forge footer", SEC_UI, "Hides the page footer (#footer)."),
    )

    if gr is not None:
        shared.opts.add_option(
            "nebula_checkpoint_refresh_icon",
            shared.OptionInfo(
                "🔄",
                "Checkpoint refresh button icon",
                gr.Dropdown,
                {
                    "choices": ["🔄", "🔃", "↻", "↺", "⟳", "⟲"],
                    "allow_custom_value": False,
                },
                section=SEC_UI,
            ).info(
                "Icon shown on #forge_refresh_checkpoint. "
                "Color applies best to ↻ ↺ ⟳ ⟲ (emoji 🔄 🔃 may ignore color). "
                "Apply settings after changing if the icon does not update immediately."
            ),
        )
        shared.opts.add_option(
            "nebula_checkpoint_refresh_icon_size",
            shared.OptionInfo(
                0,
                "Checkpoint refresh icon size (px)",
                gr.Slider,
                {"minimum": 0, "maximum": 20, "step": 1},
                section=SEC_UI,
            ).info("0 = theme default size (16px). Max 20. Grows up and to the right."),
        )
        if hasattr(gr, "ColorPicker"):
            shared.opts.add_option(
                "nebula_checkpoint_refresh_icon_color",
                shared.OptionInfo(
                    "#22d3ee",
                    "Checkpoint refresh icon color",
                    gr.ColorPicker,
                    {},
                    section=SEC_UI,
                ).info("Most effective on ↻ ↺ ⟳ ⟲."),
            )
        else:
            shared.opts.add_option(
                "nebula_checkpoint_refresh_icon_color",
                shared.OptionInfo("#22d3ee", "Checkpoint refresh icon color", section=SEC_UI),
            )
    else:
        shared.opts.add_option(
            "nebula_checkpoint_refresh_icon",
            shared.OptionInfo("🔄", "Checkpoint refresh button icon", section=SEC_UI),
        )
        shared.opts.add_option(
            "nebula_checkpoint_refresh_icon_size",
            shared.OptionInfo(16, "Checkpoint refresh icon size (px)", section=SEC_UI),
        )
        shared.opts.add_option(
            "nebula_checkpoint_refresh_icon_color",
            shared.OptionInfo("#22d3ee", "Checkpoint refresh icon color", section=SEC_UI),
        )

    shared.opts.add_option(
        "nebula_hide_diffusion_low_bits",
        _check(
            False,
            "Hide Diffusion in Low Bits (quicksettings)",
            SEC_UI,
            "Hides the Diffusion in Low Bits control in the quicksettings bar when enabled.",
        ),
    )
    shared.opts.add_option(
        "nebula_hide_styles_tools_buttons",
        _check(
            False,
            "Hide Styles edit and prompt tools buttons",
            SEC_UI,
            "Hides #txt2img_styles_edit_button, #txt2img_tools, #img2img_styles_edit_button, and #img2img_tools.",
        ),
    )
    shared.opts.add_option(
        "nebula_hide_image_buttons",
        _check(
            False,
            "Hide image action buttons row",
            SEC_UI,
            "Hides #image_buttons_txt2img and #image_buttons_img2img.",
        ),
    )
    shared.opts.add_option(
        "nebula_minimalist_gen_info",
        _check(
            False,
            "Minimalist Generation Info",
            SEC_UI,
            "Enlarges time/VRAM log text and hides the generation info blocks "
            "(#html_info_txt2img / #html_info_img2img).",
        ),
    )
    shared.opts.add_option(
        "nebula_creators_touch",
        _check(
            False,
            "The Creator's finishing touch (extra minimalism)",
            SEC_UI,
            "Optional extra minimalism (hides some chrome, scales some text). "
            "Custom CSS still overrides this when enabled.",
        ),
    )


    shared.opts.add_option(
        "nebula_welcome_screen",
        _check(
            True,
            "Welcome screen (first launch)",
            SEC_UI,
            "Shows the Nebula welcome animation on the first launch of this extension. "
            "After that it stays off unless 'Welcome screen every launch' is enabled.",
        ),
    )
    shared.opts.add_option(
        "nebula_welcome_every_launch",
        _check(
            False,
            "Welcome screen every launch",
            SEC_UI,
            "When enabled, the Nebula welcome animation plays on every UI load.",
        ),
    )
    shared.opts.add_option(
        "nebula_grid_gallery",
        _check(
            True,
            "Grid gallery browser",
            SEC_UI,
            "Grid viewer for the current gallery batch (batch size 2+). The control appears only when "
            "multiple images are in the gallery; a single image never shows it.",
        ),
    )
    shared.opts.add_option(
        "nebula_grid_gallery_accent",
        _color(
            "#22d3ee",
            "Grid gallery accent color (hover)",
            SEC_UI,
            "Hover accent for the grid toggle, image cell borders, and the Single button.",
        ),
    )
    shared.opts.add_option(
        "nebula_grid_gallery_fill",
        _check(
            True,
            "Grid gallery: fit previews to fill cells",
            SEC_UI,
            "Fill each grid cell (object-fit: cover, may crop edges). Off = fit inside cell without cropping (contain).",
        ),
    )
    shared.opts.add_option(
        "nebula_grid_gallery_fit_all",
        _check(
            True,
            "Grid gallery: scale grid to fit gallery",
            SEC_UI,
            "Sizes each preview cell so the full batch fills the gallery area (cells grow/shrink together; no scrolling).",
        ),
    )
    shared.opts.add_option(
        "nebula_hide_bg_gradient",
        _check(
            False,
            "Hide primary background gradient",
            SEC_UI,
            "Hides the soft cyan/indigo radial gradient on the main Forge background "
            "(flat #0c0c12 fill remains).",
        ),
    )
    shared.opts.add_option(
        "nebula_restore_all_defaults",
        _check(
            False,
            "Restore all Nebula Theme settings to defaults",
            SEC_ADV,
            "When enabled, the next Apply settings restores every Nebula Theme option to its base default, "
            "then turns this checkbox off. Or use the Restore Defaults button on the Nebula Theme settings page.",
        ),
    )

    # ── Advanced ────────────────────────────────────────────────
    shared.opts.add_option(
        "nebula_custom_css_enabled",
        _check(
            False,
            "Enable custom CSS",
            SEC_ADV,
            "When enabled, Custom CSS is injected after the theme (Apply settings to refresh).",
        ),
    )
    if gr is not None:
        shared.opts.add_option(
            "nebula_custom_css",
            shared.OptionInfo(
                "",
                "Custom CSS",
                gr.Textbox,
                {"lines": 14, "max_lines": 60},
                section=SEC_ADV,
            ),
        )
    else:
        shared.opts.add_option(
            "nebula_custom_css",
            shared.OptionInfo("", "Custom CSS", section=SEC_ADV),
        )


script_callbacks.on_ui_settings(on_ui_settings)
