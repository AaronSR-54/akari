import { calculateAccountBalance, type Account, type Money, type Movement } from '@akari/domain';

/**
 * Los totales vacíos de una vista con datos cargados representan cero, no un
 * dato desconocido: la divisa principal da el formato y evita mostrar un guion.
 */
export function balanceOrZero(totals: Money[], currency: string): Money[] {
  return totals.length > 0 ? totals : [{ minor: 0, currency }];
}

/** Saldo actual de cada cuenta a una fecha, indexado por id. */
export function accountBalances(
  accounts: Account[],
  movements: Movement[],
  today: string,
): Record<string, { minor: number }> {
  return accounts.reduce<Record<string, { minor: number }>>((result, account) => {
    result[account.id] = {
      minor: calculateAccountBalance(account, movements, today).minor,
    };
    return result;
  }, {});
}
