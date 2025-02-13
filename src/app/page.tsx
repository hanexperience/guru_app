"use client";
import { useState } from "react";
import StepOne from "./onboarding/StepOne";
import StepTwo from "./onboarding/StepTwo";
import StepThree from "./onboarding/StepThree";
import StepFour from "./onboarding/StepFour";

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const [preferences, setPreferences] = useState<string[]>([]);

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
      {step === 1 && <StepOne onNext={nextStep} />}
      {step === 2 && <StepTwo onNext={nextStep} />}
      {step === 3 && (
        <StepThree onNext={nextStep} onPrev={prevStep} setPreferences={setPreferences} preferences={preferences} />
      )}
      {step === 4 && <StepFour preferences={preferences} onPrev={prevStep} />}
    </div>
  );
}
