import axios from 'axios';

const API_URL = process.env.NODE_ENV === 'production' 
  ? '/api' 
  : 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

export interface Hero {      // должен быть export
  id: string;
  name: string;
  role: string;
}

export interface Relation {  // должен быть export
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

export interface Event {     // должен быть export
  id: string;
  name: string;
  event_year: number;
  description: string;
}

export interface Object {    // должен быть export
  id: string;
  name: string;
  type: string;
  fate: string;
  creator_owner: string;
}

// API функции

export const fetchHeroes = async (): Promise<Hero[]> => {
  const response = await api.get('/heroes');
  return response.data;
};

export const fetchRelations = async (): Promise<Relation[]> => {
  const response = await api.get('/relations');
  return response.data;
};

export const fetchEvents = async (): Promise<Event[]> => {
  const response = await api.get('/events');
  return response.data;
};

export const fetchObjects = async (): Promise<Object[]> => {
  const response = await api.get('/objects');
  return response.data;
};