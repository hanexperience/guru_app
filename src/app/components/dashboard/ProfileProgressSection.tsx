"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import ProgressBar from "../ProgressBar"; // adjust if you move this later

interface ProfileProgressProps {
  showOnboardingPrompt: boolean;
  showInvoiceReminder: boolean;
}

export function ProfileProgressSection({
  showOnboardingPrompt,
  showInvoiceReminder
}: ProfileProgressProps) {
  return (
    <>
      <ProgressBar orderCount={3} target={5} />

      {showOnboardingPrompt && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-100 text-amber-800 p-4 rounded-lg relative notification-banner mb-4"
        >
          🌟 Help us personalize your experience!{" "}
          <Link href="/grocery-onboarding" className="underline ml-2 text-amber-900 font-medium">
            Complete your profile →
          </Link>
        </motion.div>
      )}

      {showInvoiceReminder && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-sky-100 text-sky-800 p-4 rounded-lg relative mb-4"
        >
          🛒 You haven't uploaded any invoices yet!{" "}
          <Link href="/invoices" className="underline ml-2 text-sky-900 font-medium">
            Upload Now →
          </Link>
        </motion.div>
      )}
    </>
  );
}
