const express = require('express');
const { body, param, query } = require('express-validator');
const CATEGORIES = require('../constants/categories');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createExpense,
  getExpenses,
  getSummary,
  getExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');

const router = express.Router();

router.use(protect); // every route below requires a valid token

const expenseRules = [
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 100 }).withMessage('Title cannot exceed 100 characters'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a number greater than 0'),
  body('category').isIn(CATEGORIES)
    .withMessage('Category must be one of: ' + CATEGORIES.join(', ')),
  body('date').optional().isISO8601().withMessage('Date must be valid, e.g. 2026-12-10'),
  body('note').optional().trim().isLength({ max: 200 })
    .withMessage('Note cannot exceed 200 characters'),
];

const idRule = param('id').isMongoId().withMessage('Invalid expense id');

const monthRule = query('month').optional()
  .matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('Month must be in YYYY-MM format');

const categoryFilterRule = query('category').optional().isIn(CATEGORIES)
  .withMessage('Unknown category');

router.get('/summary', [monthRule], validate, getSummary); // must come before '/:id'

router.route('/')
  .get([monthRule, categoryFilterRule], validate, getExpenses)
  .post(expenseRules, validate, createExpense);

router.route('/:id')
  .get([idRule], validate, getExpense)
  .put([idRule, ...expenseRules], validate, updateExpense)
  .delete([idRule], validate, deleteExpense);

module.exports = router;