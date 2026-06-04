const mqtt = require('mqtt');
const client = mqtt.connect('mqtt://broker.hivemq.com');

client.on('connect', () => {

  setInterval(() => {

    const speed = Math.floor(Math.random()*220);

    client.publish('vehicle/speed', speed.toString());

    console.log('Speed:', speed);

  },1000);

});