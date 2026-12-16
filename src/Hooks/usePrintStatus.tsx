import { useEffect, useState, useRef } from 'react';
import { flushSync } from 'react-dom';

type PrintCallbacks = {
  onBeforePrint?: () => void;
  onAfterPrint?: () => void;
};

const usePrintStatus = ({ onBeforePrint, onAfterPrint }: PrintCallbacks = {}) => {
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const listenerAddedRef = useRef<boolean>(false);

  useEffect(() => {
    // Only add event listeners once when the component mounts
    if (!listenerAddedRef.current) {

      // const printMediaQueryList = window.matchMedia('print');

      // const updatePrintStatus = () => {
      //   setIsPrinting(printMediaQueryList.matches);
      // };

      const handleBeforePrint = () => {
        // console.log('Before print');
        // The browser lays out the print right after 'beforeprint'. flushSync makes React
        // apply these updates now (not a moment later), so the print uses the new state.
        flushSync(() => {
          setIsPrinting(true);
          onBeforePrint?.();
        });
      };

      const handleAfterPrint = () => {
        // console.log('After print');
        setIsPrinting(false);
        onAfterPrint?.();
      };

      // Listen for changes in print status
      window.addEventListener('beforeprint', handleBeforePrint);
      window.addEventListener('afterprint', handleAfterPrint);
      // printMediaQueryList.addEventListener('change', updatePrintStatus);

      // Initial check
      // setIsPrinting(window.matchMedia('print'));

      // Mark that listeners have been added
      listenerAddedRef.current = true;

      // Clean up the event listeners on component unmount
      return () => {
        window.removeEventListener('beforeprint', handleBeforePrint);
        window.removeEventListener('afterprint', handleAfterPrint);
        // printMediaQueryList.removeEventListener('change', updatePrintStatus);
        listenerAddedRef.current = false;
      };
    }

    // Without callbacks (how the app uses it) this effect runs once. Callbacks that change on
    // every render (e.g. inline functions) make it remove and re-add the listeners each time.
    // Limitation: if the browser never fires 'afterprint', isPrinting stays true until the
    // next print or a reload. No other browser event reliably means "the print dialog closed".

  }, [onAfterPrint, onBeforePrint]);

  return isPrinting;
};

export default usePrintStatus;
