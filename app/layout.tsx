import type { Metadata } from 'next'
import ThemeScript from '@/components/ThemeScript'
import ThemeToggle from '@/components/ThemeToggle'
import './globals.css'

export const metadata: Metadata = {
  title: 'Писака',
  description: 'Трекер для писателей',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <ThemeToggle />
        {children}
      </body>
    </html>
  )
}