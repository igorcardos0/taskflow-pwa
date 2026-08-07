import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

// A interface inteira é monoespaçada — `--font-sans` e `--font-mono` apontam
// para a mesma família (ver `globals.css`).
const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lusa Task Flow",
  description: "Gestão de tarefas LUSA",
  applicationName: "Lusa Task Flow",
  appleWebApp: {
    capable: true,
    title: "Task Flow",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

/**
 * `themeColor` tem que morar aqui: dentro de `metadata` está depreciado desde o
 * Next 14. Valor único e escuro de propósito — o app fixa o tema dark
 * (`enableSystem={false}` no ThemeProvider), então variar por
 * `prefers-color-scheme` deixaria a barra do sistema clara com o app escuro.
 */
export const viewport: Viewport = {
  themeColor: "#070d14",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
