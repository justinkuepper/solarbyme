export const ProjectsQuery = /* GraphQL */ `
  query Projects {
    projects {
      id
      name
      utility
      city
      state
      latitude
      longitude
    }
  }
`;

export type Project = {
  id: string;
  name: string;
  utility: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
};
