import { GoogleGenerativeAI } from '@google/generative-ai';

export const dynamic = 'force-dynamic';

const SYSTEM_PROMPT = `คุณเป็น AI ที่เชี่ยวชาญในการอ่านใบเสร็จ สลิปโอนเงิน และเอกสารการเงินภาษาไทยและอังกฤษ

วิเคราะห์รูปภาพที่ได้รับ แล้วดึงข้อมูลออกมาในรูปแบบ JSON ที่มีโครงสร้างดังนี้:

{
  "success": true,
  "amount": <จำนวนเงินที่จ่าย เป็นตัวเลข ไม่มีสัญลักษณ์สกุลเงิน>,
  "type": "<expense หรือ income หรือ transfer>",
  "merchant": "<ชื่อร้านค้า/ผู้รับเงิน/ผู้ส่งเงิน>",
  "date": "<วันที่ในรูปแบบ YYYY-MM-DD หรือ null ถ้าไม่พบ>",
  "time": "<เวลาในรูปแบบ HH:mm หรือ null ถ้าไม่พบ>",
  "categoryGuess": "<หมวดหมู่ที่เหมาะสม เช่น อาหาร, เดินทาง, ช้อปปิ้ง, ที่พัก, สุขภาพ, บันเทิง, การศึกษา, เงินเดือน, รายได้เสริม>",
  "items": ["<รายการสินค้าแต่ละชิ้น ถ้ามี>"],
  "note": "<สรุปรายละเอียดสั้นๆ เหมาะสำหรับเป็นหมายเหตุบันทึก>"
}

กฎสำคัญ:
1. amount ต้องเป็นตัวเลข เช่น 345.00 ไม่ใช่ "345 บาท"
2. ถ้าเป็นสลิปโอนเงิน ให้ type เป็น "transfer"
3. ถ้าเป็นใบเสร็จร้านค้า ให้ type เป็น "expense"
4. ถ้าเป็นใบเสร็จรับเงิน/ใบเสร็จเงินเดือน ให้ type เป็น "income"
5. categoryGuess ต้องเป็นภาษาไทย
6. ถ้าอ่านรูปไม่ได้หรือไม่ใช่เอกสารการเงิน ให้ตอบ: {"success": false, "error": "ไม่สามารถอ่านข้อมูลจากรูปภาพได้"}
7. ตอบเฉพาะ JSON เท่านั้น ห้ามมี markdown code block หรือข้อความอื่น`;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      return Response.json(
        { success: false, error: 'ยังไม่ได้ตั้งค่า Gemini API Key กรุณาเพิ่ม GEMINI_API_KEY ใน .env.local' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { imageBase64, mimeType } = body;

    if (!imageBase64) {
      return Response.json(
        { success: false, error: 'กรุณาอัปโหลดรูปภาพ' },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    // Strip data URL prefix if present
    const base64Data = imageBase64.includes(',') 
      ? imageBase64.split(',')[1] 
      : imageBase64;

    const result = await model.generateContent([
      { text: SYSTEM_PROMPT },
      {
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: base64Data,
        },
      },
    ]);

    const responseText = result.response.text().trim();
    
    // Parse JSON from response (handle potential markdown wrapping)
    let jsonStr = responseText;
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }
    
    const parsed = JSON.parse(jsonStr);

    return Response.json(parsed);
  } catch (error: any) {
    console.error('OCR API Error:', error);
    
    // Handle specific Gemini errors
    if (error.message?.includes('API_KEY')) {
      return Response.json(
        { success: false, error: 'Gemini API Key ไม่ถูกต้อง กรุณาตรวจสอบ GEMINI_API_KEY ใน .env.local' },
        { status: 401 }
      );
    }
    
    if (error instanceof SyntaxError) {
      return Response.json(
        { success: false, error: 'AI ไม่สามารถวิเคราะห์รูปภาพนี้ได้ กรุณาลองใหม่อีกครั้ง' },
        { status: 422 }
      );
    }

    return Response.json(
      { success: false, error: error.message || 'เกิดข้อผิดพลาดในการประมวลผล' },
      { status: 500 }
    );
  }
}
