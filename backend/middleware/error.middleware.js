// GLOBAL ERROR HANDLER
const errorMiddleware = (
  err,
  req,
  res,
  _next
) => {

  console.error(err.stack);

  return res.status(
    err.statusCode || 500
  ).json({
    success: false,

    message:
      err.message ||
      'Internal Server Error'
  });
};


module.exports =
  errorMiddleware;