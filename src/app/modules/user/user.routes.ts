import express from 'express';
import { UserController } from './user.controller';
import { UserValidationsHRM } from './user.validation';
import { verifyToken, authorizeRoles } from '../../middleware/jwtAuth.middleware';
import { validateRequest } from '../../middleware/auth.middleware';
import { z } from 'zod';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

/* ============================= */
/*          USER ROUTES          */
/* ============================= */

/**
 * CREATE USER
 * SUPER_ADMIN → Can create ADMIN
 * ADMIN → Can create JUNIOR_ADMIN / EMPLOYEE
 */
router.post(
  '/',
  authorizeRoles('SUPER_ADMIN', 'ADMIN'),
  validateRequest(UserValidationsHRM.createUserValidationSchema),
  UserController.createUser
);


/**
 * GET USER LIST (pagination + filters)
 */
router.get(
  '/',
  authorizeRoles('SUPER_ADMIN', 'ADMIN', 'JUNIOR_ADMIN'),
  validateRequest(UserValidationsHRM.paginationValidationSchema),
  UserController.getUserList
);


/**
 * COUNT USERS
 * Must come before '/:id'
 */
router.get(
  '/count',
  authorizeRoles('SUPER_ADMIN', 'ADMIN'),
  validateRequest(
    z.object({
      query: z.object({
        role: z.string().optional(),
      }),
    })
  ),
  UserController.countUsers
);


/**
 * GET USER BY ID
 */
router.get(
  '/:id',
  validateRequest(
    z.object({
      params: z.object({
        id: z.string().min(1, 'User ID is required'),
      }),
    })
  ),
  UserController.getUserById
);


/**
 * UPDATE USER
 */
router.put(
  '/:id',
  authorizeRoles('SUPER_ADMIN', 'ADMIN'),
  validateRequest(
    z.object({
      params: z.object({
        id: z.string().min(1, 'User ID is required'),
      }),
      body: UserValidationsHRM.updateUserProfileValidationSchema.shape.body,
    })
  ),
  UserController.updateUser
);


/**
 * DELETE USER (soft delete)
 */
router.delete(
  '/:id',
  authorizeRoles('SUPER_ADMIN', 'ADMIN'),
  validateRequest(
    z.object({
      params: z.object({
        id: z.string().min(1, 'User ID is required'),
      }),
    })
  ),
  UserController.deleteUser
);

export default router;
