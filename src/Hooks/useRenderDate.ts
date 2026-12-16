// Hooks/useRenderDate.ts
import { useContext } from 'react';
import { RenderDateContext } from '@/Context/RenderDateContext';

/**
 * Returns the render date (`YYYY-MM-DD`) provided by the entry point.
 */
const useRenderDate = (): string => {
  const renderDate = useContext(RenderDateContext);

  if (!renderDate) {
    throw new Error('useRenderDate must be used within a RenderDateContext.Provider');
  }

  return renderDate;
};

export default useRenderDate;
