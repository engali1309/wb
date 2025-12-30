const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const express = require('express');
const bodyParser = require('body-parser');

// إعداد الـ Client الخاص بالواتساب
const client = new Client({
    authStrategy: new LocalAuth() // لحفظ تسجيل الدخول حتى لا تمسح الباركود كل مرة
});

// إعداد سيرفر لاستقبال طلبات فلاتر
const app = express();
app.use(bodyParser.json());

// 1. عند تشغيل السيرفر، اظهر الباركود
client.on('qr', (qr) => {
    console.log('امسح هذا الباركود بهاتفك الآن:');
    qrcode.generate(qr, { small: true });
});

// 2. عند نجاح الاتصال
client.on('ready', () => {
    console.log('✅ السيرفر جاهز ومتصل بالواتساب!');
});

// 3. هذا هو الرابط الذي سيرسل له فلاتر البيانات (API)
app.post('/send-message', async (req, res) => {
    const number = req.body.number.toString();
    const message = req.body.message;

    try {
        // 1. التحقق أولاً: هل الرقم مسجل في واتساب؟ وما هو الـ ID الصحيح له؟
        // هذه الخطوة تحل مشكلة "No LID" لأنها تجلب المعرف الداخلي الصحيح
        const user = await client.getNumberId(number);

        if (user) {
            // 2. إذا وجدنا الرقم، نستخدم المعرف الخاص به (user._serialized) للإرسال
            await client.sendMessage(user._serialized, message);
            res.json({ status: 'success', message: 'تم الإرسال بنجاح' });
            console.log(`تم إرسال رسالة للرقم: ${number}`);
        } else {
            // 3. الرقم غير موجود في واتساب
            res.status(404).json({ status: 'error', message: 'الرقم غير مسجل في واتساب' });
            console.log(`الرقم غير موجود: ${number}`);
        }
    } catch (error) {
        console.error("حدث خطأ أثناء الإرسال:", error);
        res.status(500).json({ status: 'error', error: error.toString() });
    }
});
// تشغيل الواتساب وتشغيل السيرفر على بورت 3000
client.initialize();
app.listen(3000, () => {
    console.log('السيرفر يعمل الآن على البورت 3000...');
});