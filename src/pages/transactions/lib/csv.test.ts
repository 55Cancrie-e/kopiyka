import { describe, expect, it } from 'vitest'
import { categories, categoriesById, makeTransaction } from '@/test/fixtures'
import { parseCsvRows, parseTransactionsCsv, transactionsToCsv } from './csv'

describe('parseCsvRows', () => {
  it('handles quotes, escaped quotes, commas and newlines inside quotes', () => {
    const text = 'a,b\r\n"x, y","say ""hi"""\n"multi\nline",z\n\n'
    expect(parseCsvRows(text)).toEqual([
      { line: 1, cells: ['a', 'b'] },
      { line: 2, cells: ['x, y', 'say "hi"'] },
      { line: 3, cells: ['multi\nline', 'z'] },
    ])
  })

  it('keeps the last row without a trailing newline', () => {
    expect(parseCsvRows('a,b\n1,2')).toEqual([
      { line: 1, cells: ['a', 'b'] },
      { line: 2, cells: ['1', '2'] },
    ])
  })
})

describe('transactionsToCsv', () => {
  it('exports readable rows and neutralises spreadsheet formulas', () => {
    const csv = transactionsToCsv(
      [
        makeTransaction({ amount: 1234_56, note: 'Silpo, big shop', date: '2026-11-02' }),
        makeTransaction({ categoryId: 'cafes', amount: 90_00, note: '=HYPERLINK("x")' }),
      ],
      categoriesById,
    )

    expect(csv).toBe(
      'date,type,category,amount,note\n' +
        '2026-11-02,expense,Groceries,1234.56,"Silpo, big shop"\n' +
        `2026-11-10,expense,Cafés,90.00,"'=HYPERLINK(""x"")"\n`,
    )
  })
})

describe('parseTransactionsCsv', () => {
  it('round-trips an export', () => {
    const original = [
      makeTransaction({ note: 'Weekly, "organic" stuff', amount: 845_35 }),
      makeTransaction({ type: 'income', categoryId: 'salary', amount: 52_000_00, note: '-bonus' }),
    ]
    const { items, errors } = parseTransactionsCsv(
      '﻿' + transactionsToCsv(original, categoriesById),
      categories,
    )

    expect(errors).toEqual([])
    expect(items).toEqual(
      original.map(({ type, amount, categoryId, date, note }) => ({
        type,
        amount,
        categoryId,
        date,
        note,
      })),
    )
  })

  it('keeps notes that start with an apostrophe intact', () => {
    const notes = ["'=already escaped", "'quoted'", '=SUM(A1)', "''+double"]
    const original = notes.map((note) => makeTransaction({ note }))
    const { items } = parseTransactionsCsv(transactionsToCsv(original, categoriesById), categories)
    expect(items.map((item) => item.note)).toEqual(notes)
  })

  it('imports good rows and reports bad ones by line', () => {
    const text = [
      'Date,Type,Category,Amount,Note',
      '2026-11-01,expense,groceries,120.5,ok',
      '2026-11-01,transfer,Groceries,10,',
      '01.11.2026,expense,Groceries,10,',
      '2026-11-01,expense,Groceries,-10,',
      '2026-11-01,expense,Pets,10,',
      '2026-11-01,income,Groceries,10,',
    ].join('\r\n')

    const { items, errors } = parseTransactionsCsv(text, categories)

    expect(items).toEqual([
      { type: 'expense', amount: 120_50, categoryId: 'food', date: '2026-11-01', note: 'ok' },
    ])
    expect(errors.map((e) => e.line)).toEqual([3, 4, 5, 6, 7])
    expect(errors[3]?.message).toBe('There is no expense category called "Pets".')
  })

  it('explains missing columns and empty files', () => {
    expect(parseTransactionsCsv('date,amount\n2026-11-01,10', categories).errors).toEqual([
      { line: 1, message: 'Missing columns: type, category.' },
    ])
    expect(parseTransactionsCsv('', categories).errors).toEqual([
      { line: 1, message: 'The file is empty.' },
    ])
  })

  it('refuses a file with a quote that is never closed, instead of losing the rows after it', () => {
    const text = [
      'date,type,category,amount,note',
      '2026-11-01,expense,Groceries,1.00,ok',
      '2026-11-02,expense,Groceries,2.00,"oops',
      '2026-11-03,expense,Groceries,3.00,swallowed',
    ].join('\n')

    expect(parseTransactionsCsv(text, categories)).toEqual({
      items: [],
      errors: [],
      failure: 'Line 3 has a quote that is never closed.',
    })
  })

  it('reports a note that two stray quotes stretched over the next row', () => {
    const text = [
      'date,type,category,amount,note',
      '2026-11-01,expense,Groceries,1.00,"12 inch cable',
      '2026-11-02,expense,Groceries,2.00,5" screen',
    ].join('\n')

    expect(parseTransactionsCsv(text, categories)).toEqual({
      items: [],
      errors: [
        {
          line: 2,
          message: 'The note runs over several lines. Check this row for a stray quote.',
        },
      ],
    })
  })

  it('reports a note longer than 120 characters instead of cutting it', () => {
    const text = `date,type,category,amount,note\n2026-11-01,expense,Groceries,1.00,${'a'.repeat(121)}`

    expect(parseTransactionsCsv(text, categories).errors).toEqual([
      { line: 2, message: 'The note is longer than 120 characters.' },
    ])
  })
})
