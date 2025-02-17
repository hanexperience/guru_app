"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import StepTwo from "./StepTwo";

export default function Home() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<string[]>([]);
  const [step, setStep] = useState(1);

  const nextStep = () => setStep((prev) => prev + 1);

  // When step 2 is reached, redirect to the login page.
  useEffect(() => {
    if (step === 2) {
      router.push("/login");
    }
  }, [step, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
      {step === 1 && <StepTwo onNext={() => setTimeout(nextStep, 0)} />}
    </div>
  );
}
