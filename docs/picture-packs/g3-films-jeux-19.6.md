# LG G3 · Movies and Gaming

Suggested settings for the **LG OLED77G36LA**, adapted from version **19.6** of
*LG OLEDs 2023–2025 Optimized Settings*, credited to P40L0 and Aesop.
[Source and credits](https://www.patreon.com/techoptimized/posts/lg-2017-2026-for-63754947)

## Import into Glasshouse

The combined [Movies and Gaming pack](g3-films-jeux-19.6.json), revision 3,
contains seven profiles. There are also separate packs for
[webOS Apps](g3-apps-webos.json) and [HDMI 1](g3-hdmi1.json). The webOS pack
adds HDR Filmmaker and Dolby Vision Cinema for movies. The fixed-port pack
requires HDMI 1 to be active at preview.

The combined pack sets Tint to **0** and Colour Temperature to **Warm 45**
where available. SDR OLED Pixel Brightness is a personal preference. The
sheet suggests **65** as a starting point to adjust for the room.

| Target | Signal | Mode | Contrast | Black Level | Colour Depth | Sharpness | OLED Pixel Brightness |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| webOS movies | SDR | Filmmaker | 85 | 49 | 55 | 14 | Personal preference |
| webOS movies | HDR10 | Cinema | 100 | 49 | 50 | 14 | 100 |
| webOS movies | Dolby Vision | Vivid | 100 | 46 | 48 | 14 | 100 |
| HDMI movies | HDR10 | Cinema | 100 | 49 | 50 | 14 | 100 |
| HDMI movies | Dolby Vision | Vivid | 100 | 46 | 48 | 14 | 100 |
| HDMI gaming | SDR | Filmmaker | 85 | 49 | 55 | 0 | Personal preference |
| HDMI gaming | HDR10 | Filmmaker | 100 | 50 | 50 | 0 | 100 |

In the combined pack, select the profiles for your webOS apps or for the
device connected to the active HDMI port. You can confirm several picture modes
for the same port together. Repeat the selection on each HDMI port you want to
set up. The HDMI Dolby Vision profile is intended for movie playback.

## What the two packs import

The JSON files contain the picture values that Glasshouse can apply to the
listed picture modes. Settings that depend on the active signal are checked
when that signal is displayed.

| Pack | Profiles covered |
| --- | --- |
| [webOS Apps](g3-apps-webos.json) | SDR Filmmaker, HDR10 Cinema and Filmmaker, Dolby Vision Vivid and Cinema |
| [HDMI 1](g3-hdmi1.json) | SDR Filmmaker for gaming, HDR10 Filmmaker for gaming and Cinema for movies, Dolby Vision Vivid for movies |

| Profile | Settings kept as configured |
| --- | --- |
| SDR Filmmaker on webOS and HDMI 1 | OLED Pixel Brightness. The sheet suggests **65** as a starting point for the room. |
| HDR10 Filmmaker on webOS | Gamma and Dynamic Tone Mapping. |
| Dolby Vision Cinema on webOS | OLED Pixel Brightness, contrast, Black Level, Colour Depth, Peak Brightness, gamma and Colour Gamut. The pack still sets Warm 45, Sharpness 14 plus the listed clarity settings and Real Cinema where available. |
| HDR10 Filmmaker for gaming on HDMI 1 | Dynamic Tone Mapping, including HGiG. Use the LG menu if the current mode offers HGiG. |

The sheet uses **ISF Expert Dark** for SDR movies on an HDMI port shared with
games. The HDMI 1 pack covers SDR gaming in Filmmaker. Set **ISF Expert Dark**
in the LG menu with the sheet’s SDR movie values, including contrast **85**,
Black Level **49** and Colour Depth **55**.

## Settings to configure separately

- In the TV’s **Picture** menu, set TruMotion, OLED Motion, Filmmaker Mode
  Auto Start, Reduce Blue Light and any AI picture options you want. The
  table below gives the sheet’s TruMotion and OLED Motion values.
- For **HDMI and games**, configure aspect ratio, Just Scan, Video Range,
  Ultra Deep Color, input icon, 4:4:4 Passthrough, ALLM, VRR and Game
  Optimiser separately. Follow the [HDMI notes](#hdmi-gaming-and-audio).
- **Audio, panel protections and calibration** are separate. The packs
  contain no white balance or per-colour calibration values. The sheet’s
  SDR 22-point adjustment is recorded below as a calibration reference.

## Development scope

The following work can extend the packs once each target has been verified
on a G3. Each addition needs an exact target, a preview, a saved original
value and a verified return path.

| Work item | Check before adding it |
| --- | --- |
| TruMotion, aspect ratio and Just Scan | Check which values are stored per app or input. Verify the destination before applying or restoring a value and check that another app or input keeps its settings. |
| OLED Motion and other mode-dependent picture controls | The importer accepts either `motionPro` (the on/off switch) or `motionProOLED` (the level selector) in an individual profile. It checks the original and proposed values in the target mode before writing. A G3 preview and apply verified Motion Pro changing from off to on in SDR Cinema and returning to SDR Filmmaker. Verify restoration of the stored value on hardware before adding it to the supplied packs. |
| HGiG for HDR gaming | Offer it as a choice when LG exposes it for the target input and picture mode. Verify the original tone-mapping value can be restored. |
| SDR movies on HDMI in ISF Expert Dark | Establish that the target profile's lock is readable before considering support for unlocked profiles. Keep LG's calibration lock in effect. |
| HDMI setup and Game Optimiser | Treat Video Range, Ultra Deep Color, input type, 4:4:4, ALLM and VRR as port or device settings. Test signal recovery and rollback on the connected device before offering them as a separate step. |

Keep user preferences, audio, panel protections and panel-specific white
balance or colour calibration in their own controls. The 19.6 settings table
can describe those choices alongside the importable image profiles.

## Settings that depend on the picture mode

The preview marks settings that need another signal. To include a different
mode on the active input and signal, enable temporary mode switching before
confirming. Glasshouse checks whether each setting is available and verifies
the return to the original mode.

This table records the sheet’s values. Use the coverage tables above for
profile-specific exceptions. The numeric Black Level setting is distinct
from the Video Range of the input.

| Setting | SDR movies | HDR movies | Dolby Vision movies | SDR gaming | HDR gaming |
| --- | --- | --- | --- | --- | --- |
| Peak Brightness | Off | High | High | Off | High |
| Auto Dynamic Contrast | Off | Off | Off | Off | Off |
| Dynamic Tone Mapping | — | On | — | — | HGiG if available |
| Expression Enhancer | — | Off | Off | — | Off |
| Gamma | 2.2 if available | 2.2 if available | 2.2 if available | 2.2 if available | 2.2 if available |
| Colour Gamut | Auto Detect | Auto Detect | Native | Auto Detect | Auto Detect |
| Super Resolution | Low | Low | Low | Off | Off |
| Noise Reduction and MPEG Noise Reduction | Off | Off | Off | Off | Off |
| Smooth Gradation | Low | Low | Low | Off | Off |
| Real Cinema | On | On | On | Off | Off |
| TruMotion | Cinematic Movement | Cinematic Movement | Cinematic Movement | Off | Off |
| OLED Motion (black frame insertion) | Off | Off | Off | Off | Off |

The movie columns apply to webOS apps and their corresponding HDMI profiles.
The sheet also suggests turning off Filmmaker Mode Auto Start, Reduce Blue
Light, fine colour adjustment and AI Picture, Brightness and Genre features.
The SDR 22-point white-balance adjustment at the **2.5% signal level**
(**+5 luminance**) is a separate calibration step.

## HDMI, gaming and audio

- **HDMI video.** The sheet suggests Ultra Deep Color at **4K**, **Just Scan**
  on, **Original** aspect ratio for movies and **16:9** for gaming. Match the
  TV’s Video Range to the source. Pick **Limited** when the source outputs
  Limited range.
- **PC or gaming input.** The sheet starts with the **PC** icon and
  **4:4:4 Passthrough** enabled. For a port shared by movies and games, it
  suggests the **Console** icon, 4:4:4 Passthrough disabled and ALLM enabled.
- **Game Optimiser.** Start with genre **Standard**, black and white
  stabilisers at **10**, input delay on **Boost** and AI Game features off.
  Use VRR/G-Sync or FreeSync according to the source. For HDR gaming, use
  HGiG if the current mode offers it. The sheet’s G5 and C5 settings are
  specific to those models.
- **Audio.** For an HDMI receiver or soundbar, the sheet suggests
  **HDMI ARC/eARC**, **Bitstream** for HDMI input and **Pass Through** for
  digital output. For TV speakers, it suggests **Game Optimiser** sound mode
  and **Auto** for digital output. Apply those choices manually to suit the
  audio setup.
- **OLED protections.** Keep the TV’s panel protections configured as they
  are. The pack leaves Screen Move, logo protection and service menus alone.
