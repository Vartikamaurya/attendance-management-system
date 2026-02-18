import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export type UserRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "JUNIOR_ADMIN"
  | "EMPLOYEE";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;

  company?: mongoose.Types.ObjectId; // Not required for SUPER_ADMIN
  branch?: mongoose.Types.ObjectId;  // Optional

  permissions: string[]; // ✅ Dynamic module permissions (for Junior Admin)

  isActive: boolean;
  isDeleted: boolean;

  comparePassword(candidatePassword: string): Promise<boolean>;
}


const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },

    phone: {
      type: String,
    },

    role: {
      type: String,
      enum: ["SUPER_ADMIN", "ADMIN", "JUNIOR_ADMIN", "EMPLOYEE"],
      required: true,
    },

    company: {
      type: Schema.Types.ObjectId,
      ref: "Company",
      required: function (this: IUser) {
        return this.role !== "SUPER_ADMIN";
      },
    },

    branch: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
    },

    // ✅ New Field for Module Based Access
    permissions: {
      type: [String],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

/* ============================= */
/*        INDEXES (Performance)  */
/* ============================= */

// Platform-wide unique email (recommended for SaaS)
userSchema.index({ email: 1 }, { unique: true });

// Fast filtering
userSchema.index({ company: 1 });
userSchema.index({ role: 1 });

/* ============================= */
/*        PASSWORD HASHING       */
/* ============================= */

userSchema.pre("save", async function (this: IUser) {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/* ============================= */
/*     PASSWORD COMPARE METHOD   */
/* ============================= */

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model<IUser>("User", userSchema);

export default User;
