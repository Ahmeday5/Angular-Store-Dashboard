import { toCsv } from './csv';

describe('toCsv', () => {
  it('writes one line per row and leaves numbers as numbers', () => {
    expect(
      toCsv([
        ['Order', 'Total'],
        ['HLD-1', 12.5],
        ['HLD-2', -3],
      ]),
    ).toBe('Order,Total\r\nHLD-1,12.5\r\nHLD-2,-3');
  });

  it('quotes commas, quotes and line breaks, and leaves empty values empty', () => {
    expect(toCsv([['a, b', 'say "hi"', 'one\ntwo', null, undefined]])).toBe(
      '"a, b","say ""hi""","one\ntwo",,',
    );
  });

  it('keeps text from running as a formula', () => {
    expect(toCsv([['=1+1', '+20 100', '-x', '@me', 'a=b']])).toBe("'=1+1,'+20 100,'-x,'@me,a=b");
  });
});
