import * as calendarService from '../services/calendar.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getEvents = asyncHandler(async (req, res) => {
  const events = await calendarService.getCalendarEvents({
    workspaceId: req.workspaceId,
    ...req.query,
  });
  return sendSuccess(res, {
    message: 'Calendar events retrieved',
    data: events,
  });
});
