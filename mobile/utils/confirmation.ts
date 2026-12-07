export function runIfConfirmed(confirmed: boolean, action: () => void): void {
  if (confirmed) action();
}
