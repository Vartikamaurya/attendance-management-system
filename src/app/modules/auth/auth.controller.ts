import { Request, Response } from "express";
import { AuthService } from "./auth.service";
import { IUserLogin, IUserRegister, IRefreshTokenRequest, IChangePassword } from "./auth.types";

export class AuthController {
  /* =============================
          REGISTER USER
     ============================= */
  static async register(req: Request, res: Response) {
    try {
      const payload: IUserRegister = req.body;
      const { user, tokens } = await AuthService.registerUser(payload);

      res.status(201).json({
        success: true,
        message: "Registration successful ✅",
        data: {
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
          },
          tokens,
        },
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 400;
      res.status(statusCode).json({
        success: false,
        message: err.errorMessage || err.message || "Registration failed",
      });
    }
  }

  /* =============================
          LOGIN USER
     ============================= */
  static async login(req: Request, res: Response) {
    try {
      const payload: IUserLogin = req.body;
      const { user, tokens } = await AuthService.loginUser(payload);

      res.status(200).json({
        success: true,
        message: "Login successful ✅",
        data: {
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            company: user.company,
            permissions: user.permissions,
          },
          tokens,
        },
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 401;
      res.status(statusCode).json({
        success: false,
        message: err.errorMessage || err.message || "Login failed",
      });
    }
  }

  /* =============================
          REFRESH TOKEN
     ============================= */
  static async refreshToken(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body as IRefreshTokenRequest;
      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          message: "Refresh token is required",
        });
      }

      const tokens = await AuthService.refreshToken(refreshToken);
      
      res.status(200).json({
        success: true,
        message: "Token refreshed ✅",
        data: { tokens },
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 401;
      res.status(statusCode).json({
        success: false,
        message: err.errorMessage || err.message || "Invalid refresh token",
      });
    }
  }

  /* =============================
          GET CURRENT USER (ME)
     ============================= */
  static async getMe(req: Request, res: Response) {
    try {
      const loggedInUser = res.locals.user;

      if (!loggedInUser) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Please login",
        });
      }

      const user = await AuthService.getCurrentUser(loggedInUser._id);

      res.status(200).json({
        success: true,
        message: "User fetched successfully",
        data: { user },
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        message: err.errorMessage || err.message || "Failed to get user",
      });
    }
  }

  /* =============================
          CHANGE PASSWORD
     ============================= */
  static async changePassword(req: Request, res: Response) {
    try {
      const loggedInUser = res.locals.user;
      const { oldPassword, newPassword, confirmPassword } = req.body as IChangePassword;

      if (!loggedInUser) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Please login",
        });
      }

      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: "New password and confirm password do not match",
        });
      }

      await AuthService.changePassword(loggedInUser._id, oldPassword, newPassword);

      res.status(200).json({
        success: true,
        message: "Password changed successfully ✅",
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 400;
      res.status(statusCode).json({
        success: false,
        message: err.errorMessage || err.message || "Failed to change password",
      });
    }
  }

  /* =============================
          LOGOUT (Optional - Client side)
     ============================= */
  static async logout(req: Request, res: Response) {
    // For JWT, logout is typically handled client-side by removing the token
    // This endpoint can be used for logging or invalidating refresh tokens in DB
    res.status(200).json({
      success: true,
      message: "Logged out successfully ✅",
    });
  }
}
