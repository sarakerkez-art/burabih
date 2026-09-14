import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface WaitlistNotificationProps {
  signupEmail?: string
  city?: string
  timestamp?: string
}

function WaitlistNotification({ signupEmail, city, timestamp }: WaitlistNotificationProps) {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>New Bura morning-message signup</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>New Bura signup</Heading>
          <Text style={paragraph}><strong>Email:</strong> {signupEmail ?? 'Not provided'}</Text>
          <Text style={paragraph}><strong>City:</strong> {city ?? 'Not provided'}</Text>
          <Text style={paragraph}><strong>Timestamp:</strong> {timestamp ?? 'Not provided'}</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: WaitlistNotification,
  subject: 'New Bura signup',
  displayName: 'New waitlist signup',
  previewData: {
    signupEmail: 'reader@example.com',
    city: 'Sarajevo',
    timestamp: '2026-09-14T08:00:00.000Z',
  },
  to: 'contactburabih@gmail.com',
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', color: '#1A2E1A' }
const container = { margin: '0 auto', maxWidth: '560px', padding: '40px 28px' }
const heading = { color: '#1A2E1A', fontSize: '26px', lineHeight: '1.2', margin: '0 0 22px' }
const paragraph = { color: '#334533', fontSize: '15px', lineHeight: '1.6', margin: '0 0 8px' }
