// import { catchAsync } from '../../utils/catchAsync';
// import { UserService } from './user.service';
// import AppError from '../../errors/AppError';
// import sendResponse from '../../utils/sendResponse';
// import { HttpStatusCode } from 'axios';
// import httpStatus from 'http-status';

// export class UserController {
//   /* =============================
//         CREATE NEW USER (SUPER ADMIN ONLY)
//      ============================= */
//   static createUser = catchAsync(async (req, res) => {
//     const payload = req.body;

//     // Super admin check (assuming res.locals.user has logged-in user info)
//     if (res.locals.user.role !== 'super_admin') {
//       throw new AppError(
//         HttpStatusCode.Forbidden,
//         'Permission Denied',
//         'Only super admin can create users!'
//       );
//     }

//     const newUser = await UserService.createNewUser(payload);
//     sendResponse(res, {
//       statusCode: httpStatus.CREATED,
//       success: true,
//       message: 'User created successfully',
//       data: newUser,
//     });
//   });

//   /* =============================
//         GET USER BY ID
//      ============================= */
//   static getUserById = catchAsync(async (req, res) => {
//     const { id } = req.params;
//     const userId = Array.isArray(id) ? id[0] : id;
//     const user = await UserService.findUserById(userId);

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'User fetched successfully',
//       data: user,
//     });
//   });

//   /* =============================
//         GET USER LIST (WITH FILTER + PAGINATION)
//      ============================= */
//   static getUserList = catchAsync(async (req, res) => {
//     const { page, limit, role, search } = req.query;

//     const filter: Record<string, any> = { isDeleted: false };
//     if (role) filter.role = role;

//     if (search) {
//       filter['$or'] = [
//         { name: { $regex: search, $options: 'i' } },
//         { email: { $regex: search, $options: 'i' } },
//         { phone: { $regex: search, $options: 'i' } },
//       ];
//     }

//     const result = await UserService.findUserList(
//       filter,
//       { page: Number(page) || 1, limit: Number(limit) || 10 }
//     );

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'Users fetched successfully',
//       data: result,
//     });
//   });

//   /* =============================
//         UPDATE USER
//      ============================= */
//   static updateUser = catchAsync(async (req, res) => {
//     const { id } = req.params;
//     const payload = req.body;
//     const userId = Array.isArray(id) ? id[0] : id;

//     const updatedUser = await UserService.updateUser({ _id: userId }, payload);

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'User updated successfully',
//       data: updatedUser,
//     });
//   });

//   /* =============================
//         DELETE USER (SOFT DELETE)
//      ============================= */
//   static deleteUser = catchAsync(async (req, res) => {
//     const { id } = req.params;
//     const userId = Array.isArray(id) ? id[0] : id;

//     const user = await UserService.deleteUserById(userId);

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'User deleted successfully',
//       data: user,
//     });
//   });

//   /* =============================
//         RESTORE DELETED USER
//      ============================= */
//   static restoreUser = catchAsync(async (req, res) => {
//     const { id } = req.params;
//     const userId = Array.isArray(id) ? id[0] : id;

//     const user = await UserService.restoreUserById(userId);

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'User restored successfully',
//       data: user,
//     });
//   });

//   /* =============================
//         CHANGE USER STATUS
//      ============================= */
//   static changeUserStatus = catchAsync(async (req, res) => {
//     const { id } = req.params;
//     const { isActive } = req.body;
//     const userId = Array.isArray(id) ? id[0] : id;

//     const user = await UserService.changeUserStatus(userId, isActive);

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
//       data: user,
//     });
//   });

//   /* =============================
//         COUNT USERS (OPTIONAL: DASHBOARD)
//      ============================= */
//   static countUsers = catchAsync(async (req, res) => {
//     const { role } = req.query;
//     const filter: Record<string, any> = { isDeleted: false };
//     if (role) filter.role = role;

//     const total = await UserService.countUsers(filter);

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'Users count fetched successfully',
//       data: { total },
//     });
//   });
// }
import { catchAsync } from '../../utils/catchAsync';
import { UserService } from './user.service';
import AppError from '../../errors/AppError';
import sendResponse from '../../utils/sendResponse';
import { HttpStatusCode } from 'axios';
import httpStatus from 'http-status';

export class UserController {

  /* =============================
        CREATE NEW USER
     ============================= */
  static createUser = catchAsync(async (req, res) => {
    const payload = req.body;
    const loggedInUser = res.locals.user;

    if (!loggedInUser) {
      throw new AppError(
        HttpStatusCode.Unauthorized,
        'Unauthorized',
        'Please login first'
      );
    }

    // ❌ Nobody can create SUPER_ADMIN
    if (payload.role === 'SUPER_ADMIN') {
      throw new AppError(
        HttpStatusCode.Forbidden,
        'Permission Denied',
        'Cannot create SUPER_ADMIN'
      );
    }

    // 👑 SUPER_ADMIN logic
    if (loggedInUser.role === 'SUPER_ADMIN') {
      if (!payload.company) {
        throw new AppError(
          HttpStatusCode.BadRequest,
          'Request Failed',
          'Company is required'
        );
      }
    }

    // 🏢 ADMIN logic
    else if (loggedInUser.role === 'ADMIN') {

      // Admin can only create inside their company
      payload.company = loggedInUser.company;

      // Admin cannot create another ADMIN
      if (payload.role === 'ADMIN') {
        throw new AppError(
          HttpStatusCode.Forbidden,
          'Permission Denied',
          'Admin cannot create another Admin'
        );
      }

      // If creating Junior Admin → permissions required
      if (
        payload.role === 'JUNIOR_ADMIN' &&
        (!payload.permissions || payload.permissions.length === 0)
      ) {
        throw new AppError(
          HttpStatusCode.BadRequest,
          'Request Failed',
          'Permissions required for Junior Admin'
        );
      }
    }

    // ❌ Junior Admin cannot create anyone
    else {
      throw new AppError(
        HttpStatusCode.Forbidden,
        'Permission Denied',
        'You are not allowed to create users'
      );
    }

    const newUser = await UserService.createNewUser(payload);

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: 'User created successfully',
      data: newUser,
    });
  });


  /* =============================
        GET USER BY ID
     ============================= */
  static getUserById = catchAsync(async (req, res) => {
    const { id } = req.params;
    const loggedInUser = res.locals.user;

    if (!id) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        'Request Failed',
        'User ID is required'
      );
    }

    const userId = Array.isArray(id) ? id[0] : id;
    const user = await UserService.findUserById(userId);

    // ✅ Tenant isolation
    if (
      loggedInUser.role !== 'SUPER_ADMIN' &&
      user.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        'Forbidden',
        'You cannot access this user'
      );
    }

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'User fetched successfully',
      data: user,
    });
  });


  /* =============================
        GET USER LIST
     ============================= */
  static getUserList = catchAsync(async (req, res) => {
    const { page, limit, role, search } = req.query;
    const loggedInUser = res.locals.user;

    const filter: Record<string, any> = { isDeleted: false };

    // ✅ Tenant isolation
    if (loggedInUser.role !== 'SUPER_ADMIN') {
      filter.company = loggedInUser.company;
    }

    if (role) filter.role = role;

    if (search) {
      filter['$or'] = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }

    const result = await UserService.findUserList(
      filter,
      { page: Number(page) || 1, limit: Number(limit) || 10 }
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Users fetched successfully',
      data: result,
    });
  });


  /* =============================
        UPDATE USER
     ============================= */
  static updateUser = catchAsync(async (req, res) => {
    const { id } = req.params;
    const payload = req.body;
    const loggedInUser = res.locals.user;

    if (!id) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        'Request Failed',
        'User ID is required'
      );
    }

    const userId = Array.isArray(id) ? id[0] : id;
    const existingUser = await UserService.findUserById(userId);

    // ✅ Tenant isolation
    if (
      loggedInUser.role !== 'SUPER_ADMIN' &&
      existingUser.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        'Forbidden',
        'You cannot update this user'
      );
    }

    // ❌ Prevent role escalation
    if (payload.role === 'SUPER_ADMIN') {
      throw new AppError(
        HttpStatusCode.Forbidden,
        'Permission Denied',
        'Cannot assign SUPER_ADMIN role'
      );
    }

    const updatedUser = await UserService.updateUser(
      { _id: userId },
      payload
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    });
  });


  /* =============================
        DELETE USER
     ============================= */
  static deleteUser = catchAsync(async (req, res) => {
    const { id } = req.params;
    const loggedInUser = res.locals.user;

    if (!id) {
      throw new AppError(
        HttpStatusCode.BadRequest,
        'Request Failed',
        'User ID is required'
      );
    }

    const userId = Array.isArray(id) ? id[0] : id;
    const existingUser = await UserService.findUserById(userId);

    if (
      loggedInUser.role !== 'SUPER_ADMIN' &&
      existingUser.company?._id?.toString() !== loggedInUser.company?.toString()
    ) {
      throw new AppError(
        HttpStatusCode.Forbidden,
        'Forbidden',
        'You cannot delete this user'
      );
    }

    const user = await UserService.deleteUserById(userId);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'User deleted successfully',
      data: user,
    });
  });


  /* =============================
        COUNT USERS
     ============================= */
  static countUsers = catchAsync(async (req, res) => {
    const { role } = req.query;
    const loggedInUser = res.locals.user;

    const filter: Record<string, any> = { isDeleted: false };

    if (loggedInUser.role !== 'SUPER_ADMIN') {
      filter.company = loggedInUser.company;
    }

    if (role) filter.role = role;

    const total = await UserService.countUsers(filter);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Users count fetched successfully',
      data: { total },
    });
  });

}
