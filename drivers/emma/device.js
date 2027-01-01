'use strict';

const { ZigBeeDevice } = require('homey-zigbeedriver');
const { CLUSTER } = require('zigbee-clusters');
const { WEATHER_ICONS } = require('../../lib/PlugwiseThermostatCluster');

// The Emma drops the outdoor temperature 60 minutes after the last write.
// The app re-sends the last values on this interval, for at most OUTDOOR_KEEP_MS
// after the last Flow call, so the display goes blank if nothing updates it anymore.
const OUTDOOR_RESEND_MS = 30 * 60 * 1000;
const OUTDOOR_KEEP_MS = 3 * 60 * 60 * 1000;

const SYSTEM_MODE = {
  off: 0,
  auto: 1,
  cool: 3,
  heat: 4,
};

const SYSTEM_MODE_NAMES = {
  0: 'off',
  1: 'auto',
  3: 'cool',
  4: 'heat',
};

const HEATING_SETPOINT = 'occupiedHeatingSetpoint';
const COOLING_SETPOINT = 'occupiedCoolingSetpoint';

// Maps both numeric and string values from the Zigbee cluster to Homey mode strings
function parseSystemMode(value) {
  if (typeof value === 'string') {
    // zigbee-clusters returns enum strings like 'cool', 'heat', 'off'
    return Object.prototype.hasOwnProperty.call(SYSTEM_MODE, value) ? value : null;
  }
  // Numeric values from readAttributes
  return SYSTEM_MODE_NAMES[value] || null;
}

// Zigbee reports temperatures in 0.01 °C; Homey shows them with 0.1 °C precision.
function parseTemperature(value) {
  return Math.round((value / 100) * 10) / 10;
}

// Zigbee reports relative humidity in 0.01 %; Homey shows whole percentages.
function parseHumidity(value) {
  return Math.round(value / 100);
}

// Zigbee reports battery percentage in 0.5% steps; 255 (0xFF) means invalid/unknown.
function parseBatteryPercentage(value) {
  if (typeof value !== 'number' || value < 0 || value === 255) return null;
  return Math.min(100, Math.round(value / 2));
}

// Safety net next to attribute reporting: read the heat demand every few minutes
// (wired units only, a battery unit sleeps).
const DEMAND_POLL_MS = 5 * 60 * 1000;

// Values shown in the dashboard widgets; a change is sent to them right away.
const WIDGET_CAPABILITIES = ['target_temperature', 'measure_temperature', 'measure_humidity', 'thermostat_mode'];
const WIDGET_MODES = ['off', 'heat', 'cool'];

// What the Emma is asking for right now: 'heat', 'cool' or 'idle'. Null when unknown.
function parseDemand(bitmap) {
  if (!bitmap || typeof bitmap !== 'object') return null;
  if (bitmap.heat || bitmap.heat2) return 'heat';
  if (bitmap.cool || bitmap.cool2) return 'cool';
  return 'idle';
}

const REPORTING_OPTS = {
  getOnStart: true,
  getOnOnline: true,
};

class EmmaDevice extends ZigBeeDevice {

  async onNodeInit({ zclNode }) {
    await super.onNodeInit({ zclNode });

    this._currentMode = 'heat';
    this._demand = null;

    // Register all capabilities synchronously (no awaiting Zigbee calls)
    this._registerTargetTemperature();
    this._registerMeasureTemperature();
    this._registerMeasureHumidity();
    this._registerThermostatMode();
    this._registerDemand();

    // Configure attribute reporting in the background (don't block init)
    this._configureReporting();

    // Read initial state in the background
    this._readInitialState().catch((err) => this.error('Failed to read initial state', err));

    // Add the battery capability only on units that really have a battery
    this._updateBatterySupport().catch((err) => this.error('Failed to update battery support', err));
  }

  // The thermostat cluster of this device. Throws when the endpoint is not available.
  _getThermostatCluster() {
    const endpoint = this.getClusterEndpoint(CLUSTER.THERMOSTAT);
    if (endpoint === undefined || endpoint === null) {
      throw new Error('Thermostat cluster endpoint not found');
    }
    return this.zclNode.endpoints[endpoint].clusters[CLUSTER.THERMOSTAT.NAME];
  }

  // Heating and cooling use separate setpoints; this is the one for the current mode.
  _getActiveSetpointAttribute() {
    return this._currentMode === 'cool' ? COOLING_SETPOINT : HEATING_SETPOINT;
  }

  // Stores a mode reported by the device and returns the value for the capability.
  _parseMode(value) {
    const mode = parseSystemMode(value);
    if (mode) {
      this._currentMode = mode;
    }
    return mode || 'heat';
  }

  _registerTargetTemperature() {
    this.registerCapability('target_temperature', CLUSTER.THERMOSTAT, {
      set: HEATING_SETPOINT,
      setParser: (value) => {
        this._getThermostatCluster()
          .writeAttributes({ [this._getActiveSetpointAttribute()]: Math.round(value * 100) })
          .catch((err) => this.error('Failed to write setpoint', err));

        return null;
      },
      get: HEATING_SETPOINT,
      getParser: parseTemperature,
      reportParser: parseTemperature,
      report: HEATING_SETPOINT,
      getOpts: REPORTING_OPTS,
    });

    // Also listen for cooling setpoint reports
    try {
      this._getThermostatCluster().on(`attr.${COOLING_SETPOINT}`, (value) => {
        if (this._currentMode === 'cool') {
          this.setCapabilityValue('target_temperature', parseTemperature(value))
            .catch((err) => this.error('Failed to set cooling target_temperature', err));
        }
      });
    } catch (err) {
      this.error('Failed to listen for cooling setpoint reports', err);
    }
  }

  _registerMeasureTemperature() {
    this.registerCapability('measure_temperature', CLUSTER.THERMOSTAT, {
      get: 'localTemperature',
      getParser: parseTemperature,
      reportParser: parseTemperature,
      report: 'localTemperature',
      getOpts: REPORTING_OPTS,
    });
  }

  _registerMeasureHumidity() {
    if (!this.hasCapability('measure_humidity')) return;

    this.registerCapability('measure_humidity', CLUSTER.RELATIVE_HUMIDITY_MEASUREMENT, {
      get: 'measuredValue',
      getParser: parseHumidity,
      reportParser: parseHumidity,
      report: 'measuredValue',
      getOpts: REPORTING_OPTS,
    });
  }

  _registerThermostatMode() {
    this.registerCapability('thermostat_mode', CLUSTER.THERMOSTAT, {
      set: 'systemMode',
      setParser: (value) => {
        this._currentMode = value;

        this._getThermostatCluster()
          .writeAttributes({ systemMode: SYSTEM_MODE[value] })
          .then(() => (value !== 'off' ? this._readActiveSetpoint() : null))
          .catch((err) => this.error('Failed to write systemMode', err));

        return null;
      },
      get: 'systemMode',
      getParser: (value) => this._parseMode(value),
      reportParser: (value) => this._parseMode(value),
      report: 'systemMode',
      getOpts: REPORTING_OPTS,
    });
  }

  // Heat demand, shown as a flame in the widgets.
  _registerDemand() {
    try {
      this._getThermostatCluster().on('attr.thermostatRunningState', (value) => this._setDemand(value));
    } catch (err) {
      this.error('Failed to listen for heat demand reports', err);
    }

    this._readDemand().catch((err) => this.error('Failed to read heat demand', err));
    this._demandTimer = this.homey.setInterval(() => {
      if (this.hasCapability('measure_battery')) return;
      this._readDemand().catch((err) => this.error('Failed to read heat demand', err));
    }, DEMAND_POLL_MS);
  }

  async _readDemand() {
    const attrs = await this._getThermostatCluster().readAttributes(['thermostatRunningState']);
    this._setDemand(attrs.thermostatRunningState);
  }

  _setDemand(value) {
    const demand = parseDemand(value);
    if (demand === null || demand === this._demand) return;
    this._demand = demand;
    this._notifyWidgets();
  }

  _registerMeasureBattery() {
    if (this._batteryRegistered || !this.hasCapability('measure_battery')) return;
    this._batteryRegistered = true;

    this.registerCapability('measure_battery', CLUSTER.POWER_CONFIGURATION, {
      get: 'batteryPercentageRemaining',
      getParser: parseBatteryPercentage,
      reportParser: parseBatteryPercentage,
      report: 'batteryPercentageRemaining',
      getOpts: REPORTING_OPTS,
    });
  }

  // A wired Emma (powered via OpenTherm) has no battery and reports 0% or an
  // invalid value. The battery capability is not part of the driver manifest, so
  // a wired unit never shows "battery empty" while pairing. It is only added when
  // the device reports a real battery, and removed again from older pairings
  // that still have it.
  // Some units report a battery level although they have no batteries. For those,
  // the device setting "hide_battery" removes the capability and keeps it away.
  async _updateBatterySupport(hideBattery = this.getSetting('hide_battery')) {
    if (hideBattery) {
      await this._removeBatteryCapability('hidden in the device settings');
      return;
    }

    let attrs;
    try {
      const endpoint = this.getClusterEndpoint(CLUSTER.POWER_CONFIGURATION);
      if (endpoint === undefined || endpoint === null) return;

      attrs = await this.zclNode
        .endpoints[endpoint]
        .clusters[CLUSTER.POWER_CONFIGURATION.NAME]
        .readAttributes(['batteryPercentageRemaining', 'batteryVoltage']);
    } catch (err) {
      // Device unreachable or attribute unsupported: keep the current state.
      this.error('Failed to read battery attributes', err);
      // Older pairings that already have the capability keep working as before.
      this._registerMeasureBattery();
      return;
    }

    this.log('Battery attributes', attrs);
    const percentage = parseBatteryPercentage(attrs.batteryPercentageRemaining);
    const voltage = attrs.batteryVoltage;
    const hasVoltage = typeof voltage === 'number' && voltage > 0 && voltage < 255;
    const hasBattery = (percentage !== null && percentage > 0) || hasVoltage;

    if (!hasBattery) {
      await this._removeBatteryCapability('no battery reported (wired power)');
      return;
    }

    if (!this.hasCapability('measure_battery')) {
      this.log('Battery reported, adding measure_battery');
      await this.addCapability('measure_battery');
    }
    await this.setEnergy({ batteries: ['AA', 'AA'] })
      .catch((err) => this.error('Failed to set batteries', err));
    this._registerMeasureBattery();

    if (percentage !== null) {
      await this.setCapabilityValue('measure_battery', percentage);
    }
  }

  async _removeBatteryCapability(reason) {
    if (!this.hasCapability('measure_battery')) return;
    this.log(`Removing measure_battery: ${reason}`);
    await this.removeCapability('measure_battery');
    // Allow the capability to be registered again when it is shown later.
    this._batteryRegistered = false;
  }

  _configureReporting() {
    this.configureAttributeReporting([
      {
        endpointId: 1,
        cluster: CLUSTER.THERMOSTAT,
        attributeName: HEATING_SETPOINT,
        minInterval: 0,
        maxInterval: 300,
        minChange: 10,
      },
      {
        endpointId: 1,
        cluster: CLUSTER.THERMOSTAT,
        attributeName: COOLING_SETPOINT,
        minInterval: 0,
        maxInterval: 300,
        minChange: 10,
      },
      {
        endpointId: 1,
        cluster: CLUSTER.THERMOSTAT,
        attributeName: 'systemMode',
        minInterval: 0,
        maxInterval: 300,
        minChange: 0,
      },
    ])
      .catch((err) => this.error('Failed to configure thermostat reporting', err))
      // A separate request, so the reports above keep working if the Emma refuses this one.
      .then(() => this.configureAttributeReporting([
        {
          endpointId: 1,
          cluster: CLUSTER.THERMOSTAT,
          attributeName: 'thermostatRunningState',
          minInterval: 1,
          maxInterval: 870,
        },
      ]))
      .catch((err) => this.error('Failed to configure heat demand reporting', err));

    // Humidity and battery reporting are configured by the device itself,
    // no additional configuration needed (device rejects INVALID_VALUE).
  }

  async _readInitialState() {
    try {
      const attrs = await this._getThermostatCluster().readAttributes([
        'systemMode',
        HEATING_SETPOINT,
        COOLING_SETPOINT,
      ]);

      if (attrs.systemMode !== undefined) {
        const mode = parseSystemMode(attrs.systemMode);
        if (mode) {
          this._currentMode = mode;
          await this.setCapabilityValue('thermostat_mode', mode);
        }
      }

      const setpoint = attrs[this._getActiveSetpointAttribute()];
      if (setpoint !== undefined) {
        await this.setCapabilityValue('target_temperature', parseTemperature(setpoint));
      }
    } catch (err) {
      this.error('Failed to read initial state', err);
    }
  }

  async _readActiveSetpoint() {
    try {
      const attribute = this._getActiveSetpointAttribute();
      const result = await this._getThermostatCluster().readAttributes([attribute]);
      const value = result[attribute];

      if (value !== undefined) {
        await this.setCapabilityValue('target_temperature', parseTemperature(value));
      }
    } catch (err) {
      this.error('Failed to read active setpoint', err);
    }
  }

  /**
   * Show an outdoor temperature and weather icon on the Emma's home screen.
   * @param {number} temperature °C, -50 to 49 (the Emma display shows 49 at most)
   * @param {string} icon one of the keys of WEATHER_ICONS
   */
  async setOutdoorWeather(temperature, icon) {
    if (typeof temperature !== 'number' || !Number.isFinite(temperature)) {
      throw new Error('Invalid outdoor temperature');
    }
    if (!Object.prototype.hasOwnProperty.call(WEATHER_ICONS, icon)) {
      throw new Error(`Unknown weather icon: ${icon}`);
    }
    const value = Math.round(Math.min(49, Math.max(-50, temperature)) * 100);
    this._outdoor = { value, icon, ts: Date.now() };
    await this._writeOutdoorWeather();
    this._scheduleOutdoorResend();
    this._notifyWidgets();
  }

  async _writeOutdoorWeather() {
    if (!this._outdoor) return;
    // Both attributes are Plugwise-specific (same manufacturer code), so one write frame.
    await this._getThermostatCluster().writeAttributes({
      plugwiseOutdoorTemp: this._outdoor.value,
      plugwiseWeatherIcon: this._outdoor.icon,
    });
  }

  // Tells the dashboard widgets that something changed, so they read the state again.
  _notifyWidgets() {
    Promise.resolve(this.homey.api.realtime('emma_changed', null))
      .catch((err) => this.error('Failed to update the widgets', err));
  }

  async setCapabilityValue(capabilityId, value) {
    const changed = WIDGET_CAPABILITIES.includes(capabilityId) && this.getCapabilityValue(capabilityId) !== value;
    await super.setCapabilityValue(capabilityId, value);
    if (changed) this._notifyWidgets();
  }

  // Everything a dashboard widget shows.
  getWidgetState() {
    const { min = 0, max = 30, step = 0.5 } = this.getCapabilityOptions('target_temperature') || {};
    const outdoor = this._outdoor && Date.now() - this._outdoor.ts <= OUTDOOR_KEEP_MS
      ? { temperature: Math.round(this._outdoor.value / 100), icon: this._outdoor.icon }
      : null;

    return {
      found: true,
      available: this.getAvailable(),
      name: this.getName(),
      target: this.getCapabilityValue('target_temperature'),
      temperature: this.getCapabilityValue('measure_temperature'),
      humidity: this.hasCapability('measure_humidity') ? this.getCapabilityValue('measure_humidity') : null,
      mode: this.getCapabilityValue('thermostat_mode'),
      demand: this._demand,
      min,
      max,
      step,
      outdoor,
    };
  }

  // Unlike the capability listeners, these wait for the Emma, so a widget can show that a change failed.
  async setTargetFromWidget(value) {
    const { min, max } = this.getWidgetState();
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      throw new Error('Invalid target temperature');
    }
    await this._getThermostatCluster()
      .writeAttributes({ [this._getActiveSetpointAttribute()]: Math.round(value * 100) });
    await this.setCapabilityValue('target_temperature', value);
  }

  async setModeFromWidget(mode) {
    if (!WIDGET_MODES.includes(mode)) throw new Error('Invalid mode');
    await this._getThermostatCluster().writeAttributes({ systemMode: SYSTEM_MODE[mode] });
    this._currentMode = mode;
    await this.setCapabilityValue('thermostat_mode', mode);
    if (mode !== 'off') await this._readActiveSetpoint();
  }

  _scheduleOutdoorResend() {
    if (this._outdoorTimer) this.homey.clearInterval(this._outdoorTimer);
    this._outdoorTimer = this.homey.setInterval(() => {
      if (!this._outdoor || Date.now() - this._outdoor.ts > OUTDOOR_KEEP_MS) {
        this.homey.clearInterval(this._outdoorTimer);
        this._outdoorTimer = null;
        return;
      }
      this._writeOutdoorWeather().catch((err) => this.error('Failed to re-send outdoor weather', err));
    }, OUTDOOR_RESEND_MS);
  }

  onDeleted() {
    if (this._outdoorTimer) this.homey.clearInterval(this._outdoorTimer);
    if (this._demandTimer) this.homey.clearInterval(this._demandTimer);
  }

  async onSettings({ newSettings, changedKeys }) {
    if (changedKeys.includes('hide_battery')) {
      this._updateBatterySupport(newSettings.hide_battery)
        .catch((err) => this.error('Failed to update battery support', err));
    }

    if (changedKeys.includes('temperature_calibration')) {
      try {
        await this._getThermostatCluster().writeAttributes({
          localTemperatureCalibration: Math.round(newSettings.temperature_calibration * 10),
        });
      } catch (err) {
        this.error('Failed to write temperature calibration', err);
      }
    }
  }

}

module.exports = EmmaDevice;
