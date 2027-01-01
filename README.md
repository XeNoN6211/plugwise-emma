# Plugwise Emma Wired - Homey App

Adds support for the [Plugwise Emma Wired](https://www.plugwise.com/en/product/emma-wired-pro/) thermostat to [Homey](https://homey.app).

The Emma is a smart wired thermostat that connects via Zigbee and controls your heating/cooling system through OpenTherm or on/off switching.

## Supported Devices

| Device | Model | Connection |
|--------|-------|------------|
| Emma Wired (Pro / Essential) | 170-01 | Zigbee |
| Emma Wireless                | 170-01 | Zigbee |

## Features

- **Target temperature** - Set the desired temperature (0-30 °C, 0.5 °C steps)
- **Current temperature** - Read the room temperature from the built-in sensor
- **Humidity** - Read relative humidity
- **Thermostat mode** - Switch between Off, Heat, and Cool
- **Battery level** - Monitor battery percentage. Wired units without a battery (powered via OpenTherm) automatically hide this capability instead of showing 0%. If your Emma has no batteries but still shows a level, turn on `Hide battery level` in the device settings
- **Outdoor weather on the display** - Show an outdoor temperature and weather icon with a Flow card
- **Dashboard widgets** - Two widgets (Homey Pro and Self-Hosted Server), compact and round, to see the values and change the target temperature and mode
- **Temperature calibration** - Adjust the temperature sensor offset (-2.5 to +2.5 °C)

Heating and cooling use separate setpoints, so switching modes will show the corresponding target temperature.

## Pairing

1. Open the Homey app and navigate to **Devices > Add Device > Plugwise**
2. Select **Emma Wired**
3. Make sure Homey is searching for new devices
4. On the Emma, press and hold the **top button for 5 seconds**, then release it
5. The Emma pairs with your Homey. This can take a few moments, so keep the Emma close to your Homey

## Development

```bash
# Install dependencies
npm install

# Lint
npm run lint

# Build (compose driver manifests)
homey app build

# Run on Homey (development)
homey app run

# Install on Homey (permanent)
homey app install

# Validate for publishing
homey app validate
```

## Changelog

### 1.2.0 (2027-01-01)

- New dashboard widgets `Emma compact` and `Emma dial`: room temperature, target temperature, mode, humidity and the outdoor weather from the Flow card
- The widgets show a flame when the Emma asks for heat and a snowflake when it asks for cooling (`thermostatRunningState`, found by Henry (henisa))
- Fix: in cool mode the target temperature could jump to the heating setpoint
- Fix: the target temperature now follows right away when the mode is changed on the Emma itself
- Fix: a change that the Emma does not receive or refuses now shows an error, instead of looking successful
- Fix: clean up all Zigbee listeners when the device is removed
- Refresh `package-lock.json`: it now matches `package.json` (ESLint 10), so `npm ci` works again

### 1.1.8 (2026-12-31)

- Shorter store texts (README.txt and README.nl.txt), without lists or setup steps
- New slogan as description
- New app icon (flame and snowflake); the driver icon is more accurate to the real Emma

### 1.1.7 (2026-12-25)

- New photo of the Emma in a living room for the app images in the App Store

### 1.1.6 (2026-12-22)

- New short description for the App Store
- The weather card now accepts at most 49 °C, the highest value the Emma display can show

### 1.1.5 (2026-12-20)

- The quick guide in the app settings now follows the language of your Homey app

### 1.1.4 (2026-12-20)

- The quick guide now has its own page in the app settings, instead of in the device settings

### 1.1.3 (2026-12-19)

- Added a short quick guide to the store description and to the device settings

### 1.1.2 (2026-12-18)

- App and device icons now share the same style (same ring, display and line thickness)

### 1.1.1 (2026-12-18)

- New app icon: a round Emma with display, temperature and flame

### 1.1.0 (2026-12-16)
- New Flow card `Show [temperature] °C and [icon] on the display`: writes the Plugwise attributes 0x0050 (outdoor temperature) and 0x0048 (weather icon), manufacturer code 0x1172, as defined in zigbee-herdsman-converters for model 170-01. The Emma clears the value after 60 minutes, so the app re-sends it every 30 minutes for up to 3 hours
- Bump version to 1.1.0 and add a 1.1.0 entry to `.homeychangelog.json`

### 1.0.12 (2026-12-16)
- Upgrade ESLint from 9 to 10 (ESLint 9 is no longer supported and npm showed a deprecation warning). Run `npm install` once to refresh `package-lock.json`
- Bump version to 1.0.12 and add a 1.0.12 entry to `.homeychangelog.json`

### 1.0.11 (2026-12-16)
- Add the device setting `Hide battery level` for an Emma that has no batteries but still reports a battery level (for example 60%). When it is on, the battery capability is removed and stays hidden
- Log the raw battery attributes of the Emma, so a wrong battery level is easy to diagnose
- Bump version to 1.0.11 and add a 1.0.11 entry to `.homeychangelog.json`

### 1.0.10 (2026-12-16)
- Driver images (75x75, 500x500, 1000x1000): Emma photo on a white background, as the Homey App Store guidelines require
- Add a separate driver icon: a line drawing of the Emma, different from the app icon
- Set both icons to a 960x960 canvas
- Sync the generated root `app.json` with the driver manifest (it still listed `measure_battery` and the AA batteries)
- Replace the Athom boilerplate in `CONTRIBUTING.md` with project-specific notes and set the contact in `CODE_OF_CONDUCT.md` to this project
- Bump version to 1.0.10 and add a 1.0.10 entry to `.homeychangelog.json`

### 1.0.9 (2026-12-03)
- Refresh `package-lock.json`: it now matches `package.json` (ESLint 9) and no longer contains the deprecated ESLint 7 packages (`inflight`, `glob` 7, `rimraf` 3)
- Bump version to 1.0.9 and add a 1.0.9 entry to `.homeychangelog.json`

### 1.0.8 (2026-12-03)
- Add credits to the store descriptions (`README.txt`, `README.nl.txt`)
- Update the app credits: Paul Persoon-van Klooster is now the `author`, Dennis Smink is listed under `contributors.developers` as original developer
- Bump version to 1.0.8 and add a 1.0.8 entry to `.homeychangelog.json`

### 1.0.7 (2026-11-30)
- Add a PayPal donate button (`contributing.donate.paypal`) to the app manifest
- Bump version to 1.0.7 and add a 1.0.7 entry to `.homeychangelog.json`

### 1.0.6 (2026-11-30)
- Add a link to the Homey Community topic (`homeyCommunityTopicId` 162784) to the app manifest
- Bump version to 1.0.6 and add a 1.0.6 entry to `.homeychangelog.json`

### 1.0.5 (2026-11-28)
- Fix: corrected the pairing instructions in the driver, README.md and the store descriptions. Press and hold the top button of the Emma for 5 seconds to pair with Homey
- Bump version to 1.0.5 and add a 1.0.5 entry to `.homeychangelog.json`

### 1.0.4 (2026-11-28)
- Rename the app from `Plugwise` to `Plugwise Emma`
- Use Plugwise blue (#489fdf) as app brand color
- Clean up `drivers/emma/device.js`: shared helpers for temperature/humidity parsing, one thermostat cluster helper, fixed unused-parameter lint error (no behavior change)
- Upgrade ESLint 7 to 9 with a flat config (`eslint.config.js`) and remove `eslint-config-athom`, which removes deprecated and vulnerable dev dependencies
- Bump version to 1.0.4 and add a 1.0.4 entry to `.homeychangelog.json`

### 1.0.3 (2026-11-28)
- Fix: add the missing driver icon (`drivers/emma/assets/icon.svg`), so the icon shows when adding a device
- Fix: no more "battery empty" message while adding a wired Emma. `measure_battery` and the AA batteries are no longer in the driver manifest. The capability is only added (and the batteries set) after the Emma reports a real battery, and older pairings that still have it lose it when no battery is reported
- Bump version to 1.0.3 and add a 1.0.3 entry to `.homeychangelog.json`

### 1.0.2 (2026-11-27)
- Use the Emma Wired product photo on a blue background (#489fdf, the brand color of Plugwise's own Homey app) for the app images (250x175, 500x350, 1000x700) and the driver images (75x75, 500x500, 1000x1000)
- Clean up `assets/icon.svg`: evenly spaced dial ticks, text converted to paths (no fonts needed), same look as before
- Remove the outdated `CLAUDE.md` (it still said that no drivers existed)
- Add `README.txt` and `README.nl.txt` (plain text, no markdown) for the Homey App Store listing
- Change the app ID from `nl.webbuilds.plugwise` to `nl.xenon62.plugwise`. This is a different app on Homey, so re-pair the Emma and remove the old app
- Bump version to 1.0.2 (`.homeycompose/app.json`, `package.json`, `package-lock.json`) and add a 1.0.2 entry to `.homeychangelog.json`

### 1.0.1 (2026-11-27)
- Fix: wired Emma units (powered via OpenTherm) no longer show a battery level of 0%. The battery capability is removed when the device reports no battery, and added back when it does
- Fix: battery percentage is now converted correctly (0.5% steps) for both reads and reports, and the invalid value 255 is treated as unknown
- Add Paul Persoon-van Klooster as contributor in the app manifest
- Bump version to 1.0.1 (`.homeycompose/app.json`, `package.json`, `package-lock.json`) and add a 1.0.1 entry to `.homeychangelog.json`
- Update README: battery description, changelog and authors

### 1.0.0 (initial release)
- Initial release with Emma Wired thermostat support

## Authors

- Paul Persoon-van Klooster (author)
- Dennis Smink (original developer)
- Henry (henisa), outdoor weather on the display
