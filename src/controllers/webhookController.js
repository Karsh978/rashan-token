const whatsappService = require('../services/whatsappService');
const Token = require('../models/Token');
const UserSession = require('../models/UserSession');
const Counter = require('../models/Counter');
const Admin = require('../models/Admin');
const ValidCard = require('../models/ValidCard'); 

const processedMessages = new Set();
const SLOT_LIMIT = 50; 

const verifyWebhook = (req, res) => {
    const challenge = req.query['hub.challenge'];
    const token = req.query['hub.verify_token'];
    if (token === process.env.VERIFY_TOKEN) res.status(200).send(challenge);
    else res.sendStatus(403);
};

// ... existing imports ...

// --- REFINED RECEIPT LOGIC ---
const handleMessage = async (req, res) => {
    res.status(200).send('EVENT_RECEIVED');
    try {
        const changes = req.body.entry?.[0]?.changes?.[0]?.value;
        const message = changes?.messages?.[0];
        if (!message || !message.text) return;

        const from = message.from;
        const text = message.text.body.trim();
        const msgId = message.id;

        if (processedMessages.has(msgId)) return;
        processedMessages.add(msgId);
        setTimeout(() => processedMessages.delete(msgId), 30000);

        const today = new Date().toISOString().split('T')[0];
        let session = await UserSession.findOne({ phoneNumber: from });
        if (!session) session = await UserSession.create({ phoneNumber: from, step: 'START' });

        // --- COMMANDS ---
        if (text.toLowerCase() === 'status') {
            const last = await Token.findOne({ date: today, status: 'Completed' }).sort({ tokenNumber: -1 });
            return await whatsappService.sendMessage(from, `📊 *Live Queue Status*\n━━━━━━━━━━━━━━\n✅ Abhi Token No: *#${last ? last.tokenNumber : 0}* ka rashan diya ja raha hai.\n\nKripya apne number ka intezar karein.`);
        }

        // --- FLOW ---
        if (['hi', 'hello', 'namaste'].includes(text.toLowerCase()) || session.step === 'START') {
            session.step = 'CHOOSE_DAY'; await session.save();
            return await whatsappService.sendMessage(from, "👋 *Namaste! Smart Ration System mein aapka swagat hai.*\n\nToken kab ke liye chahiye?\n\n1️⃣ *AAJ* ke liye\n2️⃣ *KAL* ke liye");
        }

        if (session.step === 'CHOOSE_DAY') {
            const target = new Date();
            if (text === '2') target.setDate(target.getDate() + 1);
            session.bookingDate = target.toISOString().split('T')[0];
            session.step = 'AWAITING_CARD'; 
            await session.save();
            return await whatsappService.sendMessage(from, `📅 *Date: ${session.bookingDate}*\n\nAb kripya apna 12-digit ka *Ration Card Number* bhejein:`);
        }

        if (session.step === 'AWAITING_CARD') {
            const isValid = await ValidCard.findOne({ rationCardNo: text });
            if (!isValid) return await whatsappService.sendMessage(from, "❌ *Maaf kijiye!* Ye card number hamare record mein nahi hai. Kripya sahi number bhejein:");

            const already = await Token.findOne({ rationCardNo: text, date: session.bookingDate });
            if (already) {
                session.step = 'START'; await session.save();
                return await whatsappService.sendMessage(from, `⚠️ Is card par pehle hi token book ho chuka hai (*#${already.tokenNumber}*).`);
            }

            session.cardNo = text; session.step = 'AWAITING_SLOT'; await session.save();
            return await whatsappService.sendMessage(from, `✅ *Pehchan Safal!*\n👤 Naam: *${isValid.holderName}*\n\nKripya time slot chunein:\n1️⃣ Subah (10-12)\n2️⃣ Dopahar (12-2)\n3️⃣ Shaam (2-4)`);
        }

        if (session.step === 'AWAITING_SLOT') {
            const slots = { '1': "10AM-12PM", '2': "12PM-2PM", '3': "2PM-4PM" };
            if (!slots[text]) return await whatsappService.sendMessage(from, "❌ Kripya sirf 1, 2 ya 3 likhein.");

            const counter = await Counter.findOneAndUpdate(
                { id: "token_counter", date: session.bookingDate },
                { $inc: { seq: 1 } },
                { returnDocument: 'after', upsert: true }
            );

            const cardData = await ValidCard.findOne({ rationCardNo: session.cardNo });

            await Token.create({
                phoneNumber: from, rationCardNo: session.cardNo,
                tokenNumber: counter.seq, slot: slots[text], date: session.bookingDate
            });

            // --- PROFESSIONAL RECEIPT ---
            const receipt = 
                `━━━━━━━━━━━━━━━\n` +
                `🎟️ *SMART RATION TICKET*\n` +
                `━━━━━━━━━━━━━━━\n` +
                `🎫 *Token:*  #${counter.seq}\n` +
                `👤 *Naam:*  ${cardData.holderName}\n` +
                `💳 *Card:*  ${session.cardNo}\n` +
                `⏰ *Slot:*  ${slots[text]}\n` +
                `📅 *Date:*  ${session.bookingDate}\n` +
                `📍 *Shop:*  Ward 5 Ration Shop\n` +
                `━━━━━━━━━━━━━━━\n` +
                `💡 *Tip:* Live status janne ke liye 'STATUS' likhein.\n` +
                `━━━━━━━━━━━━━━━`;

            await whatsappService.sendMessage(from, receipt);

            session.step = 'START'; session.cardNo = ""; await session.save();
        }
    } catch (err) { console.error(error); }
};

module.exports = { verifyWebhook, handleMessage };