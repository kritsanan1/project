import { useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import toast from 'react-hot-toast';

interface CheckoutSessionParams {
  priceId: string;
  mode: 'payment' | 'subscription';
  successUrl: string;
  cancelUrl: string;
}

export const useStripeCheckout = () => {
  const [loading, setLoading] = useState(false);
  const { session } = useAuth();

  const createCheckoutSession = async (params: CheckoutSessionParams) => {
    if (!session?.access_token) {
      toast.error('กรุณาเข้าสู่ระบบก่อนทำการสั่งซื้อ');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stripe-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          price_id: params.priceId,
          mode: params.mode,
          success_url: params.successUrl,
          cancel_url: params.cancelUrl,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'เกิดข้อผิดพลาดในการสร้าง checkout session');
      }

      const { url } = await response.json();
      
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('ไม่ได้รับ URL สำหรับการชำระเงิน');
      }
    } catch (error: any) {
      console.error('Checkout error:', error);
      toast.error(error.message || 'เกิดข้อผิดพลาดในการสร้าง checkout session');
    } finally {
      setLoading(false);
    }
  };

  return {
    createCheckoutSession,
    loading,
  };
};