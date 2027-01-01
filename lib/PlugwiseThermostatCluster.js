'use strict';

const { ThermostatCluster, ZCLDataTypes } = require('zigbee-clusters');

// Plugwise B.V. manufacturer code, needed for the manufacturer-specific attributes below.
const PLUGWISE_MANUFACTURER_ID = 0x1172;

// Weather icons the Emma can show next to the outdoor temperature.
// Source: zigbee-herdsman-converters, src/devices/plugwise.ts (model 170-01).
const WEATHER_ICONS = {
  clear_day: 0x00,
  clear_night: 0x01,
  broken_clouds: 0x02,
  cloudy_night: 0x03,
  rain_night: 0x04,
  mist: 0x05,
  thunderstorm: 0x06,
  scattered_clouds: 0x07,
  cloudy_day: 0x08,
  rain_day: 0x09,
  shower_rain: 0x10,
  snow: 0x11,
};

const ATTRIBUTES = {
  ...ThermostatCluster.ATTRIBUTES,
  // Standard ZCL attribute that zigbee-clusters does not define yet: what the
  // thermostat is asking for right now. Found by Henry (henisa), see PR #28.
  thermostatRunningState: {
    id: 0x0029,
    type: ZCLDataTypes.map16('heat', 'cool', 'fan', 'heat2', 'cool2', 'fan2', 'fan3'),
  },
  // Weather icon on the home screen. Only shown while plugwiseOutdoorTemp is valid.
  plugwiseWeatherIcon: {
    id: 0x0048,
    type: ZCLDataTypes.enum8(WEATHER_ICONS),
    manufacturerId: PLUGWISE_MANUFACTURER_ID,
  },
  // Outdoor temperature on the home screen, in 0.01 °C. Expires 60 minutes after the last write.
  plugwiseOutdoorTemp: { id: 0x0050, type: ZCLDataTypes.int16, manufacturerId: PLUGWISE_MANUFACTURER_ID },
};

class PlugwiseThermostatCluster extends ThermostatCluster {

  static get ATTRIBUTES() {
    return ATTRIBUTES;
  }

}

module.exports = { PlugwiseThermostatCluster, WEATHER_ICONS };
