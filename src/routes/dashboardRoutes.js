const express = require('express');
const router = express.Router();
const Token = require('../models/Token');
const whatsappService = require('../services/whatsappService');
const Counter = require('../models/Counter'); 
const Admin = require('../models/Admin');
const ValidCard = require('../models/ValidCard');
// --- AUTH MIDDLEWARE ---
const authMiddleware = (req, res, next) => {
    if (req.session && req.session.adminId) {
        next(); 
    } else {
        res.status(401).json({ error: "Pehle Login karein!" });
    }
};

// --- ROUTES ---

// 1. GET Tokens (Ab ye date ke hisab se data layega)
router.get('/tokens', authMiddleware, async (req, res) => {
    try {
        // Agar query mein date hai toh wo lo, nahi toh Aaj ki date
        const selectedDate = req.query.date || new Date().toISOString().split('T')[0];
        const tokens = await Token.find({ date: selectedDate }).sort({ tokenNumber: 1 });
        res.json(tokens);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/complete-token/:id', async (req, res) => {
    const { items } = req.body;
    const token = await Token.findByIdAndUpdate(req.params.id, { 
        status: 'Completed',
        items: items,
        receiptId: "REC" + Math.floor(1000 + Math.random() * 9000)
    }, { new: true });

    // व्हाट्सएप पर डिजिटल रसीद भेजें
    let receiptMsg = `🧾 *Digital Ration Receipt* 🧾\n\n`;
    receiptMsg += `🌾 Gehu: ${items.wheat === 'Pending' ? '❌ PENDING' : '✅ Received'}\n`;
    receiptMsg += `🍚 Chawal: ${items.rice === 'Pending' ? '❌ PENDING' : '✅ Received'}\n`;
    receiptMsg += `🍬 Cheeni: ${items.sugar === 'Pending' ? '❌ PENDING' : '✅ Received'}\n\n`;
    receiptMsg += `🎫 Receipt ID: *${token.receiptId}*\n\nअगर कोटेदार बाद में मना करे, तो यह रसीद दिखाएं।`;

    await whatsappService.sendMessage(token.phoneNumber, receiptMsg);
    res.json({ success: true });
});

// 3. UNDO Token Status (Completed se wapas Pending karne ke liye)
router.post('/undo-token/:id', authMiddleware, async (req, res) => {
    try {
        await Token.findByIdAndUpdate(req.params.id, { status: 'Pending' });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 1. एक-एक करके नंबर ऐड करना
router.post('/add-valid-card', async (req, res) => {
    try {
        const { cardNo, name } = req.body;
        await ValidCard.create({ rationCardNo: cardNo, holderName: name });
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: "Card pehle se exist karta hai ya galat hai." });
    }
});

// 2. पूरी लिस्ट चेक करना (सिर्फ कोटेदार के लिए)
router.get('/valid-cards', async (req, res) => {
    const cards = await ValidCard.find();
    res.json(cards);
});

// 4. Report Download (Chuni gayi date ke hisab se)
router.get('/download-report', authMiddleware, async (req, res) => {
    try {
        const selectedDate = req.query.date || new Date().toISOString().split('T')[0];
        const tokens = await Token.find({ date: selectedDate }).sort({ tokenNumber: 1 });

        let csvContent = "Token No,Ration Card,Slot,Status\n";
        tokens.forEach(t => {
            csvContent += `${t.tokenNumber},${t.rationCardNo},${t.slot},${t.status}\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=Rashan_Report_${selectedDate}.csv`);
        res.status(200).send(csvContent);
    } catch (error) {
        res.status(500).send("Report generation error");
    }
});

// 5. Manual Token Entry
router.post('/manual-token', authMiddleware, async (req, res) => {
    try {
        const { cardNo, slot, date } = req.body;
        const targetDate = date || new Date().toISOString().split('T')[0];

        const counter = await Counter.findOneAndUpdate(
            { id: "token_counter", date: targetDate },
            { $inc: { seq: 1 } },
            { new: true, upsert: true }
        );

        await Token.create({
            phoneNumber: "OFFLINE",
            rationCardNo: cardNo,
            tokenNumber: counter.seq,
            slot: slot,
            date: targetDate,
            status: 'Pending'
        });

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 6. Shop Status Toggle
router.post('/toggle-shop', authMiddleware, async (req, res) => {
    try {
        const admin = await Admin.findOne();
        admin.isShopOpen = !admin.isShopOpen;
        await admin.save();
        res.json({ success: true, isOpen: admin.isShopOpen });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 7. Broadcast Message (Chuni gayi date ke hisab se)
router.post('/broadcast', authMiddleware, async (req, res) => {
    try {
        const { message, date } = req.body;
        const targetDate = date || new Date().toISOString().split('T')[0];
        
        if (!message) return res.status(400).json({ error: "Message khali hai!" });

        const customers = await Token.find({ date: targetDate }).distinct('phoneNumber');

        for (let phone of customers) {
            if (phone !== "OFFLINE") {
                const broadcastMsg = `📢 *Dukan ki Suchna* 📢\n\n${message}`;
                await whatsappService.sendMessage(phone, broadcastMsg);
            }
        }

        res.json({ success: true, count: customers.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 8. Shop Current Status
router.get('/shop-status', async (req, res) => {
    const admin = await Admin.findOne();
    res.json({ isOpen: admin ? admin.isShopOpen : true });
});

module.exports = router;