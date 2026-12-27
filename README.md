<p>
  <img src="assets/brand/cinder-icon-512.png" alt="Cinder icon" width="80" height="80" />
</p>

# Cinder

A calm, living-room console home for SteamOS, Bazzite, and Steam Deck by **Burnfold**.

[Burnfold Showcase](https://burnfold.com/steam/) | [Latest Release](https://github.com/Burnfold/cinder/releases/latest) | [Support on Ko-fi](https://ko-fi.com/burnfold)

![Cinder Home showing recent games, full-bleed artwork, active download pill, and controller battery indicator](assets/screenshots/cinder-home.webp)

## What Cinder Does

- **Home, New, and Library**: Focused three-part layout with a recent lineup, Down-to-reveal Pinned row, New arrivals spotlight, and fast Library grid with `LT`/`RT` collection cycling and dynamic platform filtering.
- **In-Place Steam Store & ProtonDB**: Browse game trailers, screenshots, and a clickable ProtonDB certification stamp directly inside Cinder without bouncing out to the full Steam Store.
- **Cinematic Launch Curtain**: Full-bleed hero art, game logo, live Steam launch stage, and Vulkan shader progress (`X` to skip shaders, `B` to cancel), stepping aside cleanly for Steam dialogs.
- **Select Control Drawer**: Full-height right-edge smoked-glass drawer with Quick Controls (volume, handheld brightness, controller/network status, power dock), visual Look studio with live mini preview, Sound studio, and System settings (`Display Scale`, `Hide Steam Footer`, `Control Drawer` or `Customize Only`).
- **Sound & Ambience**: Five built-in synthesized UI sound packs (Ember, Nocturne, Theater, Hearth, and Horizon) plus nine seamless ambient loops (`Weightless Drift` default) and custom track support via `~/Music/Cinder`. Smoothly ducks ambience during trailers and recovers after sleep/wake.
- **TV & Handheld Scaling**: Adapts automatically between living-room TVs and `1280x800` Steam Deck handheld screens, with manual override in System settings.
- **Root-Free & Companion Ready**: Runs completely root-free (`flags: []`) and exposes a quiet hook for Burnfold's upcoming standalone **CinderSense** DualSense wireless companion.

## More Screenshots

### In-Place Steam Store & ProtonDB
![Cinder in-place Steam Store view with ProtonDB Platinum badge, game trailer, and screenshots](assets/screenshots/cinder-store.webp)

### New Arrivals Spotlight
![Cinder New Games spotlight view](assets/screenshots/cinder-new-games.webp)

### Library Grid
![Cinder Library Favorites grid view](assets/screenshots/cinder-library.webp)

## Install with Decky Loader

Requires **Decky Loader** installed on SteamOS, Steam Deck, or a compatible Linux Steam Big Picture setup.

### Option 1: Install from URL (fastest)

1. Open the Quick Access menu and go to **Decky Settings -> Developer**.
2. Choose **Install Plugin from URL**.
3. Paste:

   ```text
   https://github.com/Burnfold/cinder/releases/latest/download/cinder.zip
   ```

### Option 2: Install from ZIP

1. Download `cinder.zip` from the [latest GitHub Release](https://github.com/Burnfold/cinder/releases/latest).
2. Open **Decky Settings -> Developer -> Install Plugin from ZIP**.
3. Select the downloaded `cinder.zip`.

## Platform Support & Maintenance

- Built and tested primarily on **SteamOS** (docked living-room setups and Steam Deck).
- Community-supported on **Bazzite** and other Linux Steam Big Picture setups.
- Published as a free, open-source indie project by **Burnfold** with best-effort maintenance as Steam client updates ship.

## Build from Source

```bash
npm install
npx tsc --noEmit
npm run package
```

This creates a root-free `cinder.zip` in the project root.

## License

MIT License, Copyright Burnfold. See [LICENSE](LICENSE).

Cinder is free and open source. If it makes your living-room setup better, optional tips are welcome on [Ko-fi](https://ko-fi.com/burnfold).

Website: [burnfold.com/steam](https://burnfold.com/steam/)
