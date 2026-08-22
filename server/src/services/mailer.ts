interface EmailMessage {
  to: string;
  subject: string;
  body: string;
}

// Seam for future email flows (address verification, password reset).
// Callers depend on this interface, not on a provider, so adding a real
// transport later (Resend, SES) touches only this file. V1 logs to the
// console; nothing in the auth flow calls it yet.
export const sendEmail = async ({ to, subject, body }: EmailMessage): Promise<void> => {
  console.log(`[mailer] to=${to} subject="${subject}" body="${body}"`);
};
