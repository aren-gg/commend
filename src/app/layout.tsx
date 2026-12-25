import type { Metadata } from "next";
import { Hedvig_Letters_Serif, Reenie_Beanie, Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { Mark } from "@/components/mark";
import { config } from "@/lib/config";
import "./globals.css";

const ui = Schibsted_Grotesk({ variable: "--font-ui", subsets: ["latin"] });
const letter = Hedvig_Letters_Serif({ variable: "--font-letter", subsets: ["latin"], weight: "400" });
const hand = Reenie_Beanie({ variable: "--font-hand", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Commend: references from people who know your work", template: "%s | Commend" },
  description: "Ask someone you've worked with for a reference. They answer a few questions and sign the letter. You send employers the link.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${ui.variable} ${letter.variable} ${hand.variable}`}>
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand"><Mark /> Commend</Link>
            <nav aria-label="Main">
              <Link href="/demo">Demo</Link>
              {config.isLive && <Link href="/request">Ask for a reference</Link>}
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <p>© {new Date().getFullYear()} Commend. All rights reserved.</p>
            <a href="https://github.com/aren-gg/commend">See the code on GitHub</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
