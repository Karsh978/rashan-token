const axios = require('axios');

const sendMessage = async (to, text) => {
    try {
        await axios.post(`https://graph.facebook.com/v17.0/${process.env.WA_PHONE_NUMBER_ID}/messages`, {
            messaging_product: "whatsapp", to, type: "text", text: { body: text }
        }, { headers: { 'Authorization': `Bearer ${process.env.WA_ACCESS_TOKEN}` } });
    } catch (e) { console.error("Text Error:", e.response?.data); }
};

const sendImage = async (to, imageUrl, caption) => {
    try {
        await axios.post(`https://graph.facebook.com/v17.0/${process.env.WA_PHONE_NUMBER_ID}/messages`, {
            messaging_product: "whatsapp",
            to: to,
            type: "image",
            image: { link: imageUrl, caption: caption }
        }, { headers: { 'Authorization': `Bearer ${process.env.WA_ACCESS_TOKEN}` } });
    } catch (e) { 
        console.error("Image Error Detail:", e.response?.data);
        throw new Error("Image Sending Failed");
    }
};

module.exports = { sendMessage, sendImage };