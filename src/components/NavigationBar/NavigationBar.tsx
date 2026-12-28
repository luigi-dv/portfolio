import React from 'react';

import { Dock, DockIcon } from '@/components/Dock';
import { Separator } from '@/components/ui/separator';
import { buttonVariants } from '@/components/ui/button';
import { MotionToggle } from '@/components/MotionToggle';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import { cn } from '@/lib/utils';
import { iconMap } from '@/lib/utils/iconMap';

import { NavigationBarProps } from '@/types/NavigationBarProps';

import Link from 'next/link';

export async function NavigationBar(props: NavigationBarProps) {
  const { contact, navigation } = props;

  return (
    <div className='pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto mb-4 flex origin-bottom h-full max-h-14'>
      <div className='fixed bottom-0 inset-x-0 h-16 w-full bg-background to-transparent backdrop-blur-lg [-webkit-mask-image:linear-gradient(to_top,black,transparent)]'></div>
      <Dock className='z-50 pointer-events-auto relative mx-auto flex min-h-full h-full items-center px-1 bg-card transform-gpu'>
        {navigation.map((item) => (
          <DockIcon key={item.href}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  aria-label={item.label}
                  className={cn(
                    buttonVariants({ size: 'icon', variant: 'ghost' }),
                    'size-12'
                  )}
                >
                  {iconMap[item.icon] &&
                    iconMap[item.icon]({ className: 'size-4' })}
                </Link>
              </TooltipTrigger>
              <TooltipContent>
                <p>{item.label}</p>
              </TooltipContent>
            </Tooltip>
          </DockIcon>
        ))}
        <Separator orientation='vertical' className='h-full' />
        {Object.entries(contact.social)
          .filter(([_, social]) => social.navbar)
          .map(([name, social]) => (
            <DockIcon key={name} className='max-sm:hidden'>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={social.url}
                    aria-label={name}
                    target='_blank'
                    rel='noopener noreferrer'
                    className={cn(
                      buttonVariants({ size: 'icon', variant: 'ghost' }),
                      'size-12'
                    )}
                  >
                    {iconMap[social.icon] &&
                      iconMap[social.icon]({ className: 'size-4' })}
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{name}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>
          ))}
        <Separator orientation='vertical' className='h-full max-sm:hidden' />
        <DockIcon>
          <Tooltip>
            <TooltipTrigger asChild>
              <MotionToggle />
            </TooltipTrigger>
            <TooltipContent>
              <p>Stop animations</p>
            </TooltipContent>
          </Tooltip>
        </DockIcon>
      </Dock>
    </div>
  );
}
