const { createClient } = require('redis');
const bcrypt = require('bcrypt');

const client = createClient({
    username: 'default',
    password: 'Dd3Zy1hSKMAImla4IxnoBh3sjBAqSnDA',
    socket: {
        host: 'redis-13838.c16.us-east-1-3.ec2.cloud.redislabs.com',
        port: 13838
    }
});

client.on('error', err => console.log('Redis Client Error', err));

let isConnected = false;

const connectDB = async () => {
    if (isConnected) return;
    try {
        await client.connect();
        isConnected = true;
        console.log('✅ Connected to Redis Database');
        await seedRootUsers();
        await seedRooms();
    } catch (error) {
        console.error('❌ Redis Connection Failed:', error);
    }
};

const seedRootUsers = async () => {
    try {
        const akramExists = await client.hGet('user:22100', 'id');
        if (!akramExists) {
            const hashedAkramPw = await bcrypt.hash('123', 10);
            await client.hSet('user:22100', {
                id: '22100',
                name: 'akram',
                password: hashedAkramPw,
                role: 'admin',
                status: 'approved'
            });
            console.log('✅ Seeded Admin User: Akram');
        }

        const faiselExists = await client.hGet('user:221000', 'id');
        if (!faiselExists) {
            const hashedFaiselPw = await bcrypt.hash('1234', 10);
            await client.hSet('user:221000', {
                id: '221000',
                name: 'faisel',
                password: hashedFaiselPw,
                role: 'branch_manager',
                status: 'approved'
            });
            console.log('✅ Seeded Branch Manager: Faisel');
        }
    } catch (err) {
        console.error('Error seeding root users:', err);
    }
};

const seedRooms = async () => {
    try {
        const rooms = [
            { id: '101', name: 'Conference Room Alpha', type: 'simple' },
            { id: '102', name: 'Meeting Room Beta', type: 'simple' },
            { id: '201', name: 'Main Lecture Hall', type: 'variable' },
            { id: '202', name: 'Auditorium', type: 'variable' }
        ];

        for (const room of rooms) {
            const exists = await client.hGet(`room:${room.id}`, 'id');
            if (!exists) {
                await client.hSet(`room:${room.id}`, room);
                console.log(`✅ Seeded Room: ${room.name} (${room.type})`);
            }
        }
    } catch (err) {
        console.error('Error seeding rooms:', err);
    }
};

module.exports = { client, connectDB };
