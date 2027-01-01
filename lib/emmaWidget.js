'use strict';

// Shared backend for both dashboard widgets (widgets/*/api.js).

const DRIVER_ID = 'emma';

// The ID Homey uses for a device, the same one the widget gets from Homey.getDeviceIds().
// getId() is not in the public SDK documentation, so check that it exists.
function getHomeyDeviceId(device) {
  return typeof device.getId === 'function' ? device.getId() : device.__id;
}

// Finds the selected Emma. With only one Emma there is nothing to choose.
function findDevice(homey, deviceId) {
  const devices = homey.drivers.getDriver(DRIVER_ID).getDevices();
  const match = devices.find((device) => getHomeyDeviceId(device) === deviceId);
  if (match) return match;
  return devices.length === 1 ? devices[0] : null;
}

function requireDevice(homey, deviceId) {
  const device = findDevice(homey, deviceId);
  if (!device) throw new Error('Emma not found');
  return device;
}

module.exports = {

  // eslint-disable-next-line require-await
  async getState({ homey, query }) {
    const device = findDevice(homey, query.deviceId);
    return device ? device.getWidgetState() : { found: false };
  },

  async setTarget({ homey, body }) {
    const device = requireDevice(homey, body.deviceId);
    await device.setTargetFromWidget(body.value);
    return device.getWidgetState();
  },

  async setMode({ homey, body }) {
    const device = requireDevice(homey, body.deviceId);
    await device.setModeFromWidget(body.mode);
    return device.getWidgetState();
  },

};
