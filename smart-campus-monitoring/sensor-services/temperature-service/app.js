const mqtt = require('mqtt');
const { v4: uuidv4 } = require('uuid');

class TemperatureSensorService {
    constructor() {
        this.clientId = `temp-sensor-${uuidv4()}`;
        this.sensors = this.initializeSensors();
        this.setupMQTTConnection();
    }

    initializeSensors() {
        const buildings = ['engineering', 'library', 'admin'];
        const sensors = [];
        
        buildings.forEach(building => {
            for (let floor = 1; floor <= 3; floor++) {
                for (let room = 1; room <= 4; room++) {
                    sensors.push({
                        id: uuidv4(),
                        building: building,
                        floor: floor,
                        room: `room${floor}0${room}`,
                        baseTemp: 22 + Math.random() * 6, // 22-28°C base
                        status: 'active'
                    });
                }
            }
        });
        
        console.log(`🌡️  Initialized ${sensors.length} temperature sensors`);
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
            console.log(`🚀 Temperature Service connected to MQTT: ${brokerUrl}`);
            this.startSensorReadings();
        });

        this.client.on('error', (error) => {
            console.error('❌ MQTT Error:', error);
        });
    }

    generateReading(sensor) {
        const hour = new Date().getHours();
        const dailyCycle = 4 * Math.sin((hour - 6) * Math.PI / 12);
        const randomVariation = (Math.random() - 0.5) * 3;
        
        let temperature = sensor.baseTemp + dailyCycle + randomVariation;
        
        // Simulate alert conditions (5% chance)
        if (Math.random() < 0.05) {
            temperature = 29 + Math.random() * 8; // 29-37°C for alerts
        }
        
        return Math.round(temperature * 10) / 10;
    }

    publishSensorData(sensor, temperature) {
        const topic = `campus/${sensor.building}/floor${sensor.floor}/${sensor.room}/temperature/celsius`;
        
        const payload = {
            sensor_id: sensor.id,
            building: sensor.building,
            floor: sensor.floor,
            room: sensor.room,
            value: temperature,
            unit: 'celsius',
            timestamp: new Date().toISOString(),
            status: sensor.status,
            service: 'temperature-service'
        };

        this.client.publish(topic, JSON.stringify(payload), { qos: 1 }, (error) => {
            if (!error) {
                console.log(`📡 ${topic} = ${temperature}°C`);
            }
        });
    }

    startSensorReadings() {
        console.log('🌡️  Starting temperature sensor readings...');
        
        // Initial readings
        this.sensors.forEach((sensor, index) => {
            setTimeout(() => {
                const temperature = this.generateReading(sensor);
                this.publishSensorData(sensor, temperature);
            }, index * 100); // Stagger initial readings
        });

        // Regular readings every 30 seconds
        setInterval(() => {
            this.sensors.forEach(sensor => {
                if (sensor.status === 'active') {
                    const jitter = Math.random() * 5000; // 0-5 second jitter
                    setTimeout(() => {
                        const temperature = this.generateReading(sensor);
                        this.publishSensorData(sensor, temperature);
                    }, jitter);
                }
            });
        }, 30000);

        // Simulate occasional sensor maintenance
        setInterval(() => {
            if (Math.random() < 0.02) { // 2% chance per minute
                const randomSensor = this.sensors[Math.floor(Math.random() * this.sensors.length)];
                randomSensor.status = randomSensor.status === 'active' ? 'maintenance' : 'active';
                console.log(`🔧 Sensor ${randomSensor.building}/${randomSensor.room}: ${randomSensor.status}`);
            }
        }, 60000);
    }
}

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('🛑 Temperature service shutting down...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 Temperature service shutting down...');
    process.exit(0);
});

// Start service
console.log('🚀 Starting Temperature Sensor Service...');
new TemperatureSensorService();
