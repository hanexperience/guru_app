// components/NotificationBanner.tsx
import { motion } from "framer-motion";

export function NotificationBanner({ type, children, actionLabel, onAction }) {
  const bg = type==="warning" ? "bg-yellow-500" : "bg-blue-500";
  return (
    <motion.div …className={`${bg} text-white p-4 rounded-lg`}>
      <span>{children}</span>
      {actionLabel && <button onClick={onAction} className="underline ml-2">{actionLabel}</button>}
    </motion.div>
  );
}
