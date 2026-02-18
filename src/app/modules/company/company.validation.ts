import { z } from "zod";
import mongoose from "mongoose";

/* =============================
      CREATE COMPANY VALIDATION
   ============================= */
export const createCompanyValidationSchema = z.object({
  body: z.object({
    name: z
      .string({ message: "Company name is required" })
      .min(2, { message: "Name must be at least 2 characters" })
      .max(100, { message: "Name must be less than 100 characters" })
      .trim(),
    code: z
      .string({ message: "Company code is required" })
      .min(2, { message: "Code must be at least 2 characters" })
      .max(20, { message: "Code must be less than 20 characters" })
      .trim(),
    email: z
      .string({ message: "Email is required" })
      .email({ message: "Invalid email address" })
      .trim(),
    phone: z.string().optional(),
    address: z.string().max(500).optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    pincode: z.string().optional(),
    logo: z.string().optional(),
    website: z.string().optional(),
    gstNumber: z.string().optional(),
    panNumber: z.string().optional(),
    registrationNumber: z.string().optional(),
    establishedDate: z.string().optional(),
  }),
});

/* =============================
      UPDATE COMPANY VALIDATION
   ============================= */
export const updateCompanyValidationSchema = z.object({
  params: z.object({
    id: z
      .string()
      .refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: "Invalid company ID",
      }),
  }),
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    code: z.string().min(2).max(20).optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    address: z.string().max(500).optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    pincode: z.string().optional(),
    logo: z.string().optional(),
    website: z.string().optional(),
    gstNumber: z.string().optional(),
    panNumber: z.string().optional(),
    registrationNumber: z.string().optional(),
    establishedDate: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

/* =============================
      TOGGLE STATUS VALIDATION
   ============================= */
export const toggleStatusValidationSchema = z.object({
  params: z.object({
    id: z
      .string()
      .refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: "Invalid company ID",
      }),
  }),
  body: z.object({
    isActive: z.boolean({ message: "isActive is required" }),
  }),
});

export const CompanyValidations = {
  createCompanyValidationSchema,
  updateCompanyValidationSchema,
  toggleStatusValidationSchema,
};

