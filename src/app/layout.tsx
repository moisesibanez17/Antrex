import { ClerkProvider } from '@clerk/nextjs';
import { Inter } from 'next/font/google';
import { shadcn } from '@clerk/ui/themes';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Plataforma SaaS Multi-tenant',
  description: 'Crea tu tienda y gestiona tus reservas de servicios en minutos.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="h-full">
      <body className={`${inter.className} h-full bg-gray-50 text-gray-900 antialiased`}>
        <ClerkProvider
          appearance={{
            baseTheme: shadcn,
            elements: {
              card: 'bg-background',
              cardBox: 'bg-background border border-border shadow-sm',
              popoverBox: 'bg-background border border-border shadow-sm',
            },
            variables: {
              colorBackground: '#ffffff',
              colorText: '#0f172a',
              colorTextSecondary: '#475569',
              colorPrimary: '#4f46e5',
              colorInputBackground: '#ffffff',
              colorInputText: '#0f172a',
            },
          }}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
