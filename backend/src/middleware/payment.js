// backend/src/middleware/payment.js

export const verifyGroupSplitPayment = async (req, res, next) => {
  const { total_amount, splits } = req.body; 

  // If splits array is missing or empty, it means it's an individual payment. Skip verification.
  if (!splits || !Array.isArray(splits) || splits.length === 0) {
    return next();
  }

  // 1. Double-check that total ratios match exactly 100% (1.0)
  const combinedRatio = splits.reduce((sum, item) => sum + Number(item.ratio_percentage), 0);
  if (Math.round(combinedRatio * 100) !== 100) {
    return res.status(422).json({ 
      status: 'error',
      message: "Split validation failed. Group allocation ratios must sum up to exactly 100%." 
    });
  }

  // 2. Validate that mathematical split structures precisely calculate out to the total cost
  const combinedCashValues = splits.reduce((sum, item) => sum + Number(item.split_amount || item.amount), 0);
  if (Number(combinedCashValues) !== Number(total_amount)) {
    return res.status(422).json({ 
      status: 'error',
      message: "Split validation failed. Individual split portions do not match the total investment cost." 
    });
  }

  next();
};