import { getCollection } from 'astro:content';

/** Case studies to show. Drafts are only included in the dev server. */
export const getProjects = () =>
  getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
