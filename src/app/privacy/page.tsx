"use client";

import React from 'react';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto', lineHeight: '1.6', fontFamily: 'Arial, sans-serif', color: 'white' }}>
      <h1>Privacy Policy</h1>
      <p><strong>Last updated:</strong> 03/05/2025</p>

      <h2>1. Introduction</h2>
      <p>
        Covered (“Extension”) is designed to streamline your online grocery shopping experience by automating cart additions and invoice retrieval on specific vendor websites (Woolworths and Coles). This Privacy Policy explains how the Extension collects, uses, and protects your information while you use our service.
      </p>

      <h2>2. Information Collection and Use</h2>
      <h3>a. Data Collected Through Permissions</h3>
      <ul>
        <li>
          <strong>Cookies:</strong> The Extension accesses cookies only from the domains <code>woolworths.com.au</code> and related vendor URLs. These cookies are used solely for authenticating your session when retrieving invoices and processing cart requests. Cookies are neither stored long-term nor shared with third parties outside of this purpose.
        </li>
        <li>
          <strong>Invoice Data:</strong> When you request invoice processing, the Extension retrieves invoice identifiers and downloads invoice PDFs. These PDFs are converted to Base64 format and transmitted to a designated API endpoint for processing. The transmitted invoice data is used solely to extract relevant information (such as invoice IDs or payment details) and is not stored permanently or used for any other purpose.
        </li>
        <li>
          <strong>Local Storage:</strong> The Extension uses local storage to save user preferences and product mapping data. This information enhances your experience by retaining settings between sessions and is not shared externally.
        </li>
      </ul>
      <h3>b. How Information Is Used</h3>
      <ul>
        <li>
          <strong>Automated Cart Actions:</strong> The Extension uses collected cookies and active session data to authenticate and add items to your cart on permitted vendor websites.
        </li>
        <li>
          <strong>Invoice Retrieval and Processing:</strong> Invoice data, including the PDF content, is sent for processing to help you retrieve your past receipts. This processing occurs only when you actively request it.
        </li>
        <li>
          <strong>User Interaction:</strong> Data from the active tab (via the “activeTab” and “tabs” permissions) is used solely to facilitate actions initiated by you (e.g., opening vendor pages and injecting scripts).
        </li>
      </ul>

      <h2>3. Data Transmission and Storage</h2>
      <p>
        All data transmitted by the Extension, including invoice data and cookies, is sent over secure HTTPS connections to the designated endpoints (e.g., vendor APIs and our processing API). We ensure that only the minimum necessary data is transmitted.
      </p>
      <p>
        Any data stored locally (such as product mappings and user preferences) remains on your device and is not uploaded to external servers.
      </p>

      <h2>4. Security</h2>
      <p>
        We take your privacy and security seriously. The Extension’s code is fully authored, transparent, and does not include obfuscated or remotely loaded code. Access to sensitive data (cookies, invoice PDFs) is limited to what is required to perform the extension’s functions. All network communications are secured, and the extension’s code is structured to ensure that data is used only for its intended purposes.
      </p>

      <h2>5. Data Sharing and Third Parties</h2>
      <ul>
        <li>
          <strong>No Third-Party Sharing:</strong> The Extension does not sell, rent, or share your personal data with third parties for marketing or other purposes.
        </li>
        <li>
          <strong>API Processing:</strong> Invoice data is sent to our API endpoint solely for processing and extracting necessary invoice details. This data is not stored permanently and is not shared with any external service providers beyond this scope.
        </li>
      </ul>

      <h2>6. User Choices and Control</h2>
      <ul>
        <li>
          <strong>Permissions:</strong> You grant permissions (such as cookies, tabs, and scripting) only when you install and actively use the Extension. These permissions are strictly limited to the domains and functionalities described in this Privacy Policy.
        </li>
        <li>
          <strong>Local Data:</strong> You can clear locally stored preferences and product mappings by clearing your browser’s local storage.
        </li>
        <li>
          <strong>Disabling the Extension:</strong> You may disable or uninstall the Extension at any time via your browser settings, which will cease all data collection and processing.
        </li>
      </ul>

      <h2>7. Remote Code</h2>
      <p>
        Our Extension does <strong>not</strong> use remote code. All scripts (background, content, and popup) are bundled within the Extension package and are fully available for review. This ensures that no external or dynamically loaded code is executed, thereby reducing security vulnerabilities.
      </p>

      <h2>8. Changes to This Privacy Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. Any changes will be posted in this section along with the “Last updated” date. We encourage you to review this policy periodically to stay informed about how we are protecting your information.
      </p>

      <h2>9. Contact Information</h2>
      <p>
        If you have any questions or concerns about this Privacy Policy or our data practices, please contact us at:
      </p>
      <p>
        <strong>Email:</strong> [beets.michael@gmail.com] <br />
      </p>
      <p>
        By using Covered, you agree to the collection and use of your data as described in this Privacy Policy.
      </p>
    </div>
  );
};

export default PrivacyPolicyPage;
