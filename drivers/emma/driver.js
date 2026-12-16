'use strict';

const Homey = require('homey');

class EmmaDriver extends Homey.Driver {

  async onInit() {
    this.homey.flow.getActionCard('set_outdoor_weather')
      .registerRunListener(async ({ device, temperature, icon }) => {
        await device.setOutdoorWeather(temperature, icon);
      });

    this.log('EmmaDriver has been initialized');
  }

}

module.exports = EmmaDriver;
