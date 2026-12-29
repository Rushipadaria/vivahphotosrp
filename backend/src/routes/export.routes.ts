import { Router, Response } from 'express';
import ExcelJS from 'exceljs';
import {
  BookingModel,
  ClientModel,
  EventModel,
  PaymentModel,
  EventAssignmentModel,
  MediaFileModel,
  PhotoSelectionModel,
  AlbumModel,
} from '../models';
import { authenticate, authorize } from '../middleware/authenticate';
import { asyncHandler } from '../utils/helpers';
import { badRequest } from '../utils/errors';

const router = Router();
router.use(authenticate, authorize('admin'));

function styleHeaderRow(sheet: ExcelJS.Worksheet) {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF292723' } };
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 24;
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

async function sendWorkbook(res: Response, workbook: ExcelJS.Workbook, filename: string) {
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  await workbook.xlsx.write(res);
  res.end();
}

router.get(
  '/:reportType',
  asyncHandler(async (req, res) => {
    const reportType = String(req.params.reportType);
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;
    const albumId = req.query.albumId as string | undefined;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Vivah Photos Bharuch';
    workbook.created = new Date();

    const dateFilter = (field: string): Record<string, unknown> => {
      if (!from && !to) return {};
      const cond: Record<string, string> = {};
      if (from) cond.$gte = from;
      if (to) cond.$lte = to;
      return { [field]: cond };
    };

    if (reportType === 'bookings' || reportType === 'monthly-bookings') {
      const filter = dateFilter('eventDate');
      if (reportType === 'monthly-bookings' && !from && !to) {
        const prefix = new Date().toISOString().slice(0, 7);
        filter.eventDate = { $regex: `^${prefix}` };
      }
      const rows = await BookingModel.find(filter).sort({ eventDate: -1 }).lean();
      const sheet = workbook.addWorksheet(
        reportType === 'monthly-bookings' ? 'Monthly Bookings' : 'All Bookings'
      );
      sheet.columns = [
        { header: 'Booking ID', key: 'bookingCode', width: 18 },
        { header: 'Client Name', key: 'clientName', width: 24 },
        { header: 'Phone', key: 'contactNumber', width: 16 },
        { header: 'Email', key: 'email', width: 26 },
        { header: 'Event Type', key: 'eventType', width: 20 },
        { header: 'Event Date', key: 'eventDate', width: 14 },
        { header: 'Time', key: 'eventTime', width: 12 },
        { header: 'Location', key: 'eventLocation', width: 28 },
        { header: 'Total (INR)', key: 'totalAmount', width: 14 },
        { header: 'Advance (INR)', key: 'advanceAmount', width: 14 },
        { header: 'Paid (INR)', key: 'paidAmount', width: 14 },
        { header: 'Remaining (INR)', key: 'remainingAmount', width: 16 },
        { header: 'Payment Status', key: 'paymentStatus', width: 16 },
        { header: 'Booking Status', key: 'bookingStatus', width: 16 },
        { header: 'Notes', key: 'specialInstructions', width: 32 },
      ];
      rows.forEach((r) => sheet.addRow(r));
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, `vivah-photos-${reportType}.xlsx`);
    }

    if (reportType === 'clients') {
      const clients = await ClientModel.find().sort({ fullName: 1 }).lean();
      const sheet = workbook.addWorksheet('Clients');
      sheet.columns = [
        { header: 'Full Name', key: 'fullName', width: 26 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Alternate Phone', key: 'alternatePhone', width: 16 },
        { header: 'City', key: 'city', width: 16 },
        { header: 'Country', key: 'country', width: 14 },
        { header: 'Address', key: 'address', width: 32 },
        { header: 'Active', key: 'isActive', width: 10 },
        { header: 'Bookings', key: 'totalBookings', width: 12 },
        { header: 'Pending Balance (INR)', key: 'pendingBalance', width: 20 },
      ];
      for (const c of clients) {
        const bookings = await BookingModel.find({ clientId: c._id }).lean();
        const pendingBalance = bookings
          .filter((b) => b.bookingStatus !== 'cancelled')
          .reduce((s, b) => s + (b.remainingAmount || 0), 0);
        sheet.addRow({
          ...c,
          totalBookings: bookings.length,
          pendingBalance,
        });
      }
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, 'vivah-photos-clients.xlsx');
    }

    if (reportType === 'events' || reportType === 'calendar') {
      const rows = await EventModel.find(dateFilter('eventDate'))
        .populate('bookingId', 'bookingCode')
        .populate('clientId', 'fullName')
        .sort({ eventDate: 1 })
        .lean();
      const sheet = workbook.addWorksheet('Event Calendar');
      sheet.columns = [
        { header: 'Date', key: 'eventDate', width: 14 },
        { header: 'Start', key: 'startTime', width: 12 },
        { header: 'End', key: 'endTime', width: 12 },
        { header: 'Event Title', key: 'title', width: 30 },
        { header: 'Type', key: 'eventType', width: 18 },
        { header: 'Client', key: 'clientName', width: 22 },
        { header: 'Booking ID', key: 'bookingCode', width: 16 },
        { header: 'Location', key: 'location', width: 28 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Notes', key: 'notes', width: 30 },
      ];
      rows.forEach((r) =>
        sheet.addRow({
          ...r,
          clientName: (r.clientId as { fullName?: string } | null)?.fullName || '',
          bookingCode: (r.bookingId as { bookingCode?: string } | null)?.bookingCode || '',
        })
      );
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, `vivah-photos-${reportType}.xlsx`);
    }

    if (reportType === 'payments') {
      const rows = await PaymentModel.find(dateFilter('paymentDate'))
        .populate('bookingId', 'bookingCode')
        .populate('clientId', 'fullName')
        .sort({ paymentDate: -1 })
        .lean();
      const sheet = workbook.addWorksheet('Payment Report');
      sheet.columns = [
        { header: 'Payment Date', key: 'paymentDate', width: 14 },
        { header: 'Booking ID', key: 'bookingCode', width: 16 },
        { header: 'Client Name', key: 'clientName', width: 24 },
        { header: 'Amount (INR)', key: 'amount', width: 14 },
        { header: 'Type', key: 'paymentType', width: 12 },
        { header: 'Method', key: 'paymentMethod', width: 14 },
        { header: 'Reference', key: 'referenceNumber', width: 20 },
        { header: 'Notes', key: 'notes', width: 30 },
      ];
      rows.forEach((r) =>
        sheet.addRow({
          ...r,
          bookingCode: (r.bookingId as { bookingCode?: string } | null)?.bookingCode || '',
          clientName: (r.clientId as { fullName?: string } | null)?.fullName || '',
        })
      );
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, 'vivah-photos-payments.xlsx');
    }

    if (reportType === 'outstanding-payments') {
      const rows = await BookingModel.find({
        remainingAmount: { $gt: 0 },
        bookingStatus: { $ne: 'cancelled' },
      })
        .sort({ eventDate: 1 })
        .lean();
      const sheet = workbook.addWorksheet('Outstanding Payments');
      sheet.columns = [
        { header: 'Booking ID', key: 'bookingCode', width: 18 },
        { header: 'Client Name', key: 'clientName', width: 24 },
        { header: 'Phone', key: 'contactNumber', width: 16 },
        { header: 'Email', key: 'email', width: 26 },
        { header: 'Event Type', key: 'eventType', width: 20 },
        { header: 'Event Date', key: 'eventDate', width: 14 },
        { header: 'Total (INR)', key: 'totalAmount', width: 14 },
        { header: 'Paid (INR)', key: 'paidAmount', width: 14 },
        { header: 'Remaining (INR)', key: 'remainingAmount', width: 16 },
        { header: 'Status', key: 'paymentStatus', width: 14 },
      ];
      rows.forEach((r) => sheet.addRow(r));
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, 'vivah-photos-outstanding-payments.xlsx');
    }

    if (reportType === 'team-assignments') {
      const rows = await EventAssignmentModel.find()
        .populate('teamMemberId', 'fullName role phone')
        .populate('eventId', 'title location')
        .populate('bookingId', 'bookingCode')
        .sort({ assignedDate: -1 })
        .lean();
      const sheet = workbook.addWorksheet('Team Assignments');
      sheet.columns = [
        { header: 'Date', key: 'assignedDate', width: 14 },
        { header: 'Team Member', key: 'memberName', width: 24 },
        { header: 'Role', key: 'role', width: 16 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Responsibility', key: 'responsibility', width: 26 },
        { header: 'Event', key: 'eventTitle', width: 28 },
        { header: 'Location', key: 'location', width: 26 },
        { header: 'Booking ID', key: 'bookingCode', width: 16 },
      ];
      rows.forEach((r) => {
        const tm = r.teamMemberId as { fullName?: string; role?: string; phone?: string } | null;
        const ev = r.eventId as { title?: string; location?: string } | null;
        const bk = r.bookingId as { bookingCode?: string } | null;
        sheet.addRow({
          assignedDate: r.assignedDate,
          memberName: tm?.fullName || '',
          role: tm?.role || '',
          phone: tm?.phone || '',
          responsibility: r.responsibility,
          eventTitle: ev?.title || '',
          location: ev?.location || '',
          bookingCode: bk?.bookingCode || '',
        });
      });
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, 'vivah-photos-team-assignments.xlsx');
    }

    if (reportType === 'photo-selections') {
      const mediaFilter: Record<string, unknown> = { mediaType: 'photo' };
      if (albumId) mediaFilter.albumId = albumId;
      const media = await MediaFileModel.find(mediaFilter).sort({ originalFilename: 1 }).lean();
      const [albums, clients, selections] = await Promise.all([
        AlbumModel.find().select('title').lean(),
        ClientModel.find().select('fullName').lean(),
        PhotoSelectionModel.find().lean(),
      ]);
      const albumMap = new Map(albums.map((a) => [String(a._id), a.title]));
      const clientMap = new Map(clients.map((c) => [String(c._id), c.fullName]));
      const selMap = new Map(selections.map((s) => [String(s.mediaFileId), s]));

      const sheet = workbook.addWorksheet('Photo Selections');
      sheet.columns = [
        { header: 'Album', key: 'albumTitle', width: 26 },
        { header: 'Client', key: 'clientName', width: 22 },
        { header: 'Filename', key: 'originalFilename', width: 32 },
        { header: 'Selection Status', key: 'selectionStatus', width: 16 },
        { header: 'Client Comment', key: 'comment', width: 32 },
        { header: 'Updated At', key: 'updatedAt', width: 22 },
      ];
      media.forEach((m) => {
        const sel = selMap.get(String(m._id));
        sheet.addRow({
          albumTitle: albumMap.get(String(m.albumId)) || '',
          clientName: clientMap.get(String(m.clientId)) || '',
          originalFilename: m.originalFilename,
          selectionStatus: sel?.status || 'pending',
          comment: sel?.comment || '',
          updatedAt: sel?.updatedAt || '',
        });
      });
      styleHeaderRow(sheet);
      return sendWorkbook(res, workbook, 'vivah-photos-photo-selections.xlsx');
    }

    throw badRequest(`Unsupported report type: ${reportType}`);
  })
);

export default router;
