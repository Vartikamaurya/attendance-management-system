import { Router } from "express";
import { DashboardController } from "./dashboard.controller";
import { verifyToken, authorizeRoles } from "../../middleware/jwtAuth.middleware";

const router = Router();

router.use(verifyToken);

// Super Admin Dashboard
router.get(
  "/super-admin",
  authorizeRoles("SUPER_ADMIN"),
  DashboardController.getSuperAdminDashboard
);

// Admin Dashboard
router.get(
  "/admin",
  authorizeRoles("SUPER_ADMIN", "ADMIN", "JUNIOR_ADMIN"),
  DashboardController.getAdminDashboard
);

// Employee Dashboard
router.get(
  "/employee",
  DashboardController.getEmployeeDashboard
);

export default router;

