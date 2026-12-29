import React, { useEffect, useRef, useState } from 'react';

export interface FadeInImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fadeClassName?: string;
}

export const FadeInImage: React.FC<FadeInImageProps> = ({
  src,
  className = '',
  fadeClassName = 'img-fade-loaded',
  onLoad,
  onError,
  decoding = 'async',
  loading,
  ...rest
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(() => loading === 'eager');

  useEffect(() => {
    const el = imgRef.current;
    if (loading === 'eager' || (el && el.complete && el.naturalWidth > 0)) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src, loading]);

  const handleLoad: React.ReactEventHandler<HTMLImageElement> = (e) => {
    setIsLoaded(true);
    onLoad?.(e);
  };

  const handleError: React.ReactEventHandler<HTMLImageElement> = (e) => {
    setIsLoaded(true);
    onError?.(e);
  };

  const stateClass = isLoaded ? fadeClassName : 'img-fade-pending';

  return (
    <img
      key={typeof src === 'string' ? src : undefined}
      ref={imgRef}
      src={src}
      loading={loading}
      decoding={decoding}
      onLoad={handleLoad}
      onError={handleError}
      className={`${className} ${stateClass}`.trim()}
      {...rest}
    />
  );
};
