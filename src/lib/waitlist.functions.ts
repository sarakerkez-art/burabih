import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Schema = z.object({
  email: z.string().trim().email().max(255),
  city: z.string().trim().max(120).optional().nullable(),
});

export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((input) => Schema.parse(input))
  .handler(async ({ data }) => {
    const email = data.email.toLowerCase();
    const city = data.city ?? null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Upsert by email; ignore unique conflict so users can re-submit.
    const { data: signup, error } = await supabaseAdmin
      .from("waitlist")
      .upsert({ email, city }, { onConflict: "email" })
      .select("id")
      .single();

    if (error) {
      console.error("[waitlist] insert error", error);
      throw new Error("Failed to save signup");
    }

    const { enqueueWaitlistEmail } = await import("@/lib/waitlist-email.server");
    const timestamp = new Date().toISOString();
    const confirmation = await enqueueWaitlistEmail(supabaseAdmin, {
      templateName: "waitlist-confirmation",
      recipientEmail: email,
      idempotencyKey: `waitlist-confirmation-${signup.id}`,
      templateData: { city: city ?? undefined },
    });

    if (!confirmation.queued) {
      throw new Error("Email address cannot receive Bura messages");
    }

    try {
      await enqueueWaitlistEmail(supabaseAdmin, {
        templateName: "waitlist-notification",
        recipientEmail: "contactburabih@gmail.com",
        idempotencyKey: `waitlist-notification-${signup.id}`,
        templateData: { signupEmail: email, city: city ?? undefined, timestamp },
      });
    } catch (notificationError) {
      console.error("[waitlist] team notification failed", notificationError);
    }

    return { ok: true };
  });
