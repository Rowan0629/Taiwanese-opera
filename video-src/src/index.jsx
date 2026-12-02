import React from 'react';
import { registerRoot, Composition } from 'remotion';
import { Intro } from './Intro.jsx';

export const FPS = 30;
export const DURATION = 30 * FPS;

const Root = () => (
  <Composition id="Intro" component={Intro} durationInFrames={DURATION} fps={FPS} width={1280} height={720} />
);
registerRoot(Root);
