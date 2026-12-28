/* eslint-disable @next/next/no-img-element -- ImageResponse only renders plain <img> */
import React from 'react';

import profile from '@/data/profile.json';

import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';

import { artSize, scenes } from './scenes';

/** Share images shown when a link to the site is posted somewhere. */

export const cardSize = { height: 630, width: 1200 };
export const cardContentType = 'image/png';

const SOFT = '#CDD4E4';
const ACCENT = '#8BA6F3';
const domain = new URL(profile.url).host;

const loadAssets = async () => {
  const [avatar, rubik, mono] = await Promise.all([
    readFile(join(process.cwd(), 'public/images/luigelo-davila.jpg')),
    readFile(join(process.cwd(), 'src/assets/fonts/Rubik-Light.ttf')),
    readFile(join(process.cwd(), 'src/assets/fonts/JetBrainsMono-Regular.ttf')),
  ]);
  return {
    avatar: `data:image/jpeg;base64,${avatar.toString('base64')}`,
    fonts: [
      { data: rubik, name: 'Rubik', weight: 300 as const },
      { data: mono, name: 'JetBrains Mono', weight: 400 as const },
    ],
  };
};

/** The photo is dark, so a thin ring keeps its edge visible on black */
const avatarFrame = {
  border: '2px solid rgba(255,255,255,0.35)',
  borderRadius: 9999,
} as const;

const mono = {
  fontFamily: 'JetBrains Mono',
  letterSpacing: 1,
  textTransform: 'uppercase',
} as const;

const page = {
  background: '#000',
  color: '#FFF',
  display: 'flex',
  fontFamily: 'Rubik',
  fontWeight: 300,
  height: '100%',
  position: 'relative',
  width: '100%',
} as const;

/** The home page's first screen: name over the valley */
export const homeCard = async () => {
  const { avatar, fonts } = await loadAssets();
  return new ImageResponse(
    <div style={{ ...page, justifyContent: 'center' }}>
      <img
        src={scenes.valley()}
        alt=''
        {...cardSize}
        style={{ left: 0, position: 'absolute', top: 0 }}
      />
      {/* Quiets the lines behind the text */}
      <div
        style={{
          ...cardSize,
          background:
            'radial-gradient(ellipse 52% 46% at 50% 50%, rgba(0,0,0,0.94) 45%, rgba(0,0,0,0) 100%)',
          left: 0,
          position: 'absolute',
          top: 0,
        }}
      />
      <div
        style={{
          alignItems: 'center',
          display: 'flex',
          flexDirection: 'column',
          paddingTop: 62,
        }}
      >
        <img src={avatar} alt='' width={124} height={124} style={avatarFrame} />
        <div
          style={{
            fontSize: 122,
            letterSpacing: -5,
            lineHeight: 1,
            marginTop: 26,
          }}
        >
          {profile.name}
        </div>
        <div style={{ fontSize: 42, letterSpacing: -0.5, marginTop: 26 }}>
          Full-stack engineer: web, mobile and cloud
        </div>
        <div style={{ ...mono, color: SOFT, fontSize: 24, marginTop: 30 }}>
          {`[${domain}]`}
        </div>
      </div>
    </div>,
    { ...cardSize, fonts }
  );
};

const artPosition = { position: 'absolute', right: 0, top: 0 } as const;

interface ArticleCardProps {
  label: string;
  title: string;
  facts: { label: string; value: string }[];
  art: Exclude<keyof typeof scenes, 'valley'>;
  headers?: Record<string, string>;
}

/** Title and key facts on the left, an isometric scene on the right */
export const articleCard = async ({
  art,
  facts,
  headers,
  label,
  title,
}: ArticleCardProps) => {
  const { avatar, fonts } = await loadAssets();
  const { floor, objects } = scenes[art]();
  return new ImageResponse(
    <div style={page}>
      <img src={floor} alt='' {...artSize} style={artPosition} />
      <div
        style={{
          ...artPosition,
          ...artSize,
          background: 'linear-gradient(90deg, #000 4%, rgba(0,0,0,0) 45%)',
        }}
      />
      <img src={objects} alt='' {...artSize} style={artPosition} />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          justifyContent: 'space-between',
          padding: '56px 0 56px 64px',
          width: 660,
        }}
      >
        <div style={{ alignItems: 'center', display: 'flex', gap: 18 }}>
          <img src={avatar} alt='' width={56} height={56} style={avatarFrame} />
          <div style={{ fontSize: 30 }}>{profile.name}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ ...mono, color: ACCENT, fontSize: 22 }}>{label}</div>
          <div
            style={{
              fontSize: 60,
              letterSpacing: -2,
              lineHeight: 1.1,
              maxWidth: 560,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 44 }}>
          {facts.slice(0, 3).map((fact) => (
            <div
              key={fact.label}
              style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
            >
              <div style={{ fontSize: 40, letterSpacing: -1 }}>
                {fact.value}
              </div>
              <div style={{ color: SOFT, fontSize: 21 }}>{fact.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    { ...cardSize, fonts, headers }
  );
};
