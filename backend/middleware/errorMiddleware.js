export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (error, req, res, next) => {
  void next;
  console.error(error);

  if (error.code === 11000) {
    return res.status(409).json({ message: "A record with that value already exists." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: error.message });
  }

  const statusCode = error.statusCode || 500;
  return res.status(statusCode).json({
    message: error.isOperational ? error.message : "An unexpected server error occurred."
  });
};
