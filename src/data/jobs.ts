export interface Job {
  id: string;
  category: 'masters-thesis' | 'phd' | 'postdoc';
  badge: string;
  type: string;
  title: string;
  subtitle: string | null;
  shortDescription: string;
  fullDescription: string[];
  applicationInstructions?: string;
  requirements: string[];
  niceToHave?: string[];
  tags: string[];
  cta: string;
}

/** Confirmed current openings. Remove a listing when recruitment closes. */
export const jobs: Job[] = [];

export const getJobById = (id: string): Job | undefined => {
  return jobs.find(job => job.id === id);
};
