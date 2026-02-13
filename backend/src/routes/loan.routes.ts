import { Router } from 'express';
import {
  getAllLoans,
  getLoanById,
  createLoan,
  createLoanRequest,
  createLoanOffer,
  getMyLoanOffers,
  acceptLoanOffer,
  approveLoan,
  rejectLoan,
  getInvoices,
} from '../controllers/loan.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate);

router.get('/', requireRole('Cliente'), getAllLoans);
router.get('/offers', requireRole('Cliente'), getMyLoanOffers);
router.post('/offers', requireRole('AsesorComercial'), createLoanOffer);
router.post('/offers/:id/accept', requireRole('Cliente'), acceptLoanOffer);
router.get('/:id', requireRole('Cliente'), getLoanById);
router.post('/request', requireRole('Cliente'), createLoanRequest);
router.post('/', requireRole('AsesorComercial'), createLoan);
router.get('/:id/invoices', requireRole('Cliente'), getInvoices);

router.patch('/:id/approve', requireRole('AnalistaRiesgo'), approveLoan);
router.patch('/:id/reject', requireRole('AnalistaRiesgo'), rejectLoan);

export default router;
