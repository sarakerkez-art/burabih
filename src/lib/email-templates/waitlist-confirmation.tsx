import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface WaitlistConfirmationProps {
  city?: string
}

function WaitlistConfirmation({ city }: WaitlistConfirmationProps) {
  return (
    <Html lang="bs" dir="ltr">
      <Head />
      <Preview>Hvala što ste se prijavili za Bura jutarnje poruke.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>Bura</Text>
          <Heading style={heading}>Hvala na prijavi.</Heading>
          <Text style={paragraph}>
            Prijavljeni ste za Bura jutarnje poruke{city ? ` za ${city}` : ''}.
          </Text>
          <Text style={paragraph}>
            Bura je trenutno u beta fazi. Javit ćemo vam se kada jutarnje poruke budu dostupne.
          </Text>
          <Text style={paragraph}>
            Do tada možete pratiti kvalitet zraka na{' '}
            <Link href="https://burabih.org" style={link}>burabih.org</Link>.
          </Text>
          <Text style={signature}>Buri i tim Bura</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: WaitlistConfirmation,
  subject: 'Hvala! Bura vas čeka',
  displayName: 'Potvrda prijave za jutarnje poruke',
  previewData: { city: 'Sarajevo' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', color: '#1A2E1A' }
const container = { margin: '0 auto', maxWidth: '560px', padding: '40px 28px' }
const brand = { color: '#1A2E1A', fontSize: '18px', fontWeight: '700', margin: '0 0 28px' }
const heading = { color: '#1A2E1A', fontSize: '30px', lineHeight: '1.2', margin: '0 0 20px' }
const paragraph = { color: '#334533', fontSize: '16px', lineHeight: '1.65', margin: '0 0 16px' }
const link = { color: '#1F6B4A', textDecoration: 'underline' }
const signature = { color: '#1A2E1A', fontSize: '16px', fontWeight: '600', margin: '28px 0 0' }
