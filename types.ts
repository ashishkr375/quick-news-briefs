export interface Source {
  uri: string;
  title: string;
}

export interface NewsArticle {
  title: string;
  summary: string;
  sources: Source[];
  publishedDate: string;
}

export enum NewsCategory {
  MY_COUNTRY = 'My Country',
  INTERNATIONAL = 'International',
  MY_INTERESTS = 'My Interests',
}