import { Prisma } from '@prisma/client';

export const Decimal = Prisma.Decimal;
export type DecimalValue = Prisma.Decimal;

/** Decimal -> fixed 2-dp number for JSON responses. */
export const toMoney = (value: Prisma.Decimal | number | string): number =>
  Number(new Prisma.Decimal(value).toFixed(2));

export const formatMoney = (value: Prisma.Decimal | number, currency: string): string => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(toMoney(value));
  } catch {
    return `${currency} ${toMoney(value).toFixed(2)}`;
  }
};
