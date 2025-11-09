const mqtt = require('mqtt');
const { v4: uuidv4 } = require('uuid');

class AirQualitySensorService {
    constructor() {
        this.clientId = `airquality-sensor-${uuidv4()}`;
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
                        baseCO2: 400 + Math.random() * 200, // 400-600 ppm base
                        status: 'active'
                    });
                }
            }
        });
        
        console.log(`💨 Initialized ${sensors.length} air quality sensors`);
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
            console.log(`🚀 Air Quality Service connected to MQTT: ${brokerUrl}`);
            this.startSensorReadings();
        });

        this.client.on('error', (error) => {
            console.error('❌ MQTT Error:', error);
        });
    }

    generateReading(sensor) {
        const hour = new Date().getHours();
        let co2 = sensor.baseCO2;
        
        // Higher CO2 during working hours (more people)
        if (hour >= 9 && hour <= 17) {
            co2 += 100 + Math.random() * 300;
        } else {
            co2 += Math.random() * 100;
        }
        
        // Random variation
        co2 += (Math.random() - 0.5) * 100;
        co2 = Math.max(350, co2); // Minimum outdoor level
        
        // Simulate alert conditions (8% chance)
        if (Math.random() < 0.08) {
            co2 = 1000 + Math.random() * 1000; // 1000-2000 ppm for alerts
        }
        
        return Math.round(co2);
    }

    publishSensorData(sensor, co2) {
        const topic = `campus/${sensor.building}/floor${sensor.floor}/${sensor.room}/air_quality/co2_ppm`;
        
        const payload = {
            sensor_id: sensor.id,
            building: sensor.building,
            floor: sensor.floor,
            room: sensor.room,
            value: co2,
            unit: 'ppm',
            timestamp: new Date().toISOString(),
            status: sensor.status,
            service: 'air-quality-service'
        };

        this.client.publish(topic, JSON.stringify(payload), { qos: 1 }, (error) => {
            if (!error) {
                console.log(`📡 ${topic} = ${co2} ppm`);
            }
        });
    }

    startSensorReadings() {
        console.log('💨 Starting air quality sensor readings...');
        
        this.sensors.forEach((sensor, index) => {
            setTimeout(() => {
                const co2 = this.generateReading(sensor);
                this.publishSensorData(sensor, co2);
            }, index * 150);
        });

        setInterval(() => {
            this.sensors.forEach(sensor => {
                if (sensor.status === 'active') {
                    const jitter = Math.random() * 8000;
                    setTimeout(() => {
                        const co2 = this.generateReading(sensor);
                        this.publishSensorData(sensor, co2);
                    }, jitter);
                }
            });
        }, 45000);
    }
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));

console.log('🚀 Starting Air Quality Sensor Service...');
new AirQualitySensorService();
