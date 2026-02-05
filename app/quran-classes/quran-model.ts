import * as Realm from "realm";

export type Chapter = {
  identifier: number;
  number: number;
  isMeccan: boolean;
  title: string;
  arabicTitle: string;
  englishTitle: string;
  titleCodePoint: string;
  searchableText: string;
  searchableKeywords: string;
  verses: Array<Verse>;
  header1441?: ChapterHeader;
  header1405?: ChapterHeader;
};

export const ChapterSchema = {
  name: 'Chapter',
  primaryKey: 'identifier',
  properties: {
    identifier: 'int',
    number: { type: 'int', indexed: true },
    isMeccan: 'bool',
    title: 'string',
    arabicTitle: 'string',
    englishTitle: 'string',
    titleCodePoint: 'string',
    searchableText: { type: 'string', indexed: true },
    searchableKeywords: 'string',
    verses: 'Verse[]',
    header1441: 'ChapterHeader',
    header1405: 'ChapterHeader'
  }
};

export type ChapterHeader = {
  chapter?: Chapter;
  page?: Page;
  line: number;
  centerX: number;
  centerY: number;
};

export const ChapterHeaderSchema = {
  name: 'ChapterHeader',
  properties: {
    chapter: 'Chapter',
    page: 'Page',
    line: 'int',
    centerX: 'float',
    centerY: 'float'
  }
};

export type Page = {
  identifier: number;
  number: number;
  isRight: boolean;
  header1441?: PageHeader;
  header1405?: PageHeader;
  chapterHeaders1441: Array<ChapterHeader>;
  chapterHeaders1405: Array<ChapterHeader>;
  verses1441: Array<Verse>;
  verses1405: Array<Verse>;
};

export const PageSchema = {
  name: 'Page',
  primaryKey: 'identifier',
  properties: {
    identifier: 'int',
    number: { type: 'int', indexed: true },
    isRight: 'bool',
    header1441: 'PageHeader',
    header1405: 'PageHeader',
    chapterHeaders1441: 'ChapterHeader[]',
    chapterHeaders1405: 'ChapterHeader[]',
    verses1441: 'Verse[]',
    verses1405: 'Verse[]'
  }
};

export type PageHeader = {
  part?: Part;
  quarter?: Quarter;
  chapters: Array<Chapter>;
};

export const PageHeaderSchema = {
  name: 'PageHeader',
  properties: {
    part: 'Part',
    quarter: 'Quarter',
    chapters: 'Chapter[]'
  }
};

export type Part = {
  identifier: number;
  number: number;
  arabicTitle: string;
  englishTitle: string;
  chapters: Array<Chapter>;
  quarters: Array<Quarter>;
  verses: Array<Verse>;
};

export const PartSchema = {
  name: 'Part',
  primaryKey: 'identifier',
  properties: {
    identifier: 'int',
    number: { type: 'int', indexed: true },
    arabicTitle: 'string',
    englishTitle: 'string',
    chapters: 'Chapter[]',
    quarters: 'Quarter[]',
    verses: 'Verse[]'
  }
};

export type Quarter = {
  identifier: number;
  hizbNumber: number;
  hizbFraction: number;
  arabicTitle: string;
  englishTitle: string;
  part?: Part;
  verses: Array<Verse>;
};

export const QuarterSchema = {
  name: 'Quarter',
  primaryKey: 'identifier',
  properties: {
    identifier: 'int',
    hizbNumber: 'int',
    hizbFraction: 'int',
    arabicTitle: 'string',
    englishTitle: 'string',
    part: 'Part',
    verses: 'Verse[]'
  }
};

export type Section = {
  identifier: number;
  verses: Array<Verse>;
};

export const SectionSchema = {
  name: 'Section',
  primaryKey: 'identifier',
  properties: {
    identifier: 'int',
    verses: 'Verse[]'
  }
};

export type Verse = {
  verseID: number;
  humanReadableID: string;
  number: number;
  text: string;
  textWithoutTashkil: string;
  uthmanicHafsText: string;
  hafsSmartText: string;
  searchableText: string;
  chapter?: Chapter;
  part?: Part;
  quarter?: Quarter;
  section?: Section;
  page1441?: Page;
  page1405?: Page;
  marker1441?: VerseMarker;
  marker1405?: VerseMarker;
  highlights1441: Array<VerseHighlight>;
  highlights1405: Array<VerseHighlight>;
};

export const VerseSchema = {
  name: 'Verse',
  primaryKey: 'verseID',
  properties: {
    verseID: 'int',
    humanReadableID: { type: 'string', indexed: true },
    number: { type: 'int', indexed: true },
    text: 'string',
    textWithoutTashkil: 'string',
    uthmanicHafsText: 'string',
    hafsSmartText: 'string',
    searchableText: { type: 'string', indexed: true },
    chapter: 'Chapter',
    part: 'Part',
    quarter: 'Quarter',
    section: 'Section',
    page1441: 'Page',
    page1405: 'Page',
    marker1441: 'VerseMarker',
    marker1405: 'VerseMarker',
    highlights1441: 'VerseHighlight[]',
    highlights1405: 'VerseHighlight[]'
  }
};

export type VerseHighlight = {
  line: number;
  left: number;
  right: number;
};

export const VerseHighlightSchema = {
  name: 'VerseHighlight',
  properties: {
    line: 'int',
    left: 'float',
    right: 'float'
  }
};

export type VerseMarker = {
  numberCodePoint: string;
  line: number;
  centerX: number;
  centerY: number;
};

export const VerseMarkerSchema = {
  name: 'VerseMarker',
  properties: {
    numberCodePoint: 'string',
    line: 'int',
    centerX: 'float',
    centerY: 'float'
  }
};

export const Schema = [ChapterSchema, ChapterHeaderSchema, PageSchema, PageHeaderSchema, PartSchema, QuarterSchema, SectionSchema, VerseSchema, VerseHighlightSchema, VerseMarkerSchema];
