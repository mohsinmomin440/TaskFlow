import * as userService from '../services/user.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(req.user._id);
  return sendSuccess(res, {
    message: 'Profile retrieved',
    data: user,
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateUserProfile(req.user._id, req.body);
  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: user,
  });
});

export const updatePassword = asyncHandler(async (req, res) => {
  await userService.changeUserPassword(req.user._id, req.body);
  return sendSuccess(res, {
    message: 'Password updated successfully',
  });
});
