import React, { useState } from 'react';
import { products, Product } from '@/stripe-config';
import { useStripeCheckout } from '@/hooks/useStripeCheckout';
import { Check, Loader2 } from 'lucide-react';

export const PricingPlans: React.FC = () => {
  const { createCheckoutSession, loading } = useStripeCheckout();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handleSelectPlan = async (product: Product) => {
    if (product.price === 0) {
      // Handle free plan - no payment needed
      return;
    }

    setLoadingPlan(product.id);
    try {
      await createCheckoutSession({
        priceId: product.priceId,
        mode: product.mode,
        successUrl: `${window.location.origin}/success`,
        cancelUrl: `${window.location.origin}/pricing`,
      });
    } catch (error) {
      console.error('Error creating checkout session:', error);
    } finally {
      setLoadingPlan(null);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    if (price === 0) return 'ฟรี';
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const parseFeatures = (description: string): string[] => {
    const lines = description.split('\n');
    const features: string[] = [];
    
    for (const line of lines) {
      if (line.startsWith('• ')) {
        features.push(line.substring(2));
      } else if (line.includes('ฟีเจอร์:')) {
        // Start collecting features after this line
        continue;
      } else if (line.includes('เหมาะสำหรับ:')) {
        // Stop collecting features
        break;
      }
    }
    
    return features;
  };

  const getTargetAudience = (description: string): string => {
    const lines = description.split('\n');
    for (const line of lines) {
      if (line.includes('เหมาะสำหรับ:')) {
        return line.replace('เหมาะสำหรับ:', '').trim();
      }
    }
    return '';
  };

  return (
    <div className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            เลือกแพ็กเกจที่เหมาะกับคุณ
          </h2>
          <p className="mt-4 text-xl text-gray-600">
            เริ่มต้นฟรี หรือเลือกแพ็กเกจที่ตอบโจทย์ความต้องการของคุณ
          </p>
        </div>

        <div className="mt-12 space-y-4 sm:mt-16 sm:space-y-0 sm:grid sm:grid-cols-3 sm:gap-6 lg:max-w-6xl lg:mx-auto">
          {products.map((product) => {
            const features = parseFeatures(product.description);
            const targetAudience = getTargetAudience(product.description);
            const isPopular = product.name.includes('Pro');
            const isLoading = loadingPlan === product.id;

            return (
              <div
                key={product.id}
                className={`relative bg-white border rounded-lg shadow-sm divide-y divide-gray-200 ${
                  isPopular ? 'border-blue-500 shadow-lg' : 'border-gray-200'
                }`}
              >
                {isPopular && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <span className="inline-flex px-4 py-1 rounded-full text-sm font-semibold bg-blue-500 text-white">
                      แนะนำ
                    </span>
                  </div>
                )}

                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900">
                    {product.name}
                  </h3>
                  <p className="mt-4 text-sm text-gray-500">
                    {targetAudience}
                  </p>
                  <p className="mt-8">
                    <span className="text-4xl font-extrabold text-gray-900">
                      {formatPrice(product.price, product.currency)}
                    </span>
                    {product.price > 0 && (
                      <span className="text-base font-medium text-gray-500">
                        /เดือน
                      </span>
                    )}
                  </p>
                  <button
                    onClick={() => handleSelectPlan(product)}
                    disabled={loading || isLoading}
                    className={`mt-8 block w-full py-3 px-6 border border-transparent rounded-md text-center font-medium ${
                      isPopular
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center">
                        <Loader2 className="animate-spin h-4 w-4 mr-2" />
                        กำลังดำเนินการ...
                      </div>
                    ) : product.price === 0 ? (
                      'เริ่มต้นฟรี'
                    ) : (
                      'เลือกแพ็กเกจนี้'
                    )}
                  </button>
                </div>

                <div className="pt-6 pb-8 px-6">
                  <h4 className="text-sm font-medium text-gray-900 tracking-wide uppercase">
                    ฟีเจอร์ที่รวมอยู่
                  </h4>
                  <ul className="mt-6 space-y-4">
                    {features.map((feature, index) => (
                      <li key={index} className="flex space-x-3">
                        <Check className="flex-shrink-0 h-5 w-5 text-green-500" />
                        <span className="text-sm text-gray-500">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};