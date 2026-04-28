const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
    phoneNumber: { type: String, unique: true },
    step: { type: String, default: 'START' },
    cardNo: String,
    language: { type: String, default: 'hi' }
}, { timestamps: true }); // Isse 'updatedAt' apne aap ban jayega
module.exports = mongoose.model('UserSession', sessionSchema);