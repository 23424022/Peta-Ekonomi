import { z } from "zod";

export const INDONESIAN_WA_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export const whatsappSchema = z
  .string()
  .trim()
  .regex(
    /^\+?[0-9\s\-()]{8,20}$/,
    "Format nomor telepon/WhatsApp tidak valid. Masukkan 8–16 digit angka."
  )
  .refine(
    (val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 8 && digits.length <= 16;
    },
    "Nomor telepon/WhatsApp harus terdiri dari 8–16 digit angka."
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Alamat email tidak valid."),
  password: z
    .string()
    .min(6, "Kata sandi minimal terdiri dari 6 karakter."),
});

export const registerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  email: z.string().trim().email("Alamat email tidak valid."),
  whatsapp_number: whatsappSchema.optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Kata sandi minimal terdiri dari 8 karakter.")
    .max(72, "Kata sandi maksimal 72 karakter."),
});

export const profileUpdateSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter.")
      .optional(),
    whatsapp_number: whatsappSchema.optional().or(z.literal("")).nullable(),
    avatar_url: z
      .string()
      .trim()
      .url("Tautan avatar tidak valid.")
      .nullable()
      .optional(),
  })
  .strict();
