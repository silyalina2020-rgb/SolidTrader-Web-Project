import { defineAction } from 'astro:actions';
import { z } from 'zod';
import { getSupabaseAdmin } from '../lib/supabase';

const contactSchema = z.object({
  name:    z.string().min(2,  'Name must be at least 2 characters.'),
  email:   z.string().email('Please enter a valid email address.'),
  subject: z.string().min(2,  'Subject is required.'),
  message: z.string().min(10, 'Message must be at least 10 characters.'),
});

export const server = {
  submitContact: defineAction({
    input: contactSchema,
    handler: async (input: z.infer<typeof contactSchema>) => {
      const supabase = getSupabaseAdmin();
      const { error } = await supabase.from('messages').insert([{
        name:    input.name,
        email:   input.email,
        message: `[${input.subject}] ${input.message}`,
      }]);
      if (error) {
        console.error('Supabase insert error:', error);
        throw new Error(error.message || 'Failed to send message. Please try again.');
      }
      return { success: true };
    },
  }),
};
