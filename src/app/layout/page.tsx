import type { ReactNode } from "react";
import ClientLayout from "./client-layout"; // Import the new client layout

export default function Layout({ children }: { children: ReactNode }) {
  return <ClientLayout>{children}</ClientLayout>;
}
