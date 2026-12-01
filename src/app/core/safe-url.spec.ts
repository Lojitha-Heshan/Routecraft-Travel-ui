import { safeReturnUrl } from './safe-url';

describe('safeReturnUrl', () => {
  it('accepts an in-app path, with its query', () => {
    expect(safeReturnUrl('/account')).toBe('/account');
    expect(safeReturnUrl('/book?packageId=1')).toBe('/book?packageId=1');
  });

  it('rejects empty values', () => {
    expect(safeReturnUrl(null)).toBeNull();
    expect(safeReturnUrl('')).toBeNull();
  });

  it('rejects anything that could leave the site', () => {
    expect(safeReturnUrl('//evil.example')).toBeNull();
    expect(safeReturnUrl('https://evil.example')).toBeNull();
    expect(safeReturnUrl('javascript:alert(1)')).toBeNull();
    expect(safeReturnUrl('/\\evil.example')).toBeNull();
  });

  it('never sends the user back to the login or register pages', () => {
    expect(safeReturnUrl('/login')).toBeNull();
    expect(safeReturnUrl('/register?x=1')).toBeNull();
  });
});
