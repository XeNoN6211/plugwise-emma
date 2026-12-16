'use strict';

const Homey = require('homey');
const { Cluster } = require('zigbee-clusters');
const { PlugwiseThermostatCluster } = require('./lib/PlugwiseThermostatCluster');

// Replace the standard thermostat cluster with one that also knows the
// Plugwise-specific attributes (outdoor temperature and weather icon on the display).
Cluster.addCluster(PlugwiseThermostatCluster);

module.exports = class PlugwiseApp extends Homey.App {

  async onInit() {
    this.log('Plugwise app has been initialized');
  }

};
