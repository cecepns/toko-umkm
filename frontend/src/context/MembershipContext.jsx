import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet } from '@/utils/request';
import FruitMembershipModal from '@/components/FruitMembershipModal';

const MembershipContext = createContext(null);

export function MembershipProvider({ children }) {
  const [membershipCategory, setMembershipCategory] = useState(null);
  const [membershipFee, setMembershipFee] = useState(20000);

  const refreshMembershipFee = useCallback(async () => {
    try {
      const res = await requestGet(API_ENDPOINTS.SETTINGS.GET);
      const fee = Number(res?.data?.membership_fee);
      if (!Number.isNaN(fee) && fee >= 0) {
        setMembershipFee(fee);
      }
    } catch {
      // Keep default fallback
    }
  }, []);

  useEffect(() => {
    refreshMembershipFee();
  }, [refreshMembershipFee]);

  const openMembershipModal = (category) => {
    const resolvedFee =
      Number(membershipFee) >= 0
        ? Number(membershipFee)
        : Number(category?.membership_fee) > 0
        ? Number(category.membership_fee)
        : 20000;

    setMembershipCategory(
      category
        ? { ...category, membership_fee: resolvedFee }
        : {
            name: 'Buah & Sayur',
            slug: 'buah-sayur',
            has_membership: 1,
            membership_fee: resolvedFee,
          }
    );
  };

  const closeMembershipModal = () => setMembershipCategory(null);

  return (
    <MembershipContext.Provider
      value={{
        membershipFee,
        refreshMembershipFee,
        openMembershipModal,
        closeMembershipModal,
      }}
    >
      {children}
      <FruitMembershipModal
        isOpen={Boolean(membershipCategory)}
        onClose={closeMembershipModal}
        category={membershipCategory}
      />
    </MembershipContext.Provider>
  );
}

export const useMembership = () => {
  const ctx = useContext(MembershipContext);
  if (!ctx) throw new Error('useMembership must be used inside MembershipProvider');
  return ctx;
};
