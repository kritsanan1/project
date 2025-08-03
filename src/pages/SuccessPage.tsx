import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export const SuccessPage: React.FC = () => {
  useEffect(() => {
    toast.success('การชำระเงินสำเร็จ! ขอบคุณสำหรับการสมัครสมาชิก');
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="text-center">
            <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
              การชำระเงินสำเร็จ!
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              ขอบคุณสำหรับการสมัครสมาชิก แพ็กเกจของคุณได้เริ่มใช้งานแล้ว
            </p>
          </div>

          <div className="mt-8 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-green-800">
                    สิ่งที่คุณจะได้รับ:
                  </h3>
                  <div className="mt-2 text-sm text-green-700">
                    <ul className="list-disc list-inside space-y-1">
                      <li>เข้าถึงฟีเจอร์ทั้งหมดในแพ็กเกจที่เลือก</li>
                      <li>การสนับสนุนจากทีมงาน</li>
                      <li>อัปเดตฟีเจอร์ใหม่ๆ อย่างต่อเนื่อง</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col space-y-3">
              <Link
                to="/dashboard"
                className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                เข้าสู่แดชบอร์ด
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              
              <Link
                to="/pricing"
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                ดูแพ็กเกจอื่นๆ
              </Link>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              หากมีคำถามหรือต้องการความช่วยเหลือ{' '}
              <a href="mailto:support@example.com" className="text-blue-600 hover:text-blue-500">
                ติดต่อเรา
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};