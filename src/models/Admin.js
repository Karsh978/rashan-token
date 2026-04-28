const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
    username: { type: String, unique: true, required: true },
    password: { type: String, required: true }, // यह एन्क्रिप्टेड रहेगा
    shopName: String,
    shopID: String,
      isShopOpen: { type: Boolean, default: true }
});

module.exports = mongoose.model('Admin', adminSchema);