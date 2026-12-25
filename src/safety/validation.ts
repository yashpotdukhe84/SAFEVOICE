export const normalizePhone = (raw: string): string => raw.trim().replace(/[ ()-]/g, '');
export const isValidPhone = (raw: string): boolean => /^\+?[0-9]{8,15}$/.test(normalizePhone(raw));
export const canArm = (phone: string, active: boolean, permissions: boolean): boolean =>
  isValidPhone(phone) && !active && permissions;
