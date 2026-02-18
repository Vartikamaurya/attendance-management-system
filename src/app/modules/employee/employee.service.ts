import Employee, { IEmployee } from "./employee.model";
import { Types } from "mongoose";
import { HttpStatusCode } from "axios";
import AppError from "../../errors/AppError";

export class EmployeeService {
  /* =============================
          CREATE EMPLOYEE
     ============================= */
  static async createEmployee(
    payload: Partial<IEmployee>,
    createdBy: Types.ObjectId
  ) {
    // Check if employee ID already exists in company
    const existingEmployee = await Employee.findOne({
      company: payload.company,
      employeeId: payload.employeeId,
    });

    if (existingEmployee) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        "Request Failed",
        "Employee with this ID already exists in this company!"
      );
    }

    // Check email uniqueness
    const existingEmail = await Employee.findOne({
      email: payload.email?.toLowerCase(),
      isDeleted: false,
    });

    if (existingEmail) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        "Request Failed",
        "Employee with this email already exists!"
      );
    }

    const employee = await Employee.create({
      ...payload,
      email: payload.email?.toLowerCase(),
      createdBy,
    });

    return employee;
  }

  /* =============================
          GET ALL EMPLOYEES
     ============================= */
  static async getAllEmployees(
    filter: Record<string, any> = {},
    query: { page?: number; limit?: number } = { page: 1, limit: 10 }
  ) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const finalFilter = { ...filter, isDeleted: false };

    const employees = await Employee.find(finalFilter)
      .select("-__v")
      .populate("company", "name code")
      .populate("branch", "name code")
      .populate("department", "name code")
      .populate("designation", "title")
      .populate("reportingManager", "firstName lastName email")
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 })
      .lean();

    const total = await Employee.countDocuments(finalFilter);

    return {
      employees,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /* =============================
          GET EMPLOYEE BY ID
     ============================= */
  static async getEmployeeById(_id: string | Types.ObjectId) {
    const employee = await Employee.findById(_id)
      .select("-__v")
      .populate("company", "name code")
      .populate("branch", "name code")
      .populate("department", "name code")
      .populate("designation", "title")
      .populate("reportingManager", "firstName lastName email")
      .populate("user", "name email role")
      .lean();

    if (!employee || employee.isDeleted) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Employee not found!"
      );
    }

    return employee;
  }

  /* =============================
          UPDATE EMPLOYEE
     ============================= */
  static async updateEmployee(
    _id: string | Types.ObjectId,
    payload: Partial<IEmployee>
  ) {
    // Check email uniqueness if updating email
    if (payload.email) {
      const existingEmail = await Employee.findOne({
        email: payload.email.toLowerCase(),
        _id: { $ne: _id },
        isDeleted: false,
      });

      if (existingEmail) {
        throw new AppError(
          HttpStatusCode.BadRequest,
          "Request Failed",
          "Employee with this email already exists!"
        );
      }
      payload.email = payload.email.toLowerCase();
    }

    const employee = await Employee.findByIdAndUpdate(_id, payload, {
      new: true,
    })
      .select("-__v")
      .populate("company", "name code")
      .populate("branch", "name code")
      .populate("department", "name code")
      .lean();

    if (!employee) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Employee not found!"
      );
    }

    return employee;
  }

  /* =============================
          DELETE EMPLOYEE (SOFT)
     ============================= */
  static async deleteEmployee(_id: string | Types.ObjectId) {
    const employee = await Employee.findByIdAndUpdate(
      _id,
      { isDeleted: true, isActive: false },
      { new: true }
    ).lean();

    if (!employee) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Employee not found!"
      );
    }

    return employee;
  }

  /* =============================
          TOGGLE EMPLOYEE STATUS
     ============================= */
  static async toggleEmployeeStatus(
    _id: string | Types.ObjectId,
    isActive: boolean
  ) {
    const employee = await Employee.findByIdAndUpdate(
      _id,
      { isActive },
      { new: true }
    )
      .select("-__v")
      .lean();

    if (!employee || employee.isDeleted) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Employee not found!"
      );
    }

    return employee;
  }

  /* =============================
          GET EMPLOYEES DROPDOWN
     ============================= */
  static async getEmployeesDropdown(
    companyId: string | Types.ObjectId,
    departmentId?: string
  ) {
    const filter: Record<string, any> = {
      company: companyId,
      isDeleted: false,
      isActive: true,
    };

    if (departmentId) {
      filter.department = departmentId;
    }

    const employees = await Employee.find(filter)
      .select("employeeId firstName lastName email")
      .lean();

    return employees;
  }

  /* =============================
          COUNT EMPLOYEES
     ============================= */
  static async countEmployees(filter: Record<string, any> = {}) {
    return await Employee.countDocuments({ ...filter, isDeleted: false });
  }

  /* =============================
          GET EMPLOYEE STATS
     ============================= */
  static async getEmployeeStats(companyId?: string | Types.ObjectId) {
    const filter: Record<string, any> = { isDeleted: false };
    if (companyId) {
      filter.company = companyId;
    }

    const [total, active, onNotice, resigned] = await Promise.all([
      Employee.countDocuments(filter),
      Employee.countDocuments({ ...filter, employmentStatus: "Active" }),
      Employee.countDocuments({ ...filter, employmentStatus: "On-Notice" }),
      Employee.countDocuments({ ...filter, employmentStatus: "Resigned" }),
    ]);

    return { total, active, onNotice, resigned };
  }

  /* =============================
          GENERATE EMPLOYEE ID
     ============================= */
  static async generateEmployeeId(companyId: string | Types.ObjectId) {
    const count = await Employee.countDocuments({ company: companyId });
    const year = new Date().getFullYear().toString().slice(-2);
    return `EMP${year}${String(count + 1).padStart(4, "0")}`;
  }
}

