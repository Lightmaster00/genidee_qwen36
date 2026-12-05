import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Genidee — Maturation & Standardisation de Projets',
  description: 'Passez d\'une idée floue à un dossier de projet complet, arbitré et standardisé.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl font-bold text-primary-900">Genidee</span>
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">MVP</span>
            </Link>
            <nav className="flex items-center gap-4">
              <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">
                Connexion
              </Link>
              <Link href="/register" className="btn-primary text-sm">
                Créer un compte
              </Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 mt-20">
          <div className="max-w-6xl mx-auto px-4 py-8 text-center text-sm text-gray-500">
            <p>Genidee — Plateforme de maturation et standardisation de projets</p>
            <p className="mt-1">Transformez vos idées en dossiers structurés, prêts pour les humains et les IA.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
