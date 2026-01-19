import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FriedmannJr | Financial Planning Portal",
  description: "Understand your advisor-approved financial recommendations | Built with passion for FriedmannAI",
};

/**
 * Root Layout Component
 *
 * Architecture Decision: Simple layout with minimal wrapper to keep
 * the focus on content. Header is included for navigation context.
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Easter egg for developers */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              console.log('%c🚀 Hello FriedmannAI Team!', 'font-size: 24px; font-weight: bold; color: #1d4ed8;');
              console.log('%cThis demo was built to showcase my passion for financial AI.', 'font-size: 14px; color: #374151;');
              console.log('%cI would love the opportunity to contribute to FriedmannAI!', 'font-size: 14px; color: #059669;');
              console.log('%c- Built with Next.js, TypeScript, Tailwind, and Gemini AI', 'font-size: 12px; color: #6b7280;');
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-neutral-50">
        {/* Header with branding and disclaimer */}
        <header className="bg-white border-b border-neutral-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center cursor-pointer hover:bg-primary-800 transition-colors"
                  title="FriedmannAI: Where I want to build the future of financial intelligence"
                >
                  <span className="text-white font-bold text-sm">FA</span>
                </div>
                <span className="font-semibold text-neutral-800">
                  FriedmannJr
                </span>
              </div>
              <div className="text-xs text-neutral-500 bg-yellow-50 px-3 py-1 rounded border border-yellow-200">
                Demonstration Only – Not Financial Advice
              </div>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>

        {/* Footer with compliance notice */}
        <footer className="bg-white border-t border-neutral-200 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <p className="text-xs text-neutral-500 text-center">
              This portal is for demonstration purposes only. All recommendations
              are advisor-approved and read-only. This system does not generate
              financial advice. AI is used only to explain existing recommendations.
              Consult a qualified professional for actual financial decisions.
            </p>
            {/* Easter egg: subtle hint */}
            <p className="text-[10px] text-neutral-300 text-center mt-4 hover:text-primary-600 transition-colors cursor-default" title="I would love to build the future of financial AI at FriedmannAI!">
              Crafted with care by someone who dreams of building the future of financial advising at FriedmannAI
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
