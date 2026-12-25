const express = require('express');
const controller = require('../controllers/savingsController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.getSavings);
router.get('/history', controller.history);
router.get('/export', controller.exportCsv);
router.post('/complete-day', controller.completeDay);
router.delete('/undo-day/:day', controller.undoDay);
router.delete('/reset', controller.resetChallenge);

module.exports = router;
