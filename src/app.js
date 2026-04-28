require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session'); // Session zaroori hai
const path = require('path');

const webhookRoutes = require('./routes/webhookRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const authRoutes = require('./routes/authRoutes'); // Ye line check karo

const app = express();
app.use(express.json());

// Session Middleware
app.use(session({
    secret: 'rashan_secret_key_123',
    resave: false,
    saveUninitialized: true
}));

// Static Files (Frontend)
app.use(express.static('public'));
app.use('/tickets', express.static(path.join(__dirname, 'public/tickets')));

// Database Connection
mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log("MongoDB Connected Successfully! ✅"))
    .catch(err => console.log("DB Connection Error: ", err));

// --- ROUTES ---
app.use('/webhook', webhookRoutes);
app.use('/api', dashboardRoutes);
app.use('/auth', authRoutes); // Ye line check karo

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));