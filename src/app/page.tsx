"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import StepOne from "./StepOne";
import StepTwo from "./StepTwo";
import StepThree from "./StepThree";
import StepFour from "./StepFour";

export default function Home() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [preferences, setPreferences] = useState<string[]>([]);

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

  // When step 2 is reached, redirect to the login page.
  useEffect(() => {
    if (step === 2) {
      router.push("/login");
    }
  }, [step, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
      {step === 1 && <StepTwo onNext={nextStep} />}
      {/* Other steps can be handled here if needed */}
    </div>
  );
}
