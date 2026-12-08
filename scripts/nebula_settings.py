"""
Nebula Theme — Settings (Settings tab → Nebula Theme)
"""
from modules import shared, script_callbacks

try:
    import gradio as gr
except Exception:
    gr = None

SECTION = ("nebula_theme", "Nebula Theme")


def on_ui_settings():
    shared.opts.add_option(
        "nebula_chips_enabled",
        shared.OptionInfo(True, "Enable LoRA chips under the prompt", section=SECTION).info(
            "Shows editable strength chips when <lora:name:weight> tags are present."
        ),
    )
    shared.opts.add_option(
        "nebula_chips_hide_tags",
        shared.OptionInfo(
            True,
            "Hide LoRA tags in the prompt field (chips are primary)",
            section=SECTION,
        ).info("Visible prompt stays clean; tags are kept in memory and applied when generating."),
    )
    if gr is not None:
        shared.opts.add_option(
            "nebula_chips_step",
            shared.OptionInfo(
                0.1,
                "LoRA chip strength step",
                gr.Number,
                {"minimum": 0.01, "maximum": 1.0, "step": 0.05},
                section=SECTION,
            ),
        )
        shared.opts.add_option(
            "nebula_chips_scale",
            shared.OptionInfo(
                100,
                "LoRA chips size scale (%)",
                gr.Slider,
                {"minimum": 50, "maximum": 200, "step": 5},
                section=SECTION,
            ).info("Scales chip text and controls together. Border thickness stays the same."),
        )
        shared.opts.add_option(
            "nebula_chips_offset_y",
            shared.OptionInfo(
                0,
                "LoRA chips vertical offset (pixels)",
                gr.Number,
                {"minimum": -300, "maximum": 300, "step": 1},
                section=SECTION,
            ).info("Negative moves chips up; positive moves them down."),
        )
        shared.opts.add_option(
            "nebula_ui_brightness",
            shared.OptionInfo(
                50,
                "Nebula UI Brightness",
                gr.Slider,
                {"minimum": 0, "maximum": 100, "step": 1},
                section=SECTION,
            ).info(
                "0 = dim, 50 = default, 100 = bright. Add nebula_ui_brightness to Quicksettings for a top-bar control."
            ),
        )
        shared.opts.add_option(
            "nebula_ui_dynamic_brightness",
            shared.OptionInfo(
                50,
                "Nebula UI Dynamic Brightness",
                gr.Slider,
                {"minimum": 0, "maximum": 100, "step": 1},
                section=SECTION,
            ).info(
                "Non-linear UI brightness: darker elements dim less; brighter elements brighten less. "
                "Add nebula_ui_dynamic_brightness to Quicksettings for a top-bar control."
            ),
        )
        shared.opts.add_option(
            "nebula_img_brightness",
            shared.OptionInfo(
                50,
                "Nebula Image Brightness",
                gr.Slider,
                {"minimum": 0, "maximum": 100, "step": 1},
                section=SECTION,
            ).info(
                "Brightness of generated/preview images only (0–100, default 50). "
                "Add nebula_img_brightness to Quicksettings for a top-bar control."
            ),
        )
        shared.opts.add_option(
            "nebula_img_brightness_slider_enabled",
            shared.OptionInfo(
                True,
                "Show gallery image-brightness slider under the gallery",
                section=SECTION,
            ).info("Hover strip under the gallery with moon/sun icons. Independent of the quicksetting value."),
        )
        shared.opts.add_option(
            "nebula_img_brightness_offset_y",
            shared.OptionInfo(
                -10,
                "Gallery image-brightness slider vertical offset (pixels)",
                gr.Number,
                {"minimum": -500, "maximum": 500, "step": 1},
                section=SECTION,
            ).info("Negative moves the strip up; positive moves it down."),
        )
    else:
        shared.opts.add_option("nebula_chips_step", shared.OptionInfo(0.1, "LoRA chip strength step", section=SECTION))
        shared.opts.add_option("nebula_chips_scale", shared.OptionInfo(100, "LoRA chips size scale (%)", section=SECTION))
        shared.opts.add_option("nebula_chips_offset_y", shared.OptionInfo(0, "LoRA chips vertical offset (pixels)", section=SECTION))
        shared.opts.add_option("nebula_ui_brightness", shared.OptionInfo(50, "Nebula UI Brightness", section=SECTION))
        shared.opts.add_option("nebula_ui_dynamic_brightness", shared.OptionInfo(50, "Nebula UI Dynamic Brightness", section=SECTION))
        shared.opts.add_option("nebula_img_brightness", shared.OptionInfo(50, "Nebula Image Brightness", section=SECTION))
        shared.opts.add_option(
            "nebula_img_brightness_slider_enabled",
            shared.OptionInfo(True, "Show gallery image-brightness slider under the gallery", section=SECTION),
        )
        shared.opts.add_option(
            "nebula_img_brightness_offset_y",
            shared.OptionInfo(-10, "Gallery image-brightness slider vertical offset (pixels)", section=SECTION),
        )

    def color_opt(key, default, label):
        if gr is not None and hasattr(gr, "ColorPicker"):
            shared.opts.add_option(
                key,
                shared.OptionInfo(default, label, gr.ColorPicker, {}, section=SECTION),
            )
        else:
            shared.opts.add_option(key, shared.OptionInfo(default, label, section=SECTION))

    color_opt("nebula_color_generate", "#167e92", "Generate button color")
    color_opt("nebula_color_generate_hover", "#1a9bb0", "Generate button hover color")
    color_opt("nebula_color_generate_glow", "#22d3ee", "Generate hover glow color")
    color_opt("nebula_color_slider_thumb", "#7dd3e8", "Slider thumb (dot) color")
    color_opt("nebula_color_slider_track", "#2a2a38", "Slider track color")
    color_opt("nebula_color_tab_selected", "#22d3ee", "Selected tab accent")
    color_opt("nebula_color_chip_text", "#22d3ee", "LoRA chip name text color")
    color_opt("nebula_color_progress", "#0891b2", "Progress bar color (start)")
    color_opt("nebula_color_progress_end", "#22d3ee", "Progress bar color (end)")
    color_opt("nebula_color_dropdown_hover", "#1a3a44", "Dropdown item hover background")
    color_opt("nebula_color_dropdown_selected", "#0e4a5c", "Dropdown item selected background")
    color_opt("nebula_color_dropdown_selected_text", "#22d3ee", "Dropdown item selected text")

    shared.opts.add_option(
        "nebula_colors_restore_defaults",
        shared.OptionInfo(
            False,
            "Restore default accent colors on next apply (toggle on, save, then off)",
            section=SECTION,
        ),
    )

    if gr is not None:
        shared.opts.add_option(
            "nebula_forge_toolbar_scale",
            shared.OptionInfo(
                100,
                "Forge Toolbar scale (%)",
                gr.Slider,
                {"minimum": 50, "maximum": 250, "step": 5},
                section=SECTION,
            ).info(
                "Scales the Forge image toolbar from its top-left corner over the image area "
                "(txt2img and img2img / sketch / inpaint). 100 = default size."
            ),
        )
    else:
        shared.opts.add_option(
            "nebula_forge_toolbar_scale",
            shared.OptionInfo(100, "Forge Toolbar scale (%)", section=SECTION),
        )
    shared.opts.add_option(
        "nebula_pnginfo_cards",
        shared.OptionInfo(
            True,
            "PNG Info card stack styling",
            section=SECTION,
        ).info("Show generation parameters as Nebula cards on the PNG Info tab."),
    )
    shared.opts.add_option(
        "nebula_pnginfo_comfy",
        shared.OptionInfo(
            True,
            "Convert ComfyUI PNG metadata to Forge format",
            section=SECTION,
        ).info(
            "When enabled, ComfyUI workflow metadata in PNG Info is mapped to Forge-compatible "
            "parameters for display and Send buttons. Unknown samplers/schedulers are omitted; "
            "hires-upscaler data is ignored."
        ),
    )
    if gr is not None and hasattr(gr, "ColorPicker"):
        shared.opts.add_option(
            "nebula_pnginfo_accent",
            shared.OptionInfo(
                "#22d3ee",
                "PNG Info card left accent bar color",
                gr.ColorPicker,
                {},
                section=SECTION,
            ).info("Color of the vertical strip on the left edge of PNG Info cards."),
        )
        shared.opts.add_option(
            "nebula_pnginfo_title_color",
            shared.OptionInfo(
                "#22d3ee",
                "PNG Info card title text color",
                gr.ColorPicker,
                {},
                section=SECTION,
            ).info("Color of section titles (Prompt, LoRAs, etc.) on PNG Info cards."),
        )
    else:
        shared.opts.add_option(
            "nebula_pnginfo_accent",
            shared.OptionInfo("#22d3ee", "PNG Info card left accent bar color", section=SECTION),
        )
        shared.opts.add_option(
            "nebula_pnginfo_title_color",
            shared.OptionInfo("#22d3ee", "PNG Info card title text color", section=SECTION),
        )
    shared.opts.add_option(
        "nebula_pnginfo_accent_bar",
        shared.OptionInfo(
            False,
            "PNG Info card left accent bar",
            section=SECTION,
        ).info("Show the colored bar on the left edge of PNG Info cards."),
    )
    shared.opts.add_option(
        "nebula_reload_screen",
        shared.OptionInfo(
            True,
            "Custom Nebula Reload UI screen",
            section=SECTION,
        ).info(
            "Cinematic particle nebula / black-hole screen for Reload UI and Apply and Restart UI."
        ),
    )
    shared.opts.add_option(
        "nebula_minimalist_fullscreen",
        shared.OptionInfo(
            True,
            "Minimalist Fullscreen Image Viewer",
            section=SECTION,
        ).info(
            "Hides lightbox chrome (save/zoom/live preview, etc.). Custom CSS still overrides this when enabled."
        ),
    )
    shared.opts.add_option(
        "nebula_creators_touch",
        shared.OptionInfo(
            False,
            "The Creator's finishing touch (extra minimalism, disables visibility of some features, changes scale of some text, increases size of forge toolbar)",
            section=SECTION,
        ).info(
            "Optional extra minimalism. Custom CSS still overrides this when enabled."
        ),
    )
    shared.opts.add_option(
        "nebula_hide_footer",
        shared.OptionInfo(
            False,
            "Hide Forge footer",
            section=SECTION,
        ).info("Hides the page footer (#footer)."),
    )
    shared.opts.add_option(
        "nebula_pnginfo_preview_size",
        shared.OptionInfo(
            True,
            "Increase PNG Info preview size",
            section=SECTION,
        ).info("Makes the PNG Info image preview taller (about 75vh)."),
    )
    shared.opts.add_option(
        "nebula_custom_css_enabled",
        shared.OptionInfo(False, "Enable custom CSS", section=SECTION).info(
            "When enabled, Custom CSS is injected after the theme (Apply settings to refresh)."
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
                section=SECTION,
            ),
        )
    else:
        shared.opts.add_option("nebula_custom_css", shared.OptionInfo("", "Custom CSS", section=SECTION))


script_callbacks.on_ui_settings(on_ui_settings)
