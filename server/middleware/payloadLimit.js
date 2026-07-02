export const payloadLimit = (req, res, next) => {
    const contentLength = req.headers['content-length'];
    const limit = 15 * 1024 * 1024; // 15MB in bytes

    if (contentLength && parseInt(contentLength, 10) > limit) {
        return res.status(413).json({
            success: false,
            error: "PayloadTooLarge",
            message: "The uploaded payload exceeds the 15MB size limit."
        });
    }
    next();
};
