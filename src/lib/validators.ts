
export function isValidPhilippineContact(contact: string): boolean {
  if (!contact || contact.trim() === '') {
    return true; // Allow empty fields
  }
  // Regex for PH mobile numbers (e.g., 09xxxxxxxxx, +639xxxxxxxxx)
  // and landline numbers (e.g., (02)8xxxxxxx, 8xxxxxxx)
  const phoneRegex = /^(?:\+63|0)?9\d{9}$|^(?:\(0\d\)|0\d-)?\d{7,8}$/;
  return phoneRegex.test(contact);
}
