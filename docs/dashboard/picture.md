# Picture

The Picture tab gathers LG's picture settings in one place, grouped as LG's own
Picture menu groups them: brightness, colour, clarity, motion and aspect ratio,
with white balance and colour management folded below. The TV app has the same
tab.

Each TV shows only what its own menu offers: a setting the TV does not
describe, or hides, is left out, and one it greys out for the picture mode or
what is on screen is greyed out here too. A TV that describes none of its
picture settings, as some older webOS versions may, has no Picture tab.

![Picture settings on a G3 in the web dashboard](../screenshots/picture-g3-desktop.png)

## The picture on screen

LG keeps a picture mode, and every adjustment to it, for each input. The tab
shows and changes the settings of the picture on screen: its mode heads the
tab, with the input and dynamic range they belong to, such as HDMI 4 in SDR,
or apps in Dolby Vision. Switching input or mode with the remote changes what
the tab shows within a few seconds.

A change marks the mode as adjusted, as LG's menu does, so LG's own **Reset**
puts it back.

## LG's defaults, and Reset

Each setting that a picture mode's Reset puts back shows LG's default for the
mode and input on screen. A slider has a short mark under its track at LG's
value; on the web dashboard, clicking the mark puts that one setting back. A
list labels LG's value **(default)**. A switch set differently from LG says
**Default value: On** (or Off) in its description. In the TV app, a setting
that differs shows its default value under its name. The mode itself,
Filmmaker Mode, energy saving, Reduce Blue Light, aspect ratio, Just Scan and
TruMotion have none, since the mode's Reset leaves them alone.

**Reset** (under the settings, and at the end of the TV app's tab) does what
the Reset in LG's own Picture menu does: every setting of the picture mode on
screen, for the input on screen, goes back to LG's defaults, and the mode is
no longer marked as adjusted. Other inputs and picture modes, and the per-app
settings, stay as they are. The web dashboard asks first, and the TV app asks
for OK a second time. It cannot be undone; **Export JSON** beforehand keeps a
record of the values. A mode locked by an ISF calibration is not reset here,
as LG's menu asks for the calibrator's PIN first.

## Export current settings

On the web dashboard, **Export JSON** downloads the picture settings for what is on screen now, as the TV reports them, including aspect ratio, Just Scan and TruMotion for that app or input. Nothing on the TV changes. Keep the file for comparison or to import supported adjustments later.

## Import picture settings

On the web dashboard with controls enabled, choose a **Picture JSON file**.
The file must be a Glasshouse Picture export for the input, picture mode and
signal currently shown (for example, HDMI 4, Cinema, SDR). The dashboard
lists the current and proposed values, and explains which settings it skipped.
**Apply changes** confirms the preview. The preview expires after five minutes
or after it has been used. **Cancel** clears it.

The import covers available single-value adjustments of the active picture
mode, such as brightness, contrast, colour and two-point white balance. It
also supports TruMotion when the app or HDMI input recorded in the
export is still on screen and the TV confirms the exact input and
picture mode. TruMotion can be shared by apps using that input and mode.

The G3 webOS pack can also include TruMotion. A pack that includes it
previews changes for the current input and signal and lists the other
signals as pending. Keep the same app on screen. Download the rollback
pack from each preview before applying, then confirm the selected
profiles together. To undo a pass, import its rollback JSON with the
same signal playing and confirm the preview. Only selected profiles
with previewed changes are included in that file.
The original and proposed values must both be available. Aspect ratio, Just Scan, Video Range and multipoint
white balance are configured separately. Gallery and modes locked by an
ISF calibration are refused.

If the profile or its values change after the preview, preview the file again.
If a change is refused or cannot be verified while applying, the import stops
and lists the adjustments it verified and those it did not attempt. Export
before applying if you want to keep a record of the previous values.

### Apply a G3 Picture pack

[G3 Apps webOS](../picture-packs/g3-apps-webos.json) groups SDR Filmmaker,
HDR10 Cinema and Dolby Vision Vivid for webOS movies from template 19.6.
[G3 HDMI 1 · PlayStation 5](../picture-packs/g3-hdmi1.json) groups SDR
Filmmaker and HDR10 Filmmaker for gaming, plus HDR10 Cinema for movies.
Open HDMI 1 before previewing it. Portable packs such as
[G3 films and games](../picture-packs/g3-films-jeux-19.6.json) bind
their HDMI profiles to the port open at preview. Choose the JSON in
**Import picture settings** on a G3 and uncheck any profiles you want to skip. The preview groups the changes
by selected profile, with its input, mode and signal. One click on
**Apply selected profiles** confirms the whole preview.

The batch writes the supported sliders directly to each selected profile.
Choices such as gamma, colour gamut and noise reduction need a live check
in the target mode. To include inactive modes on the current input and
signal, enable **Temporarily switch picture modes on the current input
and signal**. Glasshouse compares the stored values first and marks
matches even when that signal is inactive. If changes are waiting,
the preview lists the remaining signals once. Play content for each
signal, then preview and confirm the available changes for all selected
profiles together. A temporary switch and its return happen after
confirmation.

For HDMI profiles, first open the HDMI port you want to target. Record
previous settings before applying. If an adjustment is refused, Glasshouse
stops, attempts to return from a temporary mode, and reports what it verified.

See the [G3 pack guide](../picture-packs/g3-films-jeux-19.6.md#what-the-two-packs-import)
for the settings each pack imports and the controls to configure separately.

## What each TV shows

Which settings appear, the choices each offers and each slider's range come
from the TV itself, so a TV shows what its own menu has: Local Dimming only on
an LCD, Dynamic Tone Mapping only for HDR video, Video Range only on an HDMI
input. A setting LG greys out, such as Gamma in Filmmaker Mode, is greyed out
here too and cannot be changed. Aspect ratio, Just Scan and TruMotion are kept
for each app and input, and show while video is on screen.

Hidden settings and choices LG marks inactive cannot be written. If a change
is refused, the web tab restores the value read from the TV.

White balance has LG's **Method** where the TV offers one: 2 points uses the
gain and offset, and a multipoint method (10 or 22 points on a C2, 20 on a B8)
adds a table on the web dashboard with red, green, blue and luminance at each
signal level. In HDR, LG offers 10 or 22 points by code value instead, and
the table names each point by its code value, as LG's menu does. Only the
points of the method chosen are shown, as in LG's menu.
The gain and offset stay, since they still change the picture with a
multipoint method on. The TV app has the method but not the table.

**Reset white balance**, at the end of the White balance section on the web
dashboard, puts the method, gain, offset and every point of the picture mode on
screen back to LG's defaults, as Reset in LG's White Balance menu does. It asks
first, and leaves other inputs and picture modes alone.

Colour management follows LG's **Colour adjustment** where the TV has one, as
a C2 does: it heads the section, and the colours are greyed out until it is set
to **User Selection**. On a TV without it, such as a B8, colour management
stands on its own. In the game picture modes the colours are greyed out, since
Game mode ignores them.

Screen Off in the energy saving step is not offered, as it blanks the screen.
Some TVs, such as those sold in Europe, ask on screen to confirm any other step
but Auto, and go back to Auto if it is cancelled there.
While Gallery is on screen the picture is locked.

## On the TV

In the TV app, OK on a slider starts adjusting it, with a bar under its value,
as in LG's menu. Left and Right change it by one, faster while held; Up and
Down jump a tenth of its range; OK or Back finish. The TV takes each value as
it changes. Outside a slider, Left and Right switch tabs as everywhere else in
the app. OK cycles a choice or switches a setting.
Moving to another slider while a change is still being saved keeps both
adjustments; a refused change does not discard another row's pending value.

![Picture settings in the G3's TV app, with Contrast selected](../screenshots/picture-g3-tv.png)
