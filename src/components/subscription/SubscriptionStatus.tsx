import React from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import { getProductByPriceId } from '@/stripe-config';
import { Crown, Calendar, CreditCard } from 'lucide-react';

export const SubscriptionStatus: React.FC = () => {
  const { subscription, loading } = useSubscription();

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-6 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <Crown className="h-5 w-5 text-gray-400 mr-2" />
          <span className="text-sm text-gray-500">ไม่มีแพ็กเกจที่ใช้งาน</span>
        </div>
      </div>
    );
  }

  const product = subscription.price_id ? getProductByPriceId(subscription.price_id) : null;
  const planName = product?.name || 'แพ็กเกจไม่ทราบ';

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'trialing':
        return 'text-blue-600 bg-blue-100';
      case 'past_due':
        return 'text-yellow-600 bg-yellow-100';
      case 'canceled':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'ใช้งานอยู่';
      case 'trialing':
        return 'ทดลองใช้';
      case 'past_due':
        return 'ค้างชำระ';
      case 'canceled':
        return 'ยกเลิกแล้ว';
      case 'incomplete':
        return 'ไม่สมบูรณ์';
      case 'incomplete_expired':
        return 'หมดอายุ';
      case 'unpaid':
        return 'ไม่ได้ชำระ';
      case 'paused':
        return 'หยุดชั่วคราว';
      default:
        return status;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <Crown className="h-5 w-5 text-blue-600 mr-2" />
          <h3 className="text-lg font-medium text-gray-900">แพ็กเกจปัจจุบัน</h3>
        </div>
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
            subscription.subscription_status
          )}`}
        >
          {getStatusText(subscription.subscription_status)}
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xl font-semibold text-gray-900">{planName}</p>
        </div>

        {subscription.current_period_end && (
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2" />
            <span>
              {subscription.cancel_at_period_end
                ? `จะสิ้นสุดในวันที่ ${formatDate(subscription.current_period_end)}`
                : `ต่ออายุในวันที่ ${formatDate(subscription.current_period_end)}`}
            </span>
          </div>
        )}

        {subscription.payment_method_brand && subscription.payment_method_last4 && (
          <div className="flex items-center text-sm text-gray-600">
            <CreditCard className="h-4 w-4 mr-2" />
            <span>
              {subscription.payment_method_brand.toUpperCase()} ****{subscription.payment_method_last4}
            </span>
          </div>
        )}

        {subscription.cancel_at_period_end && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-sm text-yellow-800">
              แพ็กเกจของคุณจะสิ้นสุดในวันที่ {formatDate(subscription.current_period_end!)}
              คุณจะยังคงใช้งานได้จนถึงวันดังกล่าว
            </p>
          </div>
        )}
      </div>
    </div>
  );
};