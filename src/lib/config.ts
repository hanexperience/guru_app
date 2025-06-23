// lib/config.ts
import { Capacitor } from '@capacitor/core';

const isMobileApp = Capacitor.isNativePlatform();

export const API_URL = isMobileApp
  ? 'http://10.0.2.2:5000'
  : process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000';