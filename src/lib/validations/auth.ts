import { z } from "zod";

export const INDONESIAN_WA_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export function cleanIndonesianWhatsapp(raw: string): string {
  return raw.trim().replace(/[\s\-().]/g, "");
}

export const whatsappSchema = z
  .string()
  .trim()
  .transform((val) => cleanIndonesianWhatsapp(val))
  .refine(
    (val) => INDONESIAN_WA_REGEX.test(val),
    "Format WhatsApp harus nomor HP Indonesia yang diawali 08, 628, atau +628 (contoh: 081234567890)."
  );

export const ADMIN_USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;

export const adminLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username Admin minimal 3 karakter.")
    .max(100, "Username Admin terlalu panjang.")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(6, "Kata sandi minimal terdiri dari 6 karakter."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Alamat email tidak valid.")
    .transform((value) => value.toLowerCase()),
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
  email: z
    .string()
    .trim()
    .email("Alamat email tidak valid.")
    .transform((value) => value.toLowerCase()),
  whatsapp_number: z.union([whatsappSchema, z.literal("")]).optional(),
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
    whatsapp_number: z
      .union([whatsappSchema, z.literal(""), z.null()])
      .optional(),
    avatar_url: z
      .string()
      .trim()
      .url("Tautan avatar tidak valid.")
      .nullable()
      .optional(),
  })
  .strict();
