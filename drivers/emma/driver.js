'use strict';

const Homey = require('homey');

class EmmaDriver extends Homey.Driver {

  onInit() {
    this.homey.flow.getActionCard('set_outdoor_weather')
      .registerRunListener(async ({ device, temperature, icon }) => {
        await device.setOutdoorWeather(temperature, icon);
      });

    this.homey.flow.getConditionCard('is_heating')
      .registerRunListener(({ device }) => device.isHeating());
    this.homey.flow.getConditionCard('is_cooling')
      .registerRunListener(({ device }) => device.isCooling());

    this.log('EmmaDriver has been initialized');
  }

}

module.exports = EmmaDriver;
