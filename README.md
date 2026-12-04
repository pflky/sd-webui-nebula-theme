<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/8472b3bc-559e-4317-b7f3-39bfb8cba745" />


# Nebula Theme for Forge Neo

Deep space dark + cyan accents, with structural polish.


## LoRA chips

When a LoRA is added to the prompt (`<lora:name:weight>`), Nebula shows it as a
chip under the prompt box instead of leaving you to edit the raw tag:

- Strength: up / down arrows or type a value
- Remove: × on the chip, or remove the raw tag text from the prompt field (like stock behavior)
- Tags and their chips stay synced in the prompt so generation still works and stock behaviors are maintained

## Other Notes

On top of the general theming, there are various small UI changes, including a full black background when using the fullscreen viewer by clicking on a generated image. Some elements are hidden altogether, such as the top bar for the fullscreen viewer (fullscreening an image is literally just the image itself and a black background, no visible controls, click the image or press esc to exit fullscreen), the download and clear button in the top right of the gallery, and a taller default positive prompt box. In my own personal version I remove even more elements such at the prompt display below the gallery and all the buttons below the gallery, but I didn't add that to the theme since that is largely personal choice.

Single prompt box is shown in screenshot, but that's not part of the theme, that is just a personal custom setting in the Forge Neo config to disable the visibility of the negative prompt box (which you can do yourself very easily). Other potential visual differences like which tabs are visible are also just custom Forge settings, rather than part of the theme itself. 

This theme is generally not version dependent, so it should work with past, present, and future versions of Forge Neo without any issue.

## Install

1. Disable other theme extensions.
2. Extract into `extensions/`.
3. Restart UI and hard-refresh (Ctrl+F5).
