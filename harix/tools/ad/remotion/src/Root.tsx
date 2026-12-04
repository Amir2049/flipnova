import React from 'react';
import {Composition} from 'remotion';
import {Ad, adDuration, AdProps} from './Ad';
import ads from './ads.json';

export const Root: React.FC = () => (
  <>
    {(ads as AdProps[]).map((ad) => (
      <Composition key={ad.id} id={ad.id} component={Ad} durationInFrames={adDuration(ad)}
        fps={30} width={1080} height={1920} defaultProps={ad} />
    ))}
  </>
);
