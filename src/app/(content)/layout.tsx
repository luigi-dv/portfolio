import React from 'react';

// Components
import { NavigationBar } from '@/components/NavigationBar';

// Services
import { getContactData } from '@/services/contactService';
import { getNavigationData } from '@/services/navigationService';

/**
 * Home Layout
 * @param children
 * @constructor
 */
export default async function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const navigationData = await getNavigationData();
  const contactData = await getContactData();

  return (
    <>
      <main id='top' className='mx-auto min-h-svh max-w-[1200px] px-5 sm:px-8'>
        {children}
      </main>
      {navigationData && contactData && (
        <NavigationBar
          navigation={navigationData.navbar}
          contact={contactData.contact}
        />
      )}
    </>
  );
}
