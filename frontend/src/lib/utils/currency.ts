export const formatCurrency = (value: any) => {
  if (value === undefined || value === null || value === '') return 'R$ 0,00';
  
  let num = 0;
  if (typeof value === 'number') {
    num = value;
  } else {
    let str = value.toString().trim();
    if (str.includes(',')) {
      num = parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
    } else {
      num = parseFloat(str) || 0;
    }
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2
  }).format(num);
};

export const parseCurrencyToNumber = (value: any) => {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  let str = value.toString().trim();
  if (str.includes(',')) {
    return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0;
  }
  return parseFloat(str) || 0;
};
