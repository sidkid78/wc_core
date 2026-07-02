export const errorHandler = (err, req, res, next) => {
    console.error("[Global Error Handler]:", err);
    
    const statusCode = err.status || err.statusCode || 500;
    
    res.status(statusCode).json({
        success: false,
        error: err.name || "InternalServerError",
        message: err.message || "An unexpected error occurred.",
        timestamp: new Date().toISOString()
    });
};
