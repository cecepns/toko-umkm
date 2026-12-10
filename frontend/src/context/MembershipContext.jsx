import { createContext, useContext, useState } from 'react';
import FruitMembershipModal from '@/components/FruitMembershipModal';

const MembershipContext = createContext(null);

export function MembershipProvider({ children }) {
  const [membershipCategory, setMembershipCategory] = useState(null);

  const openMembershipModal = (category) => {
    setMembershipCategory(
      category || {
        name: 'Buah & Sayur',
        slug: 'buah-sayur',
        has_membership: 1,
        membership_fee: 20000,
      }
    );
  };

  const closeMembershipModal = () => setMembershipCategory(null);

  return (
    <MembershipContext.Provider value={{ openMembershipModal, closeMembershipModal }}>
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
