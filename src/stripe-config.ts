export interface Product {
  id: string;
  priceId: string;
  name: string;
  description: string;
  mode: 'payment' | 'subscription';
  price: number;
  currency: string;
  interval?: 'month' | 'year';
}

export const products: Product[] = [
  {
    id: 'prod_SnbCyNYmUyO6va',
    priceId: 'price_1Rs003IDIYzg123NcDjSPSP4',
    name: 'แพ็กเกจพรีเมียม (Premium Plan)',
    description: 'ค่าใช้จ่าย: 4,500 บาท/เดือน หรือ 45,000 บาท/ปี (ลด 16%)\n\nฟีเจอร์:\n• ทุกฟีเจอร์ในแพ็กเกจ Pro\n• การจัดการทีมไม่จำกัดผู้ใช้\n• การเข้าถึง API สำหรับการผสานระบบภายนอก\n• การวิเคราะห์ตามเวลาจริง (Real-time Analytics)\n• รายงานการวิเคราะห์ขั้นสูง (ส่งออกเป็น PDF/Excel)\n• การสนับสนุนลำดับความสำคัญ (Priority Support) ผ่านอีเมลและแชท\n• AI ขั้นสูงสำหรับการวิเคราะห์เทรนด์และกลยุทธ์การโพสต์\n\nเหมาะสำหรับ: ธุรกิจขนาดใหญ่หรือทีมที่ต้องการการปรับแต่งและประสิทธิภาพสูง',
    mode: 'subscription',
    price: 4500,
    currency: 'THB',
    interval: 'month',
  },
  {
    id: 'prod_SnbBcV8QEpvXd0',
    priceId: 'price_1RrzzUIDIYzg123NLkQN0Caz',
    name: 'แพ็กเกจโปร (Pro Plan)',
    description: 'ค่าใช้จ่าย: 2,000 บาท/เดือน หรือ 20,000 บาท/ปี (ลด 16%)\n\nฟีเจอร์:\n• การสร้างและจัดการโพสต์ไม่จำกัด\n• รองรับทุกแพลตฟอร์ม (Twitter, Facebook, Instagram, LinkedIn, TikTok, Pinterest, Snapchat)\n• แดชบอร์ดวิเคราะห์ข้อมูลขั้นสูง (กราฟ Engagement, Reach, Impressions)\n• AI Suggestion Panel ไม่จำกัด\n• การจัดการทีม (สูงสุด 10 ผู้ใช้)\n• การปรับแต่งแดชบอร์ด (สี, เลย์เอาท์, เมตริกที่เลือกได้)\n• การผสาน Ayrshare API สำหรับการโพสต์อัตโนมัติ\n\nเหมาะสำหรับ: ทีมขนาดกลางที่ต้องการฟีเจอร์ครบครัน',
    mode: 'subscription',
    price: 2000,
    currency: 'THB',
    interval: 'month',
  },
  {
    id: 'prod_SnbBaInsvZXezb',
    priceId: 'price_1RrzyrIDIYzg123N0mwbxGwu',
    name: 'แพ็กเกจฟรี (Free Plan)',
    description: 'ฟีเจอร์:\n• การสร้างและจัดการโพสต์พื้นฐาน (จำกัด 10 โพสต์/เดือน)\n• การวิเคราะห์ข้อมูลพื้นฐาน (เมตริกพื้นฐาน เช่น จำนวนโพสต์และการดู)\n• การเข้าถึง AI Suggestion Panel (จำกัด 5 คำแนะนำ/วัน)\n• การจัดการทีม (สูงสุด 2 ผู้ใช้)\n\nเหมาะสำหรับ: ผู้เริ่มต้นหรือทีมขนาดเล็ก',
    mode: 'subscription',
    price: 0,
    currency: 'THB',
    interval: 'month',
  },
];

export const getProductByPriceId = (priceId: string): Product | undefined => {
  return products.find(product => product.priceId === priceId);
};

export const getProductById = (id: string): Product | undefined => {
  return products.find(product => product.id === id);
};