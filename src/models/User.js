const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    phoneNumber: { type: String, required: true, unique: true },
    step: { type: String, default: 'START' }, // START, AWAITING_CARD, AWAITING_SLOT
    rationCardNo: String,
    lastToken: Number
});

module.exports = mongoose.model('User', userSchema);