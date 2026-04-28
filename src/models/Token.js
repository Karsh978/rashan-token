const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
    phoneNumber: String,
    rationCardNo: String,
    tokenNumber: Number,
    slot: String,
    date: { type: String, default: () => new Date().toISOString().split('T')[0] }, // Sirf aaj ki date (YYYY-MM-DD)
     status: { type: String, default: 'Pending' },
      notified: { type: Boolean, default: false },

       items: {
        wheat: { type: String, default: 'Received' },
        rice: { type: String, default: 'Received' },
        sugar: { type: String, default: 'Received' }
    },
    receiptId: String // पक्का डिजिटल सबूत
});

module.exports = mongoose.model('Token', tokenSchema);