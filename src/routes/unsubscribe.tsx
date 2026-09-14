import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { WindMark } from '@/components/WindMark'

type Status = 'checking' | 'valid' | 'submitting' | 'success' | 'invalid' | 'used' | 'error'

export const Route = createFileRoute('/unsubscribe')({
  head: () => ({
    meta: [
      { title: 'Odjava sa Bura poruka' },
      { name: 'description', content: 'Odjava sa Bura email poruka.' },
      { property: 'og:title', content: 'Odjava sa Bura poruka' },
      { property: 'og:description', content: 'Odjava sa Bura email poruka.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: UnsubscribePage,
})

function UnsubscribePage() {
  const [status, setStatus] = useState<Status>('checking')
  const [token, setToken] = useState('')

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('token') ?? ''
    setToken(value)
    if (!value) {
      setStatus('invalid')
      return
    }
    fetch(`/email/unsubscribe?token=${encodeURIComponent(value)}`)
      .then(async (response) => {
        const body = await response.json() as { valid?: boolean; reason?: string }
        if (body.reason === 'already_unsubscribed') setStatus('used')
        else setStatus(response.ok && body.valid ? 'valid' : 'invalid')
      })
      .catch(() => setStatus('error'))
  }, [])

  const unsubscribe = async () => {
    setStatus('submitting')
    try {
      const response = await fetch('/email/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const body = await response.json() as { success?: boolean; reason?: string }
      if (body.success) setStatus('success')
      else if (body.reason === 'already_unsubscribed') setStatus('used')
      else setStatus('error')
    } catch {
      setStatus('error')
    }
  }

  const message = status === 'success' ? 'Uspješno ste se odjavili.'
    : status === 'used' ? 'Ova adresa je već odjavljena.'
      : status === 'invalid' ? 'Ovaj link za odjavu nije važeći.'
        : status === 'error' ? 'Odjava trenutno nije uspjela. Pokušajte ponovo.'
          : 'Više ne želite primati Bura jutarnje poruke?'

  return (
    <main className="min-h-screen bg-offwhite px-5 py-16 text-forest">
      <div className="mx-auto max-w-lg text-center">
        <div className="mb-10 inline-flex items-center gap-3 text-2xl font-bold">
          <WindMark size={34} /> Bura
        </div>
        <h1 className="text-3xl font-bold">Odjava sa poruka</h1>
        <p className="mt-4 text-muted-foreground">{message}</p>
        {status === 'valid' && (
          <Button className="mt-8" onClick={unsubscribe}>Potvrdi odjavu</Button>
        )}
        {status === 'submitting' && <p className="mt-8 text-sm">Odjava je u toku...</p>}
        <a href="/" className="mt-10 block text-sm font-semibold text-forest underline">Nazad na Bura</a>
      </div>
    </main>
  )
}