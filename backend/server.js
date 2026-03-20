const express = require('express');
const cors = require('cors');
require('dotenv').config();

const productionRoutes = require('./routes/production');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/production', productionRoutes);

// Basic healthcheck
app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

// Setup DB connection listener
const db = require('./db');
db.getConnection()
    .then((conn) => {
        console.log('Database connected successfully');
        conn.release();
    })
    .catch((err) => {
        console.error('Failed to connect to the database:', err.message);
    });

app.listen(PORT, () => {
    console.log(`Backend server is running on http://localhost:${PORT}`);
});
