const mqtt = require('mqtt');
const { v4: uuidv4 } = require('uuid');

class HumiditySensorService {
    constructor() {
        this.clientId = `humidity-sensor-${uuidv4()}`;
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
                        baseHumidity: 45 + Math.random() * 20, // 45-65% base
                        status: 'active'
                    });
                }
            }
        });
        
        console.log(`💧 Initialized ${sensors.length} humidity sensors`);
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
            console.log(`🚀 Humidity Service connected to MQTT: ${brokerUrl}`);
            this.startSensorReadings();
        });

        this.client.on('error', (error) => {
            console.error('❌ MQTT Error:', error);
        });
    }

    generateReading(sensor) {
        const hour = new Date().getHours();
        let humidity = sensor.baseHumidity;
        
        // Daily humidity cycle (higher in morning/evening)
        const dailyCycle = 8 * Math.sin((hour - 6) * Math.PI / 12);
        humidity += dailyCycle;
        
        // Random variation
        humidity += (Math.random() - 0.5) * 10;
        
        // Simulate rainy days (10% chance)
        if (Math.random() < 0.1) {
            humidity += 15 + Math.random() * 15;
        }
        
        humidity = Math.max(25, Math.min(95, humidity));
        
        // Simulate alert conditions (6% chance)
        if (Math.random() < 0.06) {
            humidity = 70 + Math.random() * 25; // 70-95% for alerts
        }
        
        return Math.round(humidity);
    }

    publishSensorData(sensor, humidity) {
        const topic = `campus/${sensor.building}/floor${sensor.floor}/${sensor.room}/humidity/percentage`;
        
        const payload = {
            sensor_id: sensor.id,
            building: sensor.building,
            floor: sensor.floor,
            room: sensor.room,
            value: humidity,
            unit: 'percentage',
            timestamp: new Date().toISOString(),
            status: sensor.status,
            service: 'humidity-service'
        };

        this.client.publish(topic, JSON.stringify(payload), { qos: 1 }, (error) => {
            if (!error) {
                console.log(`📡 ${topic} = ${humidity}%`);
            }
        });
    }

    startSensorReadings() {
        console.log('💧 Starting humidity sensor readings...');
        
        this.sensors.forEach((sensor, index) => {
            setTimeout(() => {
                const humidity = this.generateReading(sensor);
                this.publishSensorData(sensor, humidity);
            }, index * 120);
        });

        setInterval(() => {
            this.sensors.forEach(sensor => {
                if (sensor.status === 'active') {
                    const jitter = Math.random() * 6000;
                    setTimeout(() => {
                        const humidity = this.generateReading(sensor);
                        this.publishSensorData(sensor, humidity);
                    }, jitter);
                }
            });
        }, 40000);
    }
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));

console.log('🚀 Starting Humidity Sensor Service...');
new HumiditySensorService();
