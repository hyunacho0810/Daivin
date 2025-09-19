export type ResumeListItemAPI = {
  id: number;
  title: string;
  status: 'SUBMITTED' | 'DRAFT';
  updatedAt: string;
};

export type ResumeListAPI = {
  items: ResumeListItemAPI[];
  pageInfo: {
    size: number;
    hasNext: boolean;
    nextCursor: string | null;
  };
};

export type ResumeOption = {
  ResumeId: number;
  title: string;
};
