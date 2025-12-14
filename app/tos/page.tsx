'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function TermsOfService() {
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
        <>
          <p>
            Welcome to PolyCap, a platform that enables users to participate in information markets and trade on the likelihood of real-world outcomes. By accessing or using PolyCap (the "Platform"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree, do not use the Platform.
          </p>
          <p>
            These Terms form a legally binding agreement between you ("User," "you") and PolyCap ("Company," "we," "us," "our").
          </p>
        </>
      ),
    },
    {
      title: 'Eligibility',
      content: (
        <>
          <p>To use PolyCap, you affirm that:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>You are at least 18 years old.</li>
            <li>You are legally able to enter into binding contracts.</li>
            <li>You are not a resident of any jurisdiction where use of information markets is restricted or prohibited.</li>
            <li>You are not using the Platform for illegal activities, including money laundering, fraud, or sanctions evasion.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Account Registration',
      content: (
        <>
          <p>To access certain features, you may need to create an account and authenticate via approved methods (e.g., Google Sign-In). You agree to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Provide accurate and complete information.</li>
            <li>Maintain the security of your account.</li>
            <li>Accept full responsibility for all activities occurring under your account.</li>
          </ul>
          <p>
            We may suspend or terminate your account if suspicious or harmful activity is detected.
          </p>
        </>
      ),
    },
    {
      title: 'Platform Functionality',
      content: (
        <>
          <p>PolyCap provides markets where users can trade outcome-linked digital positions. These markets:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Represent crowd-driven predictions on real-world events.</li>
            <li>Do not constitute financial advice, investment products, or guarantees.</li>
            <li>May be subject to updates, resolution rules, or corrections.</li>
          </ul>
          <p className="mt-4">The Company retains full discretion to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>List or delist markets.</li>
            <li>Pause trading during technical issues.</li>
            <li>Resolve markets based on publicly verifiable information.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Trading Activities',
      content: (
        <>
          <p>Users may buy or sell positions representing the probability of an event. By trading, you acknowledge that:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Markets can be volatile.</li>
            <li>You may lose all value of positions purchased.</li>
            <li>All trades are final and irreversible.</li>
            <li>You are solely responsible for evaluating risks.</li>
            <li>Fraudulent trading, manipulation, or abuse of the platform is prohibited.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Fees',
      content: (
        <p>
          PolyCap may charge fees for transactions, market creation, or withdrawals. Fee structures may change with notice posted on the Platform.
        </p>
      ),
    },
    {
      title: 'Prohibited Activities',
      content: (
        <>
          <p>You agree not to:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Interfere with Platform operations.</li>
            <li>Circumvent restrictions or create multiple accounts for abuse.</li>
            <li>Use automated bots without explicit authorization.</li>
            <li>Submit false information to influence market outcomes.</li>
            <li>Engage in illegal activities under local or international law.</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Market Resolution',
      content: (
        <>
          <p>
            Market outcomes are determined according to publicly verifiable data, including authoritative news sources and official reports. PolyCap's resolution decisions are final.
          </p>
          <p className="mt-4">If uncertainty arises, we may:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Delay resolution</li>
            <li>Modify the rules for clarity</li>
            <li>Void a market</li>
          </ul>
        </>
      ),
    },
    {
      title: 'Intellectual Property',
      content: (
        <p>
          All logos, branding, designs, features, interfaces, and content on PolyCap are owned by the Company. You may not copy, modify, or distribute our materials without permission.
        </p>
      ),
    },
    {
      title: 'Disclaimers',
      content: (
        <>
          <p>PolyCap is provided on an "AS IS" and "AS AVAILABLE" basis. We disclaim all warranties, including:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Uninterrupted service</li>
            <li>Accuracy of market information</li>
            <li>Suitability for investment decisions</li>
          </ul>
          <p className="mt-4">
            You acknowledge that you use the Platform at your own risk.
          </p>
        </>
      ),
    },
    {
      title: 'Limitation of Liability',
      content: (
        <>
          <p>PolyCap will not be liable for:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Loss of funds</li>
            <li>System outages</li>
            <li>Data breaches beyond our control</li>
            <li>Decisions made based on market information</li>
          </ul>
          <p className="mt-4">
            Our total liability, if any, is limited to the amount you paid in fees within the last 12 months.
          </p>
        </>
      ),
    },
    {
      title: 'Termination',
      content: (
        <>
          <p>We may suspend or terminate your access if you:</p>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li>Violate these Terms</li>
            <li>Engage in harmful activity</li>
            <li>Pose a security risk</li>
          </ul>
          <p className="mt-4">
            You may delete your account at any time.
          </p>
        </>
      ),
    },
    {
      title: 'Changes to Terms',
      content: (
        <p>
          We may update these Terms occasionally. Changes will be communicated via the Platform. Continued use after changes means you accept the updated Terms.
        </p>
      ),
    },
    {
      title: 'Governing Law',
      content: (
        <p>
          These Terms are governed by the laws of [Insert Jurisdiction, e.g., Nigeria or another operating country].
        </p>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="border-b border-slate-700 bg-slate-900/50 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-2">
            <h1 className="text-4xl font-bold text-white mb-2">Terms of Service</h1>
            <p className="text-slate-400">Last updated: {new Date().toLocaleDateString()}</p>
          </div>
          <p className="text-slate-300 text-lg mt-4">
            Please read these Terms carefully before using PolyCap. By accessing our platform, you agree to be bound by these terms.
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
            <h3 className="text-white font-semibold mb-3">Important Notice</h3>
            <p className="text-slate-400 text-sm">
              These Terms of Service form a legally binding agreement between you and PolyCap. By using this platform, you acknowledge that you have read, understood, and agree to be bound by all provisions outlined in these Terms. If you do not agree to any part of these Terms, please discontinue use of the Platform immediately.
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