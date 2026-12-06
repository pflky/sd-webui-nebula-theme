"""
Nebula LoRA bridge — applies chip tags server-side when "hide tags" is enabled.

A hidden Gradio textbox (per tab) is kept in sync by javascript/nebula_lora_chips.js.
On generate, this AlwaysVisible script appends those tags to p.prompt so the UI
never needs to flash <lora:...> into the visible prompt field.
"""

from __future__ import annotations

import re

import gradio as gr
import modules.scripts as scripts
from modules import shared


LORA_RE = re.compile(r"<lora:[^>]+>", re.IGNORECASE)


class Script(scripts.Script):
    def title(self):
        return "Nebula LoRA bridge"

    def show(self, is_img2img):
        return scripts.AlwaysVisible

    def ui(self, is_img2img):
        suffix = "img2img" if is_img2img else "txt2img"
        tags = gr.Textbox(
            value="",
            visible=False,
            elem_id=f"nebula_lora_tags_{suffix}",
            elem_classes=["nebula-lora-tags-bridge"],
            label=f"nebula_lora_tags_{suffix}",
            lines=1,
            max_lines=2,
            interactive=True,
        )
        return [tags]

    def process(self, p, tags):
        try:
            if getattr(shared.opts, "nebula_chips_enabled", True) is False:
                return
        except Exception:
            pass

        try:
            hide = bool(getattr(shared.opts, "nebula_chips_hide_tags", False))
        except Exception:
            hide = False

        if not hide:
            return

        tags = (tags or "").strip()
        if not tags:
            return

        def merge(prompt: str) -> str:
            prompt = prompt or ""
            # If any lora tags already present, leave prompt alone
            if LORA_RE.search(prompt):
                return prompt
            if tags in prompt:
                return prompt
            return (prompt.rstrip() + " " + tags).strip()

        p.prompt = merge(getattr(p, "prompt", "") or "")

        if hasattr(p, "all_prompts") and p.all_prompts:
            p.all_prompts = [merge(pr) for pr in p.all_prompts]

        # prompt for hr / other lists when present
        for attr in ("hr_prompt",):
            if hasattr(p, attr) and getattr(p, attr):
                setattr(p, attr, merge(getattr(p, attr)))
