import { z } from "zod";

export const userRoles = ["ADMIN", "EDITOR", "AUTHOR"] as const;
export type UserRoleValue = (typeof userRoles)[number];

export const inviteUserSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  name: z.string().trim().max(80, "Name must be 80 characters or fewer."),
  role: z.enum(userRoles),
});

export type UserFormValues = z.infer<typeof inviteUserSchema>;

// Email can't be changed after a user is created
export const updateUserSchema = z.object({
  name: z.string().trim().max(80, "Name must be 80 characters or fewer."),
  role: z.enum(userRoles),
});