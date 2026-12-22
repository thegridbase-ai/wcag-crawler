import { Router, Request, Response } from 'express';
import { ScanModel } from '../models/scan.model.js';
import { reportService } from '../services/report.service.js';
import { logger } from '../utils/logger.js';
import { getPrincipal } from '../auth/middleware.js';
import { isScanAccessible } from '../auth/scan-access.js';
import { reportAccessFor, viewAsOf } from '../entitlements/view-as.js';
import { toPreviewReport } from '../services/report-preview.js';
import { generateVpatHtml } from '../services/vpat-export.js';
import { generateExportHtml } from '../services/html-report.js';
import { generateFixReportMarkdown, renderPdf } from '../services/report-export.js';

export function createReportRoutes(): Router {
  const router = Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    next();
  });

  const canAccess = (req: Request, res: Response, scanId: string): boolean => {
    const access = ScanModel.findAccessById(scanId);
    return access !== null && isScanAccessible(
      access,
      getPrincipal(res),
      req.header('X-Scan-Token') ?? undefined,
    );
  };

  const isPreview = (req: Request, res: Response): boolean =>
    reportAccessFor(viewAsOf(req, getPrincipal(res))) === 'preview';

  const rejectLockedDownload = (res: Response): void => {
    res.status(402).json({ error: 'Downloads are part of the full report', code: 'full_report_required' });
  };

  // GET /api/reports/:scanId - Get full report
  router.get('/:scanId', (req: Request, res: Response) => {
    try {
      if (!canAccess(req, res, req.params.scanId)) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }
      const scan = ScanModel.findById(req.params.scanId);
      if (!scan) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }

      if (scan.status !== 'complete') {
        res.status(400).json({ error: 'Scan not complete', status: scan.status });
        return;
      }

      const report = reportService.generateReport(scan.id);
      if (!report) {
        res.status(500).json({ error: 'Failed to generate report' });
        return;
      }

      res.json(isPreview(req, res) ? toPreviewReport(report) : report);
    } catch (error) {
      logger.error('Failed to get report', { error: (error as Error).message });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // GET /api/reports/:scanId/export - Export as HTML or PDF
  router.get('/:scanId/export', async (req: Request, res: Response) => {
    try {
      if (!canAccess(req, res, req.params.scanId)) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }
      if (isPreview(req, res)) {
        rejectLockedDownload(res);
        return;
      }
      const scan = ScanModel.findById(req.params.scanId);
      if (!scan) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }

      if (scan.status !== 'complete') {
        res.status(400).json({ error: 'Scan not complete', status: scan.status });
        return;
      }

      const report = reportService.generateReport(scan.id);
      if (!report) {
        res.status(500).json({ error: 'Failed to generate report' });
        return;
      }

      const format = String(req.query.format || 'html');
      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="accesspulse-${scan.id}.json"`);
        res.send(JSON.stringify(report, null, 2));
        return;
      }
      const vpat = format === 'vpat' || format === 'vpat-pdf';
      const html = vpat ? generateVpatHtml(report) : generateExportHtml(report);
      const filename = vpat ? `acr-draft-${scan.id}` : `a11y-report-${scan.id}`;

      if (format === 'pdf' || format === 'vpat-pdf') {
        const pdf = await renderPdf(html);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
        res.send(pdf);
      } else {
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.html"`);
        res.send(html);
      }
    } catch (error) {
      logger.error('Failed to export report', { error: (error as Error).message });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // GET /api/reports/:scanId/fix-report - Generate AI-friendly fix instructions
  router.get('/:scanId/fix-report', (req: Request, res: Response) => {
    try {
      if (!canAccess(req, res, req.params.scanId)) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }
      if (isPreview(req, res)) {
        rejectLockedDownload(res);
        return;
      }
      const scan = ScanModel.findById(req.params.scanId);
      if (!scan) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }

      if (scan.status !== 'complete') {
        res.status(400).json({ error: 'Scan not complete', status: scan.status });
        return;
      }

      const report = reportService.generateReport(scan.id);
      if (!report) {
        res.status(500).json({ error: 'Failed to generate report' });
        return;
      }

      const markdown = generateFixReportMarkdown(report);
      const hostname = new URL(scan.root_url).hostname;
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="fix-report-${hostname}.md"`);
      res.send(markdown);
    } catch (error) {
      logger.error('Failed to generate fix report', { error: (error as Error).message });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}
