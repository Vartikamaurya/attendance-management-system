import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import UserModel from "../user/user.model";
import { IUserLogin, IUserRegister } from "./auth.types";
import { JWT_SECRET, JWT_REFRESH_SECRET } from "../../config/env";
import AppError from "../../errors/AppError";
import { HttpStatusCode } from "axios";

export class AuthService {
  /* =============================
          REGISTER USER
     ============================= */
  static async registerUser(payload: IUserRegister) {
    const { name, email, password, phone, role, company } = payload;

    // Check if user already exists
    const existingUser = await UserModel.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        "Registration Failed",
        "User with this email already exists!"
      );
    }

    // Validate role - cannot self-register as SUPER_ADMIN
    if (role === "SUPER_ADMIN") {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Registration Failed",
        "Cannot register as SUPER_ADMIN!"
      );
    }

    // For ADMIN role, company is required
    if (role === "ADMIN" && !company) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        "Registration Failed",
        "Company is required for Admin registration!"
      );
    }

    // Create user
    const newUser = await UserModel.create({
      name,
      email: email.toLowerCase(),
      password,
      phone,
      role: role || "EMPLOYEE",
      company,
      isActive: true,
      isDeleted: false,
    });

    // Generate tokens
    const accessToken = jwt.sign(
      { id: newUser._id, role: newUser.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );
    const refreshToken = jwt.sign(
      { id: newUser._id },
      JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    // Remove password from response
    const userObj = newUser.toObject();
    delete (userObj as any).password;

    return {
      user: userObj,
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /* =============================
          LOGIN USER
     ============================= */
  static async loginUser(payload: IUserLogin) {
    const { email, password } = payload;

    // Find user with password
    const user = await UserModel.findOne({ 
      email: email.toLowerCase(),
      isDeleted: false 
    }).select("+password");

    if (!user) {
      throw new AppError(
        HttpStatusCode.Unauthorized,
        "Login Failed",
        "Invalid email or password!"
      );
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Login Failed",
        "Your account is deactivated. Please contact admin."
      );
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError(
        HttpStatusCode.Unauthorized,
        "Login Failed",
        "Invalid email or password!"
      );
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );
    const refreshToken = jwt.sign(
      { id: user._id },
      JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    // Remove password from response
    const userObj = user.toObject();
    delete (userObj as any).password;

    return {
      user: userObj,
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  /* =============================
          REFRESH TOKEN
     ============================= */
  static async refreshToken(refreshToken: string) {
    try {
      const payload: any = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
      
      const user = await UserModel.findById(payload.id);
      if (!user || user.isDeleted) {
        throw new AppError(
          HttpStatusCode.Unauthorized,
          "Token Error",
          "Invalid refresh token!"
        );
      }

      if (!user.isActive) {
        throw new AppError(
          HttpStatusCode.Forbidden,
          "Token Error",
          "Your account is deactivated!"
        );
      }

      const accessToken = jwt.sign(
        { id: user._id, role: user.role },
        JWT_SECRET,
        { expiresIn: "1h" }
      );
      const newRefreshToken = jwt.sign(
        { id: user._id },
        JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
      );

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error: any) {
      throw new AppError(
        HttpStatusCode.Unauthorized,
        "Token Error",
        "Invalid or expired refresh token!"
      );
    }
  }

  /* =============================
          GET CURRENT USER
     ============================= */
  static async getCurrentUser(userId: string) {
    const user = await UserModel.findById(userId)
      .select("-password -__v")
      .populate("company", "name code")
      .populate("branch", "name code")
      .lean();

    if (!user || user.isDeleted) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "User Error",
        "User not found!"
      );
    }

    return user;
  }

  /* =============================
          CHANGE PASSWORD
     ============================= */
  static async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string
  ) {
    const user = await UserModel.findById(userId).select("+password");

    if (!user) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "User Error",
        "User not found!"
      );
    }

    // Verify old password
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        "Password Error",
        "Current password is incorrect!"
      );
    }

    // Update password (will be hashed by pre-save hook)
    user.password = newPassword;
    await user.save();

    return { message: "Password changed successfully" };
  }
}
