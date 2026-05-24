// Tests the pagination builder for correct page, limit, and skip calculations.
const buildPagination = require('../../../utils/pagination');

describe('buildPagination', () => {
  // No arguments defaults to page 1, limit 20, skip 0
  it('defaults to page 1 and limit 20 when called with no arguments', () => {
    const p = buildPagination();
    expect(p.page).toBe(1);
    expect(p.limit).toBe(20);
    expect(p.skip).toBe(0);
  });

  // Page 2 with default limit produces skip of 20
  it('calculates skip of 20 for page 2 with default limit', () => {
    const p = buildPagination(2, 20);
    expect(p.skip).toBe(20);
    expect(p.page).toBe(2);
  });

  // String arguments are parsed to integers
  it('parses string page and limit values correctly', () => {
    const p = buildPagination('3', '10');
    expect(p.page).toBe(3);
    expect(p.limit).toBe(10);
    expect(p.skip).toBe(20);
  });

  // Non-numeric page falls back to 1
  it('falls back to page 1 when page is not a number', () => {
    const p = buildPagination('abc');
    expect(p.page).toBe(1);
  });

  // Non-numeric limit falls back to 20
  it('falls back to limit 20 when limit is not a number', () => {
    const p = buildPagination(1, 'xyz');
    expect(p.limit).toBe(20);
  });

  // Large page numbers compute skip correctly
  it('computes correct skip for page 5 with limit 50', () => {
    const p = buildPagination(5, 50);
    expect(p.skip).toBe(200);
  });
});
