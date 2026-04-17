const { client } = require('../redisClient');
const crypto = require('crypto');

const createBooking = async (req, res) => {
    try {
        const { roomId, date, timeSlot, metadata } = req.body;
        const user = req.user; // from middleware
        
        if (!roomId || !date || !timeSlot) {
            return res.status(400).json({ error: 'roomId, date, and timeSlot are required.' });
        }

        // 1. Time Constraint Logic
        // date format string "YYYY-MM-DD", timeSlot "HH:00-HH:00" e.g., "09:00-10:00"
        const [startHourStr] = timeSlot.split('-');
        const startHour = parseInt(startHourStr, 10);
        
        // Ensure local hours map to UTC reasonably for the engine
        const bookingDateObj = new Date(`${date}T${startHourStr.padStart(2, '0')}:00:00`);
        const now = new Date();
        const diffMs = bookingDateObj - now;
        const diffHours = diffMs / (1000 * 60 * 60);

        if (diffHours < 0) {
            return res.status(400).json({ error: 'Cannot book in the past.' });
        }

        let status = 'pending'; // default
        let isAkram = false;

        if (user.id === '22100') {
            // Admin Override (Akram)
            isAkram = true;
        } else {
            // Apply Constraints
            if (user.role === 'employee' && diffHours < 24) {
                return res.status(403).json({ error: 'Employees cannot book less than 24 hours in advance.' });
            }
            if (user.role === 'secretary' && diffHours < 48) {
                return res.status(403).json({ error: 'Secretaries cannot book less than 48 hours in advance.' });
            }
        }

        // Fetch room info
        const room = await client.hGetAll(`room:${roomId}`);
        if (!room || !room.id) {
            return res.status(404).json({ error: 'Room not found.' });
        }

        if (isAkram) {
            if (room.type === 'simple') {
                status = 'approved';
            } else if (room.type === 'variable') {
                status = 'pending_faisel';
            }
        }

        // 2. Zero-Conflict Engine (SETNX)
        const lockKey = `booking_lock:${roomId}:${date}:${timeSlot}`;
        // Sets key with a value 'locked', NX option ensures it only sets if not exists
        const lockAcquired = await client.set(lockKey, user.id, { NX: true });

        if (!lockAcquired) {
            return res.status(409).json({ error: 'Conflict: Room is already booked for this time slot.' });
        }

        // 3. Create Booking Record
        const bookingId = crypto.randomUUID();
        const bookingKey = `booking:${bookingId}`;

        await client.hSet(bookingKey, {
            id: bookingId,
            userId: user.id,
            roomId,
            date,
            timeSlot,
            status,
            metadata: metadata ? JSON.stringify(metadata) : '',
            createdAt: now.toISOString()
        });

        // Add to user bookings set
        await client.sAdd(`user_bookings:${user.id}`, bookingId);
        // Add to room bookings set
        await client.sAdd(`room_bookings:${roomId}`, bookingId);

        return res.status(201).json({ 
            message: 'Booking request registered securely.',
            booking: { id: bookingId, status }
        });

    } catch (err) {
        console.error('Booking Engine Error:', err);
        return res.status(500).json({ error: 'Internal Booking Engine Failure' });
    }
};

const getUserBookings = async (req, res) => {
    try {
        const userId = req.user.id;
        const bookingIds = await client.sMembers(`user_bookings:${userId}`);
        
        if (bookingIds.length === 0) return res.json([]);

        const bookingsToFetch = bookingIds.map(id => client.hGetAll(`booking:${id}`));
        const bookings = await Promise.all(bookingsToFetch);

        res.json(bookings);
    } catch (err) {
        res.status(500).json({ error: 'Could not fetch bookings' });
    }
}

module.exports = { createBooking, getUserBookings };
