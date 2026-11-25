export function sendSuccess(
  res,
  { statusCode = 200, message = 'Success', data = null, meta = undefined } = {}
) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendPaginated(res, { message = 'Success', items, page, limit, total } = {}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return sendSuccess(res, {
    statusCode: 200,
    message,
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
}
