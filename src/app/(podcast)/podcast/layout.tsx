//app/(podcast)/layout.tsx
import './style.css'
import '../../normalize.css'

export default async function PodcastLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // You can add site-specific settings here if needed
  // const payload = await getPayload({ config })
  
  return (
    <html lang="en">
      <body>
        <header className="podcast-header">

        </header>
        
        <main className="podcast-main">
          {children}
        </main>
        
      </body>
    </html>
  )
}