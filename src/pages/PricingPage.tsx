import React from 'react';
import { PricingPlans } from '@/components/subscription/PricingPlans';

export const PricingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
            แพ็กเกจและราคา
          </h1>
          <p className="mt-4 text-xl text-gray-600 max-w-3xl mx-auto">
            เลือกแพ็กเกจที่เหมาะสมกับความต้องการของคุณ เริ่มต้นฟรีหรือเลือกแพ็กเกจที่มีฟีเจอร์ครบครัน
          </p>
        </div>
        
        <PricingPlans />
        
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-8">
            คำถามที่พบบ่อย
          </h3>
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-lg shadow p-6 text-left">
              <h4 className="font-semibold text-gray-900 mb-2">
                สามารถเปลี่ยนแพ็กเกจได้หรือไม่?
              </h4>
              <p className="text-gray-600">
                ได้ครับ คุณสามารถอัปเกรดหรือดาวน์เกรดแพ็กเกจได้ตลอดเวลา การเปลี่ยนแปลงจะมีผลในรอบการเรียกเก็บเงินถัดไป
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6 text-left">
              <h4 className="font-semibold text-gray-900 mb-2">
                มีการรับประกันคืนเงินหรือไม่?
              </h4>
              <p className="text-gray-600">
                เรามีนโยบายคืนเงิน 30 วัน หากคุณไม่พอใจกับบริการ สามารถขอคืนเงินได้เต็มจำนวน
              </p>
            </div>
            <div className="bg-white rounded-lg shadow p-6 text-left">
              <h4 className="font-semibold text-gray-900 mb-2">
                สามารถยกเลิกการสมัครสมาชิกได้หรือไม่?
              </h4>
              <p className="text-gray-600">
                ได้ครับ คุณสามารถยกเลิกการสมัครสมาชิกได้ตลอดเวลา และจะยังคงใช้งานได้จนถึงสิ้นสุดรอบการเรียกเก็บเงิน
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};