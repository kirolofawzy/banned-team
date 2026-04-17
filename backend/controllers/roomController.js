const { client } = require('../redisClient');

const getRooms = async (req, res) => {
    try {
        const keys = await client.keys('room:*');
        if (keys.length === 0) return res.json([]);
        
        const roomsToFetch = keys.map(key => client.hGetAll(key));
        const rooms = await Promise.all(roomsToFetch);
        
        res.status(200).json(rooms);
    } catch (err) {
        console.error('Fetch rooms error:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = { getRooms };
