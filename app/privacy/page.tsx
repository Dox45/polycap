'use client';

import { useState } from 'react';
import { ChevronDown, Mail, MapPin } from 'lucide-react';

export default function PrivacyPolicy() {
  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>({
    0: true,
  });

  const toggleSection = (index: number) => {
    setExpandedSections((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const sections = [
    {
      title: 'Introduction',
      content: (
        <p>
          This Privacy Policy explains how PolyCap collects, uses, and protects personal information. By using the Platform, you consent to the practices described herein.
        </p>
      ),
    },
    {
      title: 'Information We Collect',
      content: (
        <div className="space-y-4">
          <div>
            <h4 className="font-semibold text-white mb-2">Information You Provide</h4>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Account details (name, email)</li>
              <li>Authentication details (e.g., Google OAuth info)</li>
              <li>Transaction history</li>
              <li>Communications with support</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-2">Information Collected Automatically</h4>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Device information</li>
              <li>IP address and geolocation estimates</li>
              <li>Browser type and settings</li>
              <li>Usage analytics (pages visited, actions taken)</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-2">Third-Party Data</h4>
            <p className="mb-2">We may receive data from:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Authentication providers (e.g., Google)</li>
              <li>Payment providers</li>
              <li>Analytics services</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      title: 'How We Use Your Information',
      content: (
        <div>
          <p className="mb-3">PolyCap uses your data to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Operate the Platform</li>
            <li>Secure user accounts</li>
            <li>Process transactions</li>
            <li>Prevent fraud and abuse</li>
            <li>Improve user experience</li>
            <li>Comply with legal obligations</li>
          </ul>
          <p className="mt-4 text-slate-300">We do not sell your personal information.</p>
        </div>
      ),
    },
    {
      title: 'How We Share Information',
      content: (
        <div>
          <p className="mb-3">We may share data with:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Service providers (cloud hosting, analytics)</li>
            <li>Regulatory authorities when legally required</li>
            <li>Fraud-prevention partners</li>
          </ul>
          <p className="mt-4 text-slate-300">We do not share personal data with advertisers.</p>
        </div>
      ),
    },
    {
      title: 'Cookies and Tracking',
      content: (
        <div>
          <p className="mb-3">PolyCap uses cookies and similar technologies to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Maintain login sessions</li>
            <li>Improve performance</li>
            <li>Collect analytics</li>
          </ul>
          <p className="mt-4">Users may disable cookies but certain Platform features may not function.</p>
        </div>
      ),
    },
    {
      title: 'Data Security',
      content: (
        <div>
          <p className="mb-3">We implement security measures such as:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Encryption in transit</li>
            <li>Strict access controls</li>
            <li>Regular audits</li>
          </ul>
          <p className="mt-4">No system is completely secure; users are encouraged to maintain strong passwords and secure their devices.</p>
        </div>
      ),
    },
    {
      title: 'Data Retention',
      content: (
        <div>
          <p className="mb-3">We retain data only as long as necessary for:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Legal compliance</li>
            <li>Account functionality</li>
            <li>Fraud prevention</li>
          </ul>
          <p className="mt-4">You may request deletion of your account, after which we will remove personal data unless retention is legally mandated.</p>
        </div>
      ),
    },
    {
      title: 'User Rights',
      content: (
        <div>
          <p className="mb-3">Depending on your jurisdiction, you may have rights to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Access your data</li>
            <li>Request correction</li>
            <li>Request deletion</li>
            <li>Request export of your data</li>
          </ul>
          <p className="mt-4">Contact us for such requests.</p>
        </div>
      ),
    },
    {
      title: "Children's Privacy",
      content: (
        <p>
          PolyCap is not intended for persons under 18. We do not knowingly collect information from minors.
        </p>
      ),
    },
    {
      title: 'International Transfers',
      content: (
        <p>
          If data is transferred across borders, we take steps to ensure compliance with applicable laws.
        </p>
      ),
    },
    {
      title: 'Changes to Privacy Policy',
      content: (
        <p>
          We may update this policy periodically. Continued use of the Platform indicates acceptance of the updated policy.
        </p>
      ),
    },
    {
      title: 'Contact',
      content: (
        <div className="space-y-3">
          <div className="flex items-start space-x-3">
            <Mail size={18} className="text-slate-400 mt-1 flex-shrink-0" />
            <div>
              <p className="font-semibold text-white">Email</p>
              <a href="mailto:support@polycap.example" className="text-blue-400 hover:text-blue-300">
                support@polycap.fun
              </a>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <MapPin size={18} className="text-slate-400 mt-1 flex-shrink-0" />
            <div>
              <p className="font-semibold text-white">Address</p>
              <p className="text-slate-400">Owerri West Imo State</p>
            </div>
          </div>
          <p className="text-sm text-slate-400 mt-4">
            For questions or concerns about this Privacy Policy, please reach out using the contact information above.
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-900/50 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-2">
            <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
            <p className="text-slate-400">Last updated: {new Date().toLocaleDateString()}</p>
          </div>
          <p className="text-slate-300 text-lg mt-4">
            We are committed to protecting your privacy. This policy explains how we collect, use, and safeguard your information.
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="space-y-3">
          {sections.map((section, index) => (
            <div
              key={index}
              className="border border-slate-700 rounded-lg overflow-hidden transition-all duration-300 hover:border-slate-600 bg-slate-800/50 backdrop-blur-sm"
            >
              <button
                onClick={() => toggleSection(index)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-700/30 transition-colors"
              >
                <h2 className="text-lg font-semibold text-white text-left">
                  {index + 1}. {section.title}
                </h2>
                <ChevronDown
                  size={20}
                  className={`text-slate-400 transition-transform duration-300 flex-shrink-0 ml-4 ${
                    expandedSections[index] ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expandedSections[index] && (
                <div className="px-6 py-4 border-t border-slate-700 bg-slate-900/30 text-slate-300 space-y-3">
                  {section.content}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-700">
          <div className="bg-slate-800/50 rounded-lg p-6 backdrop-blur-sm">
            <h3 className="text-white font-semibold mb-3">Your Privacy Matters</h3>
            <p className="text-slate-400 text-sm">
              PolyCap is committed to maintaining the confidentiality and security of your personal information. We regularly review and update our privacy practices to ensure compliance with applicable laws and regulations. If you have any concerns about your privacy, please contact us immediately.
            </p>
          </div>

          <div className="mt-6 text-center text-slate-500 text-sm">
            <p>© {new Date().getFullYear()} PolyCap. All rights reserved.</p>
            <p className="mt-2">This is a draft. Not legal advice.</p>
          </div>
        </div>
      </div>
    </div>
  );
}