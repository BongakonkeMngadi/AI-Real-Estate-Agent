export function calculateBond({ price = 0, deposit = 0, annualRate = 11.75, years = 20 } = {}) {
  const principal = Math.max(0, Number(price) - Number(deposit || 0));
  const months = Number(years) * 12;
  const monthlyRate = Number(annualRate) / 100 / 12;
  if (!principal || !months || !monthlyRate) return { principal, monthlyPayment: 0, totalPayment: 0 };
  const monthlyPayment = principal * (monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
  return {
    principal: Math.round(principal),
    monthlyPayment: Math.round(monthlyPayment),
    totalPayment: Math.round(monthlyPayment * months),
    annualRate: Number(annualRate),
    years: Number(years),
  };
}
