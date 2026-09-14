import * as React from 'react'
import { render } from '@react-email/render'
import type { SupabaseClient } from '@supabase/supabase-js'
import { TEMPLATES } from './email-templates/registry'

const SENDER_DOMAIN = 'notify.burabih.org'
const FROM = `Bura <noreply@${SENDER_DOMAIN}>`

async function getUnsubscribeToken(supabase: SupabaseClient, email: string) {
  const normalizedEmail = email.toLowerCase()
  const { data: existing, error: lookupError } = await supabase
    .from('email_unsubscribe_tokens')
    .select('token, used_at')
    .eq('email', normalizedEmail)
    .maybeSingle()

  if (lookupError) throw new Error(`Email token lookup failed: ${lookupError.message}`)
  if (existing?.used_at) throw new Error('Email address is unsubscribed')
  if (existing?.token) return existing.token

  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  const { error: insertError } = await supabase
    .from('email_unsubscribe_tokens')
    .insert({ email: normalizedEmail, token })
  if (insertError) throw new Error(`Email token creation failed: ${insertError.message}`)
  return token
}

export async function enqueueWaitlistEmail(
  supabase: SupabaseClient,
  input: {
    templateName: 'waitlist-confirmation' | 'waitlist-notification'
    recipientEmail: string
    idempotencyKey: string
    templateData: Record<string, string | undefined>
  },
) {
  const template = TEMPLATES[input.templateName]
  if (!template) throw new Error(`Email template not found: ${input.templateName}`)

  const recipient = template.to ?? input.recipientEmail
  const normalizedRecipient = recipient.toLowerCase()
  const { data: suppressed, error: suppressionError } = await supabase
    .from('suppressed_emails')
    .select('id')
    .eq('email', normalizedRecipient)
    .maybeSingle()
  if (suppressionError) throw new Error(`Email suppression check failed: ${suppressionError.message}`)
  if (suppressed) return { queued: false as const, reason: 'suppressed' as const }

  const unsubscribeToken = await getUnsubscribeToken(supabase, normalizedRecipient)
  const messageId = crypto.randomUUID()
  const element = React.createElement(template.component, input.templateData)
  const html = await render(element)
  const text = await render(element, { plainText: true })
  const subject = typeof template.subject === 'function'
    ? template.subject(input.templateData)
    : template.subject

  const { error: logError } = await supabase.from('email_send_log').insert({
    message_id: messageId,
    template_name: input.templateName,
    recipient_email: recipient,
    status: 'pending',
  })
  if (logError) throw new Error(`Email log failed: ${logError.message}`)

  const { error: enqueueError } = await supabase.rpc('enqueue_email', {
    queue_name: 'transactional_emails',
    payload: {
      message_id: messageId,
      to: recipient,
      from: FROM,
      sender_domain: SENDER_DOMAIN,
      subject,
      html,
      text,
      purpose: 'transactional',
      label: input.templateName,
      idempotency_key: input.idempotencyKey,
      unsubscribe_token: unsubscribeToken,
      queued_at: new Date().toISOString(),
    },
  })
  if (enqueueError) throw new Error(`Email queue failed: ${enqueueError.message}`)
  return { queued: true as const }
}
