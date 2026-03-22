// Общие типы для всего приложения
export interface Hero {
  id: string;
  name: string;
  surname?: string;      // новое поле
  patronymic?: string;   // новое поле
  role: string;
  status: string;
  comment: string;
}

export interface Relation {
  subject1_id: string;
  subject1_name: string;
  subject1_role: string;
  subject2_id: string;
  subject2_name: string;
  subject2_role: string;
  relation_type: string;
  reason: string;
  novella: string;
  relation_year: number;
  mediator_id?: string;
}

export interface Event {
  id: string;
  name: string;
  event_year: number;
  description: string;
}

export interface Object {
  id: string;
  name: string;
  type: string;
  fate: string;
  creator_owner: string;
}

// Типы для фильтрации
export interface HeroesFilter {
  heroId?: string;
  role?: string;
  status?: string;
}

export type SortField = 'name' | 'role' | 'status' | 'comment';
export type SortOrder = 'ascend' | 'descend';

export interface Pagination {
  current: number;
  pageSize: number;
  total: number;
}