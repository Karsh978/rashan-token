const mongoose = require('mongoose');
const counterSchema = new mongoose.Schema({
    id: { type: String, required: true },
    seq: { type: Number, default: 0 },
    date: { type: String, required: true }
});
module.exports = mongoose.model('Counter', counterSchema);