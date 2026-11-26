import { z } from "zod";

export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

export const createConversationSchema = z.object({
  business_id: z.string().uuid("ID usaha tidak valid."),
});

export const sendMessageSchema = z.object({
  conversation_id: z.string().uuid("ID percakapan tidak valid."),
  content: z
    .string()
    .transform((val) => sanitizePlainText(val))
    .refine((val) => val.length >= 1, {
      message: "Pesan tidak boleh kosong.",
    })
    .refine((val) => val.length <= 500, {
      message: "Pesan maksimal 500 karakter.",
    }),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().trim().url("Endpoint langganan push tidak valid."),
  keys: z.object({
    p256dh: z.string().trim().min(10, "Kunci p256dh tidak valid."),
    auth: z.string().trim().min(6, "Kunci auth tidak valid."),
  }),
});
