import React, { useState } from 'react';
import { getAssetFallback, getAssetSrc } from '../assets';

interface AssetImgProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  assetKey: string;
}

export const AssetImg: React.FC<AssetImgProps> = ({ assetKey, className = '', alt, ...rest }) => {
  const [useFallback, setUseFallback] = useState(false);
  const src = useFallback ? getAssetFallback(assetKey) : getAssetSrc(assetKey);

  return (
    <img
      src={src}
      alt={alt || assetKey}
      draggable={false}
      onError={() => {
        if (!useFallback) setUseFallback(true);
      }}
      className={className}
      {...rest}
    />
  );
};
