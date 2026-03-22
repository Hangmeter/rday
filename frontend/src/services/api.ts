import axios from 'axios';
import type { Hero, Relation, Event, Object as GraphObject } from '../types/types';

const API_URL = process.env.NODE_ENV === 'production' 
  ? '/api' 
  : 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// API функции
export const fetchHeroes = async (): Promise<Hero[]> => {
  const response = await api.get('/heroes');
  return response.data;
};

export const updateHero = async (hero: Hero): Promise<Hero> => {
  const response = await api.put(`/heroes/${hero.id}`, hero);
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

export const fetchObjects = async (): Promise<GraphObject[]> => {
  const response = await api.get('/objects');
  return response.data;
};

export const fetchRoles = async (): Promise<string[]> => {
  const response = await api.get('/roles');
  return response.data;
};

export const fetchStatuses = async (): Promise<string[]> => {
  const response = await api.get('/statuses');
  return response.data;
};