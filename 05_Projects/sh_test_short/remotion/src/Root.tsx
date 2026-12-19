import React from 'react';
import { Composition } from 'remotion';
import { Short } from './Short';
import data from '../../data/shots.json';

export const Root: React.FC = () => (
  <Composition id="S001" component={Short} fps={data.fps} width={data.width} height={data.height}
    durationInFrames={Math.round(data.total * data.fps)} />
);
