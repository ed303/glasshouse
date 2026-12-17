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

For SDR movies on an HDMI port shared with games, the sheet suggests
**ISF Expert Dark** with the SDR movie values **85 / 49 / 55**. Set that mode
in the LG menu, since the batch importer excludes ISF Expert modes.

## Settings that depend on the picture mode

The preview marks settings that need another signal. To include a different
mode on the active input and signal, enable temporary mode switching before
confirming. Glasshouse checks whether each setting is available and verifies
the return to the original mode.

The pack includes the settings in the table through Real Cinema, except HGiG
for HDR gaming. Set HGiG, TruMotion and OLED Motion in the LG menu if available.
The numeric Black Level setting is distinct from the Video Range of the input.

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
