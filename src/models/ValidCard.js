const mongoose = require('mongoose');

const validCardSchema = new mongoose.Schema({
    rationCardNo: { type: String, unique: true, required: true },
    holderName: String // दुकानदार की पहचान के लिए
});

module.exports = mongoose.model('ValidCard', validCardSchema);