const { client } = require('../redisClient');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-now';

const register = async (req, res) => {
    try {
        const { id, name, password, role } = req.body;

        if (!id || !name || !password || !role) {
            return res.status(400).json({ error: 'All fields are required.' });
        }

        // Numeric ID validation
        if (!/^\d+$/.test(id)) {
            return res.status(400).json({ error: 'Unique ID must be strictly numeric.' });
        }

        const allowedRoles = ['employee', 'secretary'];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({ error: 'Invalid role.' });
        }

        const userKey = `user:${id}`;
        
        // Check if user already exists
        const existingUser = await client.hGet(userKey, 'id');
        if (existingUser) {
            return res.status(409).json({ error: 'User ID already exists.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Store user with pending status
        await client.hSet(userKey, {
            id,
            name,
            password: hashedPassword,
            role,
            status: 'pending' // Admin must approve
        });

        res.status(201).json({ message: 'Registration successful! Your account is pending admin approval.' });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const login = async (req, res) => {
    try {
        const { id, name, password } = req.body;

        if (!id || !name || !password) {
            return res.status(400).json({ error: 'ID, name, and password are required.' });
        }

        const userKey = `user:${id}`;
        const user = await client.hGetAll(userKey);

        if (!user || Object.keys(user).length === 0) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        if (user.name !== name) {
            return res.status(401).json({ error: 'Invalid name associated with this ID.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials.' });
        }

        if (user.status === 'pending') {
            return res.status(403).json({ error: 'Your account is pending admin approval.' });
        }

        // Exclude password from the payload
        const { password: _, ...userData } = user;

        const token = jwt.sign(
            { id: user.id, role: user.role, name: user.name },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.status(200).json({
            message: 'Login successful.',
            token,
            user: userData
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

module.exports = { register, login };
