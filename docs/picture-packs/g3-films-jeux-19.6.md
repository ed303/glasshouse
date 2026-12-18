# LG G3 · Movies and Gaming

Suggested settings for the **LG OLED77G36LA**, adapted from version **19.6** of
*LG OLEDs 2023–2025 Optimized Settings*, credited to P40L0 and Aesop.
[Source and credits](https://www.patreon.com/techoptimized/posts/lg-2017-2026-for-63754947)

## Import into Glasshouse

The combined [Movies and Gaming pack](g3-films-jeux-19.6.json), revision 3,
contains seven profiles. There are also separate packs for
[webOS Apps](g3-apps-webos.json) and [HDMI 1 · PlayStation 5](g3-hdmi1.json). The webOS pack
uses the three webOS movie modes from the template. The fixed-port pack
requires HDMI 1 to be active at preview.

The combined pack sets Tint to **0** and Colour Temperature to **Warm 45**
where available. SDR OLED Pixel Brightness is a personal preference. The
sheet suggests **65** as a starting point to adjust for the room.

| Target | Signal | Mode | Contrast | Black Level | Colour Depth | Sharpness | OLED Pixel Brightness |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| webOS movies | SDR | Filmmaker | 85 | 49 | 55 | 14 | 65 in the webOS pack |
| webOS movies | HDR10 | Cinema | 100 | 49 | 50 | 14 | 100 |
| webOS movies | Dolby Vision | Vivid | 100 | 46 | 48 | 14 | 100 |
| HDMI movies | HDR10 | Cinema | 100 | 49 | 50 | 14 | 100 |
| HDMI movies | Dolby Vision | Vivid | 100 | 46 | 48 | 14 | 100 |
| HDMI gaming | SDR | Filmmaker | 85 | 49 | 55 | 0 | 65 in the PlayStation 5 pack |
| HDMI gaming | HDR10 | Filmmaker | 100 | 50 | 50 | 0 | 100 |

In the combined pack, select the profiles for your webOS apps or for the
device connected to the active HDMI port. You can confirm several picture modes
for the same port together. Repeat the selection on each HDMI port you want to
set up. The combined pack’s HDMI Dolby Vision profile is for Xbox or PC movie playback in the sheet.

## What the two packs import

The JSON files contain the picture values that Glasshouse can apply to the
listed picture modes. Settings that depend on the active signal are checked
when that signal is displayed.

| Pack | Profiles covered |
| --- | --- |
| [webOS Apps](g3-apps-webos.json) | SDR Filmmaker, HDR10 Cinema and Dolby Vision Vivid |
| [HDMI 1 · PlayStation 5](g3-hdmi1.json) | SDR Filmmaker and HDR10 Filmmaker for games, HDR10 Cinema for movies |

| Profile | Settings kept as configured |
| --- | --- |
| PlayStation 5 profiles on HDMI 1 | TruMotion. The sheet specifies **Off** for games and **Cinematic Movement** for HDR movies. These can be set in the LG Picture menu. |
| HDR10 Filmmaker for gaming on HDMI 1 | Dynamic Tone Mapping, including HGiG. Use the LG menu if the current mode offers HGiG. |

The sheet lists **ISF Expert Dark** for SDR movies on an HDMI port shared
with games. The HDMI 1 PlayStation 5 pack leaves the ISF profiles as configured.

## Settings to configure separately

- In the TV’s **Picture** menu, set OLED Motion, Filmmaker Mode
  Auto Start, Reduce Blue Light and any AI picture options you want. The
  table below gives the sheet’s TruMotion and OLED Motion values. The webOS
  pack revision 3 includes Cinematic Movement for all three film profiles.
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
| TruMotion, aspect ratio and Just Scan | The G3 webOS pack uses the foreground app and an exact input and picture mode for TruMotion. The export path was verified on the G3 in SDR Cinema. Batch apply and rollback were verified with mocked LG replies. Aspect ratio and Just Scan need separate scope checks before pack writes. |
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

### PlayStation 5 on HDMI 1

On the PS5, open **Screen and Video → Video Output**. Set HDR to
**On When Supported**, RGB Range to **Limited**, VRR to **Automatic**,
and enable **Apply to Unsupported Games**. Leave ALLM, 120 Hz Output,
resolution, Deep Colour Output and 4K Video Transfer Rate on **Automatic**.
If a game has problems with VRR, turn off **Apply to Unsupported Games**.
[PlayStation video output guide](https://www.playstation.com/en-us/support/hardware/ps5-4k-resolution-guide/)

On the G3, enable **Game Optimiser** and the **Game Dashboard** for HDMI 1.
Set **VRR & G-Sync** and **ALLM** on, and **AMD FreeSync Premium** off.
Use **Standard** genre, **10** for both stabilisers, and **Boost** for
input delay. Leave OLED Motion, Reduce Blue Light, Dark Room Mode and
AI Game Sound off. The sheet uses **0** for Fine Tune Dark Areas in
SDR and HDR with HGiG, with **−2** as an option for HDR with Dynamic Tone
Mapping. LG can grey out controls in Filmmaker.
[LG Game Optimiser guide](https://kr.eguide.lgappstv.com/manual/w23_mr5/global/Contents/settings/game_k_u_b_e_c_a_t_j/enga/w23__settings__game_k_u_b_e_c_a_t_j__enga.html)

Select **Filmmaker** in the Picture menu with an SDR game running and
**HDR Filmmaker** with an HDR game running. For a gaming-only HDMI 1,
the sheet uses the **PC** input icon, 4:4:4 Passthrough on and HDMI Deep
Color at **4K**. The PS5 pack addresses the picture profiles on HDMI 1.
Select HGiG in HDR Filmmaker if LG offers it, then use **Adjust HDR** on
the PS5. [PlayStation HDR guide](https://www.playstation.com/en-us/support/hardware/ps5-enable-adjust-hdr/)

### General HDMI and audio settings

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
