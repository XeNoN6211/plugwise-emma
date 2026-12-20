Control your Plugwise Emma Wired thermostat from Homey.

The Emma is a wired smart thermostat that talks to your Homey over Zigbee and controls your heating or cooling system through OpenTherm or on/off switching. With this app you can read the room temperature and humidity, change the target temperature and switch the mode, and use all of it in your Homey Flows and dashboards.

SUPPORTED DEVICES
- Plugwise Emma Wired (Pro and Essential), model 170-01

FEATURES
- Target temperature: 0 to 30 degrees Celsius, in steps of 0.5
- Current temperature, read from the built-in sensor
- Relative humidity
- Thermostat mode: Off, Heat or Cool. Heating and cooling use separate setpoints, so the target temperature changes when you switch modes.
- Battery level, only for units that actually have a battery. A wired Emma that is powered through OpenTherm has no battery, so the battery level is hidden instead of showing 0%. If your Emma has no batteries but still shows a level, turn on "Hide battery level" in the device settings.
- Outdoor weather on the display: show an outdoor temperature and weather icon with a Flow card
- Temperature calibration: correct the temperature sensor with an offset of -2.5 to +2.5 degrees Celsius (in the device settings)

QUICK GUIDE
- Change the target temperature and the mode (Off, Heat, Cool) on the device tile. Heating and cooling have their own setpoints.
- Weather on the display: in a Flow, choose Then, pick your Emma and use "Show [temperature] °C and [icon] on the display". Fill in the temperature and pick a weather icon.
- The Emma clears the outdoor temperature after 60 minutes. The app sends the last value again every 30 minutes for up to 3 hours, so let a Flow run the card at least every 30 to 60 minutes (for example every 30 minutes, with the temperature from your weather app).
- Wrong temperature? Use the calibration offset in the device settings. Battery level shown on a wired Emma? Turn on "Hide battery level".

HOW TO ADD YOUR EMMA
1. In the Homey app, go to Devices, then Add Device, and choose Plugwise.
2. Select Emma Wired.
3. Make sure Homey is searching for new devices.
4. On the Emma, press and hold the top button for 5 seconds, then release it.
5. The Emma pairs with your Homey. This can take a few moments, so keep the Emma close to your Homey.

REQUIREMENTS
- A Homey with Zigbee (Homey Pro or a Homey Self-Hosted Server with a Zigbee connection)
- Homey firmware 12.4.0 or newer

CREDITS
Created by Paul Persoon-van Klooster, based on the original work by Dennis Smink. Outdoor weather on the display contributed by Henry (henisa).

Plugwise and Emma are names of their respective owners. Questions or problems? Please report them on the GitHub page of this app.
