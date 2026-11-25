import * as dashboardService from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary({
    workspaceId: req.workspaceId,
    userId: req.user._id,
  });
  return sendSuccess(res, {
    message: 'Dashboard summary retrieved',
    data: summary,
  });
});

export const getActivity = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const activity = await dashboardService.getDashboardActivity({
    workspaceId: req.workspaceId,
    limit,
  });
  return sendSuccess(res, {
    message: 'Workspace activity retrieved',
    data: activity,
  });
});
