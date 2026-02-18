import { catchAsync } from "../../utils/catchAsync";
import { EmployeeService } from "./employee.service";
import sendResponse from "../../utils/sendResponse";
import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { HttpStatusCode } from "axios";

export class EmployeeController {
  /* =============================
          CREATE EMPLOYEE
     ============================= */
  static createEmployee = catchAsync(async (req, res) => {
    const payload = req.body;
    const loggedInUser = res.locals.user;

    if (loggedInUser.role !== "SUPER_ADMIN") {
      payload.company = loggedInUser.company;
    }

    // Generate employee ID if not provided
    if (!payload.employeeId) {
      payload.employeeId = await EmployeeService.generateEmployeeId(
        payload.company
      );
    }

    const employee = await EmployeeService.createEmployee(
      payload,
      loggedInUser._id
    );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: "Employee created successfully",
      data: employee,
    });
  });

  /* =============================
          GET ALL EMPLOYEES
     ============================= */
  static getAllEmployees = catchAsync(async (req, res) => {
    const {
      page,
      limit,
      search,
      company,
      branch,
      department,
      employmentStatus,
      employmentType,
    } = req.query;
    const loggedInUser = res.locals.user;

    const filter: Record<string, any> = {};

    // Tenant isolation
    if (loggedInUser.role !== "SUPER_ADMIN") {
      filter.company = loggedInUser.company;
    } else if (company) {
      filter.company = company;
    }

    if (branch) filter.branch = branch;
    if (department) filter.department = department;
    if (employmentStatus) filter.employmentStatus = employmentStatus;
    if (employmentType) filter.employmentType = employmentType;

    if (search) {
      filter["$or"] = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { employeeId: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const result = await EmployeeService.getAllEmployees(filter, {
      page: Number(page) || 1,
      limit: Number(limit) || 10,
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employees fetched successfully",
      data: result,
    });
  });

  /* =============================
          GET EMPLOYEE BY ID
     ============================= */
  static getEmployeeById = catchAsync(async (req, res) => {
    const { id } = req.params;
    const loggedInUser = res.locals.user;

    const employee = await EmployeeService.getEmployeeById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      employee.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot access this employee"
      );
    }

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employee fetched successfully",
      data: employee,
    });
  });

  /* =============================
          UPDATE EMPLOYEE
     ============================= */
  static updateEmployee = catchAsync(async (req, res) => {
    const { id } = req.params;
    const payload = req.body;
    const loggedInUser = res.locals.user;

    const existingEmployee = await EmployeeService.getEmployeeById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      existingEmployee.company?._id?.toString() !==
        loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot update this employee"
      );
    }

    const employee = await EmployeeService.updateEmployee(id, payload);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employee updated successfully",
      data: employee,
    });
  });

  /* =============================
          DELETE EMPLOYEE
     ============================= */
  static deleteEmployee = catchAsync(async (req, res) => {
    const { id } = req.params;
    const loggedInUser = res.locals.user;

    const existingEmployee = await EmployeeService.getEmployeeById(id);

    // Tenant isolation
    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      existingEmployee.company?._id?.toString() !==
        loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot delete this employee"
      );
    }

    await EmployeeService.deleteEmployee(id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employee deleted successfully",
      data: null,
    });
  });

  /* =============================
          TOGGLE STATUS
     ============================= */
  static toggleEmployeeStatus = catchAsync(async (req, res) => {
    const { id } = req.params;
    const { isActive } = req.body;
    const loggedInUser = res.locals.user;

    const existingEmployee = await EmployeeService.getEmployeeById(id);

    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      existingEmployee.company?._id?.toString() !==
        loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "You cannot update this employee"
      );
    }

    const employee = await EmployeeService.toggleEmployeeStatus(id, isActive);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `Employee ${isActive ? "activated" : "deactivated"} successfully`,
      data: employee,
    });
  });

  /* =============================
          GET EMPLOYEES DROPDOWN
     ============================= */
  static getEmployeesDropdown = catchAsync(async (req, res) => {
    const loggedInUser = res.locals.user;
    const companyId = req.query.company || loggedInUser.company;
    const departmentId = req.query.department as string | undefined;

    if (
      loggedInUser.role !== "SUPER_ADMIN" &&
      companyId?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        "Forbidden",
        "Access denied"
      );
    }

    const employees = await EmployeeService.getEmployeesDropdown(
      companyId,
      departmentId
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employees fetched successfully",
      data: employees,
    });
  });

  /* =============================
          GET EMPLOYEE STATS
     ============================= */
  static getEmployeeStats = catchAsync(async (req, res) => {
    const loggedInUser = res.locals.user;
    const companyId =
      loggedInUser.role === "SUPER_ADMIN"
        ? req.query.company
        : loggedInUser.company;

    const stats = await EmployeeService.getEmployeeStats(companyId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employee stats fetched successfully",
      data: stats,
    });
  });

  /* =============================
          COUNT EMPLOYEES
     ============================= */
  static countEmployees = catchAsync(async (req, res) => {
    const loggedInUser = res.locals.user;

    const filter: Record<string, any> = {};

    if (loggedInUser.role !== "SUPER_ADMIN") {
      filter.company = loggedInUser.company;
    }

    const total = await EmployeeService.countEmployees(filter);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employees count fetched successfully",
      data: { total },
    });
  });

  /* =============================
          GENERATE EMPLOYEE ID
     ============================= */
  static generateEmployeeId = catchAsync(async (req, res) => {
    const loggedInUser = res.locals.user;
    const companyId = req.query.company || loggedInUser.company;

    const employeeId = await EmployeeService.generateEmployeeId(companyId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Employee ID generated successfully",
      data: { employeeId },
    });
  });
}

