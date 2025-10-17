const isBrowser = typeof window !== 'undefined';

const useMock = isBrowser && 
                process.env.NODE_ENV === 'development' && 
                process.env.NEXT_PUBLIC_MOCK_IAP === 'true';

if (useMock) {
  // If we are in a browser during development, export everything from the mock file.
  console.warn("⚠️ Using MOCK In-App Purchase service for desktop development.");
  module.exports = require('./iapService.mock');
} else {
  // Otherwise (in a native build or production), export everything from the real file.
  module.exports = require('./iapService.real');
}