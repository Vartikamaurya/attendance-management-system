import Company, { ICompany } from "./company.model";
import { Types } from "mongoose";
import { HttpStatusCode } from "axios";
import AppError from "../../errors/AppError";

export class CompanyService {
  /* =============================
          CREATE COMPANY
     ============================= */
  static async createCompany(
    payload: Partial<ICompany>,
    createdBy: Types.ObjectId
  ) {
    // Check if company code already exists
    const existingCompany = await Company.findOne({
      code: payload.code?.toUpperCase(),
    });

    if (existingCompany) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        "Request Failed",
        "Company with this code already exists!"
      );
    }

    const company = await Company.create({
      ...payload,
      code: payload.code?.toUpperCase(),
      createdBy,
    });

    return company;
  }

  /* =============================
          GET ALL COMPANIES
     ============================= */
  static async getAllCompanies(
    filter: Record<string, any> = {},
    query: { page?: number; limit?: number } = { page: 1, limit: 10 }
  ) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const finalFilter = { ...filter, isDeleted: false };

    const companies = await Company.find(finalFilter)
      .select("-__v")
      .populate("createdBy", "name email")
      .limit(limit)
      .skip(skip)
      .sort({ createdAt: -1 })
      .lean();

    const total = await Company.countDocuments(finalFilter);

    return {
      companies,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /* =============================
          GET COMPANY BY ID
     ============================= */
  static async getCompanyById(_id: string | Types.ObjectId) {
    const company = await Company.findById(_id)
      .select("-__v")
      .populate("createdBy", "name email")
      .lean();

    if (!company || company.isDeleted) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Company not found!"
      );
    }

    return company;
  }

  /* =============================
          UPDATE COMPANY
     ============================= */
  static async updateCompany(
    _id: string | Types.ObjectId,
    payload: Partial<ICompany>
  ) {
    // If updating code, check uniqueness
    if (payload.code) {
      const existingCompany = await Company.findOne({
        code: payload.code.toUpperCase(),
        _id: { $ne: _id },
      });

      if (existingCompany) {
        throw new AppError(
          HttpStatusCode.BadRequest,
          "Request Failed",
          "Company with this code already exists!"
        );
      }
      payload.code = payload.code.toUpperCase();
    }

    const company = await Company.findByIdAndUpdate(_id, payload, { new: true })
      .select("-__v")
      .populate("createdBy", "name email")
      .lean();

    if (!company) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Company not found!"
      );
    }

    return company;
  }

  /* =============================
          DELETE COMPANY (SOFT)
     ============================= */
  static async deleteCompany(_id: string | Types.ObjectId) {
    const company = await Company.findByIdAndUpdate(
      _id,
      { isDeleted: true },
      { new: true }
    ).lean();

    if (!company) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Company not found!"
      );
    }

    return company;
  }

  /* =============================
          TOGGLE COMPANY STATUS
     ============================= */
  static async toggleCompanyStatus(
    _id: string | Types.ObjectId,
    isActive: boolean
  ) {
    const company = await Company.findByIdAndUpdate(
      _id,
      { isActive },
      { new: true }
    )
      .select("-__v")
      .lean();

    if (!company || company.isDeleted) {
      throw new AppError(
        HttpStatusCode.NotFound,
        "Request Failed",
        "Company not found!"
      );
    }

    return company;
  }

  /* =============================
          COUNT COMPANIES
     ============================= */
  static async countCompanies(filter: Record<string, any> = {}) {
    return await Company.countDocuments({ ...filter, isDeleted: false });
  }
}

