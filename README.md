<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/8472b3bc-559e-4317-b7f3-39bfb8cba745" />


# Nebula Theme for Forge Neo

Deep space dark + cyan accents, with structural polish.


## LoRA chips

When a LoRA is added to the prompt (`<lora:name:weight>`), Nebula shows it as a
chip under the prompt box instead of leaving you to edit the raw tag:

- Strength: up / down arrows or type a value
- Raw tags in the prompt field are synced with chips. Removing a tag removes the chip. Removing a chip removes the tag. 

## Full minimalist fullscreen image viewer

Clicking a generated image makes it fullscreen on a black background, no visible controls or buttons. Clicking the image or pressing esc exits fullscreen (same as stock behavior).

## Other Notes

On top of the general theming, there are various small UI changes. The prompt box is made twice as tall than default. Some elements are hidden altogether, such as the download and clear button in the top right of the gallery. In my own personal version I remove even more elements such as the prompt display below the gallery and all the buttons below the gallery, but I didn't add that to the theme since that is largely personal choice.

Negative prompt box is not shown in screenshot, but that's not part of the theme, that is just a personal custom setting in the Forge Neo config to disable the visibility of the negative prompt box (which you can do yourself very easily). Other potential visual differences like which tabs are visible are also just custom Forge settings or other extensions installed, rather than part of the theme itself. For example, the Generate bar is set to Forge's "compact" setting. 

This theme is generally not version dependent, so it should work with past, present, and future versions of Forge Neo without any issue.

While this theme is being released publicly for anyone to use, it is simply just a theme I created for myself.

## Install

1. Disable other theme extensions.
2. Extract into `extensions/`.
3. Restart UI and hard-refresh (Ctrl+F5).

## Recommended Extensions to pair with this theme

https://github.com/gutris1/sd-simple-dimension-preset

https://github.com/Panchovix/sd_forge_neo_extra_samplers
