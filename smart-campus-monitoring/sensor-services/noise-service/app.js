const mqtt = require('mqtt');
const { v4: uuidv4 } = require('uuid');

class NoiseSensorService {
    constructor() {
        this.clientId = `noise-sensor-${uuidv4()}`;
        this.sensors = this.initializeSensors();
        this.setupMQTTConnection();
    }

    initializeSensors() {
        const buildings = ['engineering', 'library', 'admin'];
        const sensors = [];
        
        buildings.forEach(building => {
            for (let floor = 1; floor <= 3; floor++) {
                for (let room = 1; room <= 4; room++) {
                    let baseNoise;
                    if (building === 'library') baseNoise = 30 + Math.random() * 10; // Quieter
                    else if (building === 'engineering') baseNoise = 40 + Math.random() * 15; // Noisier
                    else baseNoise = 35 + Math.random() * 12; // Medium
                    
                    sensors.push({
                        id: uuidv4(),
                        building: building,
                        floor: floor,
                        room: `room${floor}0${room}`,
                        baseNoise: baseNoise,
                        status: 'active'
                    });
                }
            }
        });
        
        console.log(`🔊 Initialized ${sensors.length} noise sensors`);
        return sensors;
    }

    setupMQTTConnection() {
        const brokerUrl = `mqtt://${process.env.MQTT_BROKER || 'localhost'}:1883`;
        
        this.client = mqtt.connect(brokerUrl, {
            clientId: this.clientId,
            username: process.env.MQTT_USERNAME || 'admin',
            password: process.env.MQTT_PASSWORD || 'campus123',
            keepalive: 60,
            reconnectPeriod: 1000
        });

        this.client.on('connect', () => {
            console.log(`🚀 Noise Service connected to MQTT: ${brokerUrl}`);
            this.startSensorReadings();
        });

        this.client.on('error', (error) => {
            console.error('❌ MQTT Error:', error);
        });
    }

    generateReading(sensor) {
        const hour = new Date().getHours();
        let noise = sensor.baseNoise;
        
        // More noise during working hours
        if (hour >= 8 && hour <= 17) {
            noise += 5 + Math.random() * 15;
        } else if (hour >= 18 && hour <= 22) {
            noise += Math.random() * 10;
        } else {
            noise -= Math.random() * 5; // Quieter at night
        }
        
        // Random variation
        noise += (Math.random() - 0.5) * 8;
        noise = Math.max(20, Math.min(95, noise));
        
        // Simulate alert conditions (5% chance)
        if (Math.random() < 0.05) {
            noise = 70 + Math.random() * 25; // 70-95 dB for alerts
        }
        
        return Math.round(noise);
    }

    publishSensorData(sensor, noise) {
        const topic = `campus/${sensor.building}/floor${sensor.floor}/${sensor.room}/noise/decibels`;
        
        const payload = {
            sensor_id: sensor.id,
            building: sensor.building,
            floor: sensor.floor,
            room: sensor.room,
            value: noise,
            unit: 'decibels',
            timestamp: new Date().toISOString(),
            status: sensor.status,
            service: 'noise-service'
        };

        this.client.publish(topic, JSON.stringify(payload), { qos: 1 }, (error) => {
            if (!error) {
                console.log(`📡 ${topic} = ${noise} dB`);
            }
        });
    }

    startSensorReadings() {
        console.log('🔊 Starting noise sensor readings...');
        
        this.sensors.forEach((sensor, index) => {
            setTimeout(() => {
                const noise = this.generateReading(sensor);
                this.publishSensorData(sensor, noise);
            }, index * 110);
        });

        setInterval(() => {
            this.sensors.forEach(sensor => {
                if (sensor.status === 'active') {
                    const jitter = Math.random() * 7000;
                    setTimeout(() => {
                        const noise = this.generateReading(sensor);
                        this.publishSensorData(sensor, noise);
                    }, jitter);
                }
            });
        }, 35000);
    }
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));

console.log('🚀 Starting Noise Sensor Service...');
new NoiseSensorService();
