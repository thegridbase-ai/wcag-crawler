import { useEffect, useRef, useState } from 'react';
import { Loader2, Square } from 'lucide-react';

interface StopScanButtonProps {
  onStop: () => Promise<void>;
}

/** Stopping throws the results away, so it asks once before doing it. */
export function StopScanButton({ onStop }: StopScanButtonProps) {
  const [step, setStep] = useState<'idle' | 'confirm' | 'stopping'>('idle');
  const [failed, setFailed] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (step === 'confirm') keepRef.current?.focus();
    if (step === 'idle' && returnFocus.current) stopRef.current?.focus();
    returnFocus.current = step !== 'idle';
  }, [step]);

  const stop = async () => {
    setStep('stopping');
    setFailed(false);
    try {
      await onStop();
    } catch {
      setFailed(true);
      setStep('idle');
    }
  };

  if (step === 'idle') {
    return (
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
        <button ref={stopRef} type="button" onClick={() => setStep('confirm')} className="btn btn-stop">
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Stop scan
        </button>
        {failed && <p role="alert" className="font-semibold">Could not stop the scan. Try again.</p>}
      </div>
    );
  }

  return (
    <div role="group" aria-labelledby="stop-question" className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <p id="stop-question" className="font-semibold">Stop and lose the results so far?</p>
      <div className="flex flex-wrap gap-2">
        <button ref={keepRef} type="button" disabled={step === 'stopping'} onClick={() => setStep('idle')} className="btn btn-line h-[46px] flex-1">
          Keep scanning
        </button>
        <button type="button" disabled={step === 'stopping'} onClick={stop} className="btn btn-stop flex-1">
          {step === 'stopping' && <Loader2 className="spin h-4 w-4" aria-hidden="true" />}
          {step === 'stopping' ? 'Stopping' : 'Yes, stop'}
        </button>
      </div>
    </div>
  );
}
