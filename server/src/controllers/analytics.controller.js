import * as analyticsService from '../services/analytics.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAnalyticsOverview({
    workspaceId: req.workspaceId,
    ...req.query,
  });
  return sendSuccess(res, {
    message: 'Analytics overview retrieved',
    data,
  });
});

export const getProductivity = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAnalyticsProductivity({
    workspaceId: req.workspaceId,
    ...req.query,
  });
  return sendSuccess(res, {
    message: 'Productivity analytics retrieved',
    data,
  });
});

export const getProjects = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAnalyticsProjects({
    workspaceId: req.workspaceId,
    ...req.query,
  });
  return sendSuccess(res, {
    message: 'Project analytics retrieved',
    data,
  });
});

export const getWorkload = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAnalyticsWorkload({
    workspaceId: req.workspaceId,
    ...req.query,
  });
  return sendSuccess(res, {
    message: 'Team workload analytics retrieved',
    data,
  });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const csv = await analyticsService.exportAnalyticsCsv({
    workspaceId: req.workspaceId,
    ...req.query,
  });

  const filename = `taskflow-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(200).send(csv);
});
