import { catchAsync } from "../../utils/catchAsync";
import { BranchService } from "./branch.service";
import sendResponse from "../../utils/sendResponse";
import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { HttpStatusCode } from "axios";

export class BranchController {
  /* =============================
          CREATE BRANCH
     ============================= */
  static createBranch = catchAsync(async (req, res) => {
    const payload = req.body;
    const loggedInUser = res.locals.user;

    // If not SUPER_ADMIN, use their company
    if (loggedInUser.role !== "SUPER_ADMIN") {
      payload.company = loggedInUser.company;
    }

    const branch = await BranchService.createBranch(payload, loggedInUser._id);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Branch created successfully",
      data: branch,
    });
  });

  /* =============================
          GET ALL BRANCHES
     ============================= */
  static getAllBranches = catchAsync(async (req, res) => {
    const { page, limit, search, company, isActive } = req.query;
    const loggedInUser = res.locals.user;

    const filter: Record<string, any> = {};

    // Tenant isolation
    if (loggedInUser.role !== "SUPER_ADMIN") {
      filter.company = loggedInUser.company;
    } else if (company) {
      filter.company = company;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    if (search) {
      filter["$or"] = [
        { name: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
      ];
    }

    const result = await BranchService.getAllBranches(filter, {
      page: Number(page) || 1,
      limit: Number(limit) || 10,
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Branches fetched successfully",
      data: result,
    });
  });

  /* =============================
          GET BRANCH BY ID
     ============================= */
  static getBranchById = catchAsync(async (req, res) => {
    const { id } = req.params;
    const loggedInUser = res.locals.user;

    const branch = await BranchService.getBranchById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      branch.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot access this branch"
      );
    }

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Branch fetched successfully",
      data: branch,
    });
  });

  /* =============================
          UPDATE BRANCH
     ============================= */
  static updateBranch = catchAsync(async (req, res) => {
    const { id } = req.params;
    const payload = req.body;
    const loggedInUser = res.locals.user;

    const existingBranch = await BranchService.getBranchById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      existingBranch.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot update this branch"
      );
    }

    const branch = await BranchService.updateBranch(id, payload);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Branch updated successfully",
      data: branch,
    });
  });

  /* =============================
          DELETE BRANCH
     ============================= */
  static deleteBranch = catchAsync(async (req, res) => {
    const { id } = req.params;
    const loggedInUser = res.locals.user;

    const existingBranch = await BranchService.getBranchById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      existingBranch.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot delete this branch"
      );
    }

    await BranchService.deleteBranch(id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Branch deleted successfully",
      data: null,
    });
  });

  /* =============================
          TOGGLE STATUS
     ============================= */
  static toggleBranchStatus = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { isActive } = req.body;
    const loggedInUser = res.locals.user;

    const existingBranch = await BranchService.getBranchById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      existingBranch.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot update this branch"
      );
    }

    const branch = await BranchService.toggleBranchStatus(id, isActive);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `Branch ${isActive ? "activated" : "deactivated"} successfully`,
      data: branch,
    });
  });

  /* =============================
          GET BRANCHES BY COMPANY
     ============================= */
  static getBranchesByCompany = catchAsync(async (req, res) => {
    const loggedInUser = res.locals.user;
    const companyId = req.query.company || loggedInUser.company;

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      companyId?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot access branches of other companies"
      );
    }

    const branches = await BranchService.getBranchesByCompany(companyId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Branches fetched successfully",
      data: branches,
    });
  });

  /* =============================
          COUNT BRANCHES
     ============================= */
  static countBranches = catchAsync(async (req, res) => {
    const loggedInUser = res.locals.user;

    const filter: Record<string, any> = {};

    if (loggedInUser.role !== "SUPER_ADMIN") {
      filter.company = loggedInUser.company;
    }

    const total = await BranchService.countBranches(filter);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Branches count fetched successfully",
      data: { total },
    });
  });
}

