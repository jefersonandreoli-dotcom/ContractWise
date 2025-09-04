'use server';
/**
 * @fileOverview A service for sending emails.
 *
 * - sendEmail - A flow that sends an email.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

// Schema and type are now defined in the calling file (use-data.ts)
const EmailInputSchema = z.object({
  to: z.string().email().describe('The recipient email address.'),
  subject: z.string().describe('The subject of the email.'),
  body: z.string().describe('The HTML body of the email.'),
});

export const sendEmail = ai.defineFlow(
  {
    name: 'sendEmail',
    inputSchema: EmailInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async (input) => {
    console.log('--- SENDING EMAIL (SIMULATION) ---');
    console.log(`To: ${input.to}`);
    console.log(`Subject: ${input.subject}`);
    console.log('Body:', input.body.replace(/<[^>]*>/g, '').substring(0, 100) + '...'); // Log plain text snippet
    console.log('------------------------------------');

    // In a real-world scenario, you would integrate an email service
    // provider here, like Nodemailer, SendGrid, AWS SES, etc.
    //
    // Example with a hypothetical email provider:
    //
    // try {
    //   await emailProvider.send({
    //     to: input.to,
    //     from: 'noreply@your-app.com',
    //     subject: input.subject,
    //     html: input.body,
    //   });
    //   return { success: true };
    // } catch (error) {
    //   console.error('Failed to send email:', error);
    //   return { success: false };
    // }

    // For this simulation, we'll always return success.
    return { success: true };
  }
);
