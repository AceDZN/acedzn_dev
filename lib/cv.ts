import "server-only";
import fs from "fs";
import path from "path";

export interface CvRole {
  title: string;
  note?: string;
  start: string;
  end: string;
  highlights: string[];
}

export interface CvExperience {
  company: string;
  description?: string;
  url?: string;
  location?: string;
  start: string;
  end: string;
  roles: CvRole[];
  tech?: string[];
}

export interface Cv {
  name: string;
  headline: string;
  jobTitle: string;
  location: string;
  email: string;
  linkedin: string;
  pdf: string;
  updated: string;
  summary: string;
  skills: { key: string; label: string; items: string[] }[];
  experience: CvExperience[];
  education: string[];
  languages: string[];
}

const CV_FILE = path.join(process.cwd(), "data", "cv.json");

type CvTranslation = Pick<Cv, "name" | "headline" | "jobTitle" | "location" | "summary" | "pdf" | "education" | "languages"> & {
  skills: Record<string, { label: string; items?: string[] }>;
  experience: Record<string, {
    description?: string;
    location?: string;
    roles: Pick<CvRole, "title" | "note" | "highlights">[];
  }>;
};

export async function getCv(lang = "en"): Promise<Cv> {
  const cv: Cv = JSON.parse(fs.readFileSync(CV_FILE, "utf-8"));
  // Use stable keys for the timeline filters regardless of the displayed labels.
  cv.skills = cv.skills.map(group => ({ ...group, key: group.label }));
  if (lang !== "he") return cv;

  const file = path.join(process.cwd(), "data", "cv.he.json");
  const { skills, experience, ...profile }: CvTranslation = JSON.parse(fs.readFileSync(file, "utf-8"));
  return {
    ...cv,
    ...profile,
    skills: cv.skills.map(group => ({ ...group, ...skills[group.key] })),
    experience: cv.experience.map(job => {
      const local = experience[job.company];
      if (local?.roles.length !== job.roles.length) throw new Error("Missing Hebrew roles for " + job.company);
      return {
        ...job,
        ...local,
        roles: job.roles.map((role, i) => ({ ...role, ...local.roles[i] })),
      };
    }),
  };
}

// The downloadable CV is a static export of the print layout.
export function hasCvPdf(cv: Cv): boolean {
  return fs.existsSync(path.join(process.cwd(), "public", cv.pdf));
}
