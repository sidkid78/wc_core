import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import apiRoutes from './routes/api.js';
import { errorHandler } from './middleware/errorHandler.js';
import { payloadLimit } from './middleware/payloadLimit.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientRoot = path.resolve(__dirname, '../client');
const distPath = path.resolve(__dirname, '../dist');

async function startServer() {
    const app = express();
    const port = process.env.PORT || 3001;
    const isProd = process.env.NODE_ENV === 'production';

    // Middleware: Configure for 15mb Base64 Payloads
    app.use(cors());
    app.use(payloadLimit);
    app.use(express.json({ limit: '15mb' }));
    app.use(express.urlencoded({ limit: '15mb', extended: true }));

    // API Routes
    app.use('/api', apiRoutes);

    if (!isProd) {
        // Development: Vite in middleware mode using the client config (React + Tailwind plugins)
        const vite = await createViteServer({
            root: clientRoot,
            configFile: path.resolve(clientRoot, 'vite.config.ts'),
            server: { middlewareMode: true },
            appType: 'custom',
        });
        app.use(vite.middlewares);

        // SPA fallback: transform and serve index.html for all non-API routes
        app.use(async (req, res, next) => {
            if (req.originalUrl.startsWith('/api')) return next();
            try {
                const template = await vite.transformIndexHtml(
                    req.originalUrl,
                    fs.readFileSync(path.resolve(clientRoot, 'index.html'), 'utf-8'),
                );
                res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
            } catch (e) {
                vite.ssrFixStacktrace(e);
                next(e);
            }
        });
    } else {
        // Production: serve the pre-built client from dist
        app.use(express.static(distPath));
        app.use((req, res, next) => {
            if (req.originalUrl.startsWith('/api')) return next();
            res.sendFile(path.resolve(distPath, 'index.html'));
        });
    }

    // Global Error Handling
    app.use(errorHandler);

    app.listen(port, () => {
        console.log(`[GRIPS] System active on http://localhost:${port}`);
    });
}

startServer();
