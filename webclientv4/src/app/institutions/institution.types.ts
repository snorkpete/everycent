/** An institution as the server returns it. */
export interface InstitutionData {
  id: number;
  name: string;
}

/** An institution being created or edited: a new one has no id yet. */
export type NewInstitutionData = Omit<InstitutionData, 'id'> & { id?: number };
