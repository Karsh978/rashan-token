const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const bcrypt = require('bcrypt');

// 1. LOGIN API
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ username });

    if (admin && await bcrypt.compare(password, admin.password)) {
        req.session.adminId = admin._id; // लॉगिन सफल! सेशन में ID डाल दी
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: "Galat Username ya Password!" });
    }
});

// 2. LOGOUT API
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login.html');
});

module.exports = router;